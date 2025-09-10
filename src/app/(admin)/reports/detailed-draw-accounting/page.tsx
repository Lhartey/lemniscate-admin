'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { reportsAPI, LiveGameSalesReport, LiveGameSalesItem, handleAPIError, Game, gameAPI, GameTemplate, templateAPI } from '@/lib/api';
import { exportToExcel, exportToPDF } from '@/utils/exportUtils';
import { ExportButtons } from '@/components/common/ExportButtons';

interface RetailerSummary {
  retailer: string;
  tickets: LiveGameSalesItem[];
  total_bets: number;
  paid_count: number;
  unpaid_count: number;
  active_count: number;
  expired_count: number;
}

export default function DetailedDrawAccountingPage() {
  const [report, setReport] = useState<LiveGameSalesReport | null>(null);
  const [templates, setTemplates] = useState<GameTemplate[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [loadingGames, setLoadingGames] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(50);
  const [isExporting, setIsExporting] = useState(false);

  const fetchTemplates = async () => {
    try {
      setLoadingTemplates(true);
      const allTemplates = await templateAPI.listTemplates();
      setTemplates(allTemplates);
    } catch (error) {
      console.error('Error fetching templates:', error);
    } finally {
      setLoadingTemplates(false);
    }
  };

  const fetchGamesForTemplate = async (templateId: number) => {
    try {
      setLoadingGames(true);
      // Get all games and filter by template on client side since API doesn't support template_id filter
      const allGames = await gameAPI.listGames();
      const filteredGames = allGames.filter(game => game.template_id === templateId);
      setGames(filteredGames);
      setSelectedGameId(null); // Reset game selection when template changes
    } catch (error) {
      console.error('Error fetching games for template:', error);
      setGames([]);
    } finally {
      setLoadingGames(false);
    }
  };


  const fetchDetailedDrawAccounting = async () => {
    if (!selectedGameId) return;
    
    try {
      setLoading(true);
      setErrorMessage('');
      
      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
      };

      const data = await reportsAPI.getLiveGameSales(selectedGameId, params);
      setReport(data);
    } catch (error) {
      console.error('Error fetching detailed draw accounting:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    if (selectedTemplateId) {
      fetchGamesForTemplate(selectedTemplateId);
    }
  }, [selectedTemplateId]);

  useEffect(() => {
    if (selectedGameId) {
      fetchDetailedDrawAccounting();
    }
  }, [selectedGameId, currentPage]);


  const getSalesChannelBadge = (channel: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    switch (channel.toLowerCase()) {
      case 'online':
        return `${baseClasses} bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400`;
      case 'retail':
        return `${baseClasses} bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400`;
      case 'mobile':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'pos':
        return `${baseClasses} bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
    }
  };

  const getWinLoseStatusBadge = (status: string | null) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    
    if (!status) {
      return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
    }
    
    switch (status.toLowerCase()) {
      case 'win':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'lose':
        return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
      case 'pending':
        return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400`;
      case 'expired':
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
      default:
        return `${baseClasses} bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400`;
    }
  };

  // Calculate summary stats
  const totalTickets = report?.total || 0;
  const totalBets = report?.items.reduce((sum: number, item: LiveGameSalesItem) => sum + item.bet_count, 0) || 0;
  const paidTickets = report?.items.filter((item: LiveGameSalesItem) => item.paid === 'Yes').length || 0;
  const unpaidTickets = report?.items.filter((item: LiveGameSalesItem) => item.paid === 'No').length || 0;
  const activeTickets = report?.items.filter((item: LiveGameSalesItem) => item.expired === 'No').length || 0;
  const expiredTickets = report?.items.filter((item: LiveGameSalesItem) => item.expired === 'Yes').length || 0;

  // Group tickets by retailer for accounting
  const ticketsByRetailer: { [key: string]: RetailerSummary } = report?.items.reduce((acc: { [key: string]: RetailerSummary }, item: LiveGameSalesItem) => {
    const retailerId = item.retailer_number;
    if (!acc[retailerId]) {
      acc[retailerId] = {
        retailer: retailerId,
        tickets: [],
        total_bets: 0,
        paid_count: 0,
        unpaid_count: 0,
        active_count: 0,
        expired_count: 0,
      };
    }
    acc[retailerId].tickets.push(item);
    acc[retailerId].total_bets += item.bet_count;
    
    if (item.paid === 'Yes') {
      acc[retailerId].paid_count++;
    } else {
      acc[retailerId].unpaid_count++;
    }
    
    if (item.expired === 'No') {
      acc[retailerId].active_count++;
    } else {
      acc[retailerId].expired_count++;
    }
    
    return acc;
  }, {}) || {};

  const retailerSummaries = Object.values(ticketsByRetailer);

  // Handle exports
  const handleExport = async (type: 'excel' | 'pdf') => {
    if (!report || !selectedGameId) return;

    const selectedGame = games.find(g => g.id === selectedGameId);
    if (!selectedGame) return;

    setIsExporting(true);
    try {
      const title = `Detailed Draw Accounting Report - ${selectedGame.name}`;
      const subtitle = `Generated on ${new Date().toLocaleString()}`;

      // Prepare ticket data
      const ticketData = report.items.map(ticket => ({
        ticket_number: ticket.ticket_number,
        serial_number: ticket.serial_number,
        draw_id: ticket.draw_id,
        bet_count: ticket.bet_count,
        staked_numbers: ticket.staked_numbers,
        retailer_number: ticket.retailer_number,
        lmc_public_id: ticket.lmc_public_id || 'N/A',
        sales_channel: ticket.sales_channel,
        sales_time: new Date(ticket.sales_time).toLocaleString(),
        payment_status: ticket.paid,
        status: ticket.expired === 'No' ? 'Active' : 'Expired'
      }));

      // Prepare retailer summary data
      const summaryData = retailerSummaries.map(summary => ({
        retailer: summary.retailer,
        total_tickets: summary.tickets.length,
        total_bets: summary.total_bets,
        paid_tickets: summary.paid_count,
        unpaid_tickets: summary.unpaid_count,
        active_tickets: summary.active_count,
        expired_tickets: summary.expired_count
      }));

      const ticketColumns = [
        { header: 'Ticket #', key: 'ticket_number', width: 15 },
        { header: 'Serial Number', key: 'serial_number', width: 20 },
        { header: 'Draw ID', key: 'draw_id', width: 15 },
        { header: 'Bets', key: 'bet_count', width: 10 },
        { header: 'Numbers', key: 'staked_numbers', width: 20 },
        { header: 'Retailer', key: 'retailer_number', width: 20 },
        { header: 'LMC', key: 'lmc_public_id', width: 20 },
        { header: 'Channel', key: 'sales_channel', width: 15 },
        { header: 'Sales Time', key: 'sales_time', width: 20 },
        { header: 'Payment Status', key: 'payment_status', width: 15 },
        { header: 'Status', key: 'status', width: 15 }
      ];

      const summaryColumns = [
        { header: 'Retailer', key: 'retailer', width: 20 },
        { header: 'Total Tickets', key: 'total_tickets', width: 15 },
        { header: 'Total Bets', key: 'total_bets', width: 15 },
        { header: 'Paid Tickets', key: 'paid_tickets', width: 15 },
        { header: 'Unpaid Tickets', key: 'unpaid_tickets', width: 15 },
        { header: 'Active Tickets', key: 'active_tickets', width: 15 },
        { header: 'Expired Tickets', key: 'expired_tickets', width: 15 }
      ];

      if (type === 'excel') {
        // Export tickets sheet
        exportToExcel({
          filename: `detailed-draw-accounting-tickets-${selectedGame.name}-${Date.now()}`,
          sheetName: 'Tickets',
          columns: ticketColumns,
          data: ticketData as unknown as Record<string, unknown>[],
          title,
          subtitle: `${subtitle}\nTickets Report`
        });

        // Export summary sheet
        exportToExcel({
          filename: `detailed-draw-accounting-summary-${selectedGame.name}-${Date.now()}`,
          sheetName: 'Retailer Summary',
          columns: summaryColumns,
          data: summaryData as unknown as Record<string, unknown>[],
          title,
          subtitle: `${subtitle}\nRetailer Summary Report`
        });
      } else {
        // Export tickets PDF
        exportToPDF({
          filename: `detailed-draw-accounting-tickets-${selectedGame.name}-${Date.now()}`,
          columns: ticketColumns,
          data: ticketData as unknown as Record<string, unknown>[],
          title,
          subtitle: `${subtitle}\nTickets Report`
        });

        // Export summary PDF
        exportToPDF({
          filename: `detailed-draw-accounting-summary-${selectedGame.name}-${Date.now()}`,
          columns: summaryColumns,
          data: summaryData as unknown as Record<string, unknown>[],
          title,
          subtitle: `${subtitle}\nRetailer Summary Report`
        });
      }
    } catch (error) {
      console.error('Export error:', error);
      setErrorMessage('Failed to export report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Pagination
  const totalPages = Math.ceil(totalTickets / itemsPerPage);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <Link href="/reports" className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Detailed Draw Accounting
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Comprehensive accounting and audit trail for draw-specific ticket sales and payouts
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <ExportButtons
            onExport={handleExport}
            isExporting={isExporting}
          />
        </div>
      </div>

      {/* Template and Game Selection Filter */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Select Template and Game for Accounting</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Game Template
            </label>
            <select
              value={selectedTemplateId || ''}
              onChange={(e) => {
                const templateId = Number(e.target.value);
                setSelectedTemplateId(templateId);
                setCurrentPage(1);
              }}
              disabled={loadingTemplates}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">Select a template...</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
            {loadingTemplates && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Loading templates...</p>
            )}
            {templates.length === 0 && !loadingTemplates && (
              <p className="text-xs text-red-500 dark:text-red-400 mt-1">No templates available</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Game
            </label>
            <select
              value={selectedGameId || ''}
              onChange={(e) => {
                setSelectedGameId(Number(e.target.value));
                setCurrentPage(1);
              }}
              disabled={loadingGames || !selectedTemplateId}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white disabled:opacity-50"
            >
              <option value="">Select a game...</option>
              {games.map((game) => (
                <option key={game.id} value={game.id}>
                  {game.name} - Ends: {new Date(game.end_time).toLocaleDateString()}
                </option>
              ))}
            </select>
            {loadingGames && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Loading games...</p>
            )}
            {!selectedTemplateId && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Select a template first</p>
            )}
            {selectedTemplateId && games.length === 0 && !loadingGames && (
              <p className="text-xs text-orange-500 dark:text-orange-400 mt-1">No games found for this template</p>
            )}
          </div>
          <div className="flex items-end">
            <button
              onClick={fetchDetailedDrawAccounting}
              disabled={loading || !selectedGameId}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? 'Loading...' : 'Load Accounting Data'}
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Selected Template</div>
          <div className="text-lg font-bold text-gray-900 dark:text-white mt-1">
            {selectedTemplateId 
              ? templates.find(t => t.id === selectedTemplateId)?.name || 'Unknown'
              : 'None'
            }
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Selected Game</div>
          <div className="text-lg font-bold text-gray-900 dark:text-white mt-1">
            {selectedGameId 
              ? games.find(g => g.id === selectedGameId)?.name || `Game ${selectedGameId}`
              : 'None'
            }
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Tickets</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {totalTickets.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Bets</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            {totalBets.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Paid Tickets</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            {paidTickets.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Unpaid Tickets</div>
          <div className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
            {unpaidTickets.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Tickets</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {activeTickets.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Expired Tickets</div>
          <div className="text-2xl font-bold text-gray-600 dark:text-gray-400 mt-1">
            {expiredTickets.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Retailer Summary Cards */}
      {retailerSummaries.length > 0 && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Retailer Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {retailerSummaries.map((retailer: RetailerSummary) => (
              <div key={retailer.retailer} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Retailer: {retailer.retailer}
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Total Tickets:</span>
                    <span className="text-gray-900 dark:text-white">{retailer.tickets.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Total Bets:</span>
                    <span className="text-gray-900 dark:text-white">{retailer.total_bets}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-600 dark:text-green-400">Paid:</span>
                    <span className="text-green-600 dark:text-green-400">{retailer.paid_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-red-600 dark:text-red-400">Unpaid:</span>
                    <span className="text-red-600 dark:text-red-400">{retailer.unpaid_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-600 dark:text-blue-400">Active:</span>
                    <span className="text-blue-600 dark:text-blue-400">{retailer.active_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Expired:</span>
                    <span className="text-gray-600 dark:text-gray-400">{retailer.expired_count}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-red-800">{errorMessage}</p>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Accounting Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Detailed Ticket Accounting</h2>
          {totalPages > 1 && (
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Page {currentPage} of {totalPages}
              </span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading accounting data...</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Ticket ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Sales Channel
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Stakes & Numbers
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Game Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Retailer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Bet Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Amount Staked
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Winning Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {report?.items.map((ticket: LiveGameSalesItem) => (
                  <tr key={`${ticket.ticket_id}-${ticket.ticket_number}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-mono text-blue-600 dark:text-blue-400">
                        Ticket #{ticket.ticket_number}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Serial: {ticket.serial_number}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={getSalesChannelBadge(ticket.sales_channel)}>
                        {ticket.sales_channel}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        Draw: {ticket.draw_id}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Numbers: {ticket.staked_numbers}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                        Game {ticket.game_id}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {ticket.retailer_number}
                      </div>
                      {ticket.lmc_public_id && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          LMC: {ticket.lmc_public_id}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        Bets: {ticket.bet_count}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Time: {new Date(ticket.sales_time).toLocaleTimeString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        Payment Status
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {ticket.paid === 'Yes' ? 'Paid' : 'Unpaid'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        Status Details
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {ticket.expired === 'No' ? 'Active' : 'Expired'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col space-y-1">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          ticket.paid === 'Yes' 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                        }`}>
                          {ticket.paid === 'Yes' ? 'Paid' : 'Unpaid'}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          ticket.expired === 'No' 
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                        }`}>
                          {ticket.expired === 'No' ? 'Active' : 'Expired'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {(!report?.items || report.items.length === 0) && !loading && selectedGameId && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No accounting data</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  No ticket sales records found for the selected game.
                </p>
              </div>
            )}
            
            {!selectedGameId && !loading && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">Select template and game</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Choose a template and then select a game to view its detailed accounting data.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, totalTickets)} of {totalTickets} results
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1 || loading}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-sm text-gray-700 dark:text-gray-300">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages || loading}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
