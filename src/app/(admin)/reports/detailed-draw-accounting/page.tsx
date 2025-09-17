'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { reportsAPI, DetailedDrawAccountingReport, DetailedDrawAccountingItem, DetailedDrawAccountingParams, handleAPIError, Game, gameAPI, GameTemplate, templateAPI, drawAPI } from '@/lib/api';
import { exportToExcel, exportToPDF } from '@/utils/exportUtils';
import { ExportButtons } from '@/components/common/ExportButtons';

interface RetailerSummary {
  retailer: string;
  tickets: DetailedDrawAccountingItem[];
  total_bets: number;
  total_amount_staked: number;
  total_winning_amount: number;
  pending_count: number;
  win_count: number;
  lose_count: number;
}

export default function DetailedDrawAccountingPage() {
  const [report, setReport] = useState<DetailedDrawAccountingReport | null>(null);
  const [templates, setTemplates] = useState<GameTemplate[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [availableDraws, setAvailableDraws] = useState<{draw_id: string, draw_time: string}[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [loadingGames, setLoadingGames] = useState(false);
  const [loadingDates, setLoadingDates] = useState(false);
  const [loadingDraws, setLoadingDraws] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [selectedGameName, setSelectedGameName] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedDrawId, setSelectedDrawId] = useState<string>('');
  const [selectedClosingDate, setSelectedClosingDate] = useState<string>('');
  const [filterType, setFilterType] = useState<'game' | 'date'>('game');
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
        setSelectedGameName(''); // Reset game selection when template changes
        setSelectedDate('');
        setSelectedDrawId('');
        setAvailableDates([]);
        setAvailableDraws([]);
    } catch (error) {
      console.error('Error fetching games for template:', error);
      setGames([]);
    } finally {
      setLoadingGames(false);
    }
  };

  const fetchDatesForGame = async (gameName: string) => {
    try {
      setLoadingDates(true);
      // Get games with the selected name and extract unique end dates
      const gamesWithName = games.filter(game => game.name === gameName);
      const uniqueDates = [...new Set(gamesWithName.map(game => {
        const endDate = new Date(game.end_time);
        return endDate.toISOString().split('T')[0]; // Format as YYYY-MM-DD
      }))].sort();
      
      setAvailableDates(uniqueDates);
      setSelectedDate(''); // Reset date selection
      setSelectedDrawId(''); // Reset draw selection
      setAvailableDraws([]);
    } catch (error) {
      console.error('Error fetching dates for game:', error);
      setAvailableDates([]);
    } finally {
      setLoadingDates(false);
    }
  };

  const fetchDrawsForGameAndDate = async (gameName: string, selectedDate: string) => {
    try {
      setLoadingDraws(true);
      // Find games with the selected name and date
      const gamesWithNameAndDate = games.filter(game => {
        const gameEndDate = new Date(game.end_time).toISOString().split('T')[0];
        return game.name === gameName && gameEndDate === selectedDate;
      });

      // For each game, we need to fetch its draws
      const allDraws: {draw_id: string, draw_time: string}[] = [];
      
      for (const game of gamesWithNameAndDate) {
        try {
          const draws = await drawAPI.listDrawsForGame(game.id);
          draws.forEach(draw => {
            allDraws.push({
              draw_id: draw.draw_identifier,
              draw_time: draw.draw_time
            });
          });
        } catch (error) {
          console.error(`Error fetching draws for game ${game.id}:`, error);
        }
      }

      // Sort draws by draw time
      allDraws.sort((a, b) => new Date(a.draw_time).getTime() - new Date(b.draw_time).getTime());
      
      setAvailableDraws(allDraws);
      setSelectedDrawId(''); // Reset draw selection
    } catch (error) {
      console.error('Error fetching draws for game and date:', error);
      setAvailableDraws([]);
    } finally {
      setLoadingDraws(false);
    }
  };

  const fetchDetailedDrawAccounting = async () => {
    // Validate that either draw_id or closing_date is provided
    if (filterType === 'game' && !selectedDrawId) return;
    if (filterType === 'date' && !selectedClosingDate) return;
    
    try {
      setLoading(true);
      setErrorMessage('');
      
      const params: DetailedDrawAccountingParams = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        ...(filterType === 'game' ? { draw_id: selectedDrawId } : {}),
        ...(filterType === 'date' ? { closing_date: selectedClosingDate } : {}),
      };

      const data = await reportsAPI.getDetailedDrawAccounting(params);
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
    if (selectedGameName && games.length > 0) {
      fetchDatesForGame(selectedGameName);
    }
  }, [selectedGameName, games]);

  useEffect(() => {
    if (selectedGameName && selectedDate) {
      fetchDrawsForGameAndDate(selectedGameName, selectedDate);
    }
  }, [selectedGameName, selectedDate, games]);

  useEffect(() => {
    if ((filterType === 'game' && selectedDrawId) || (filterType === 'date' && selectedClosingDate)) {
      fetchDetailedDrawAccounting();
    }
  }, [selectedDrawId, selectedClosingDate, filterType, currentPage]);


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

  const getClaimStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    
    switch (status.toLowerCase()) {
      case 'claimed':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'unclaimed':
        return `${baseClasses} bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400`;
      case 'n/a':
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
      default:
        return `${baseClasses} bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400`;
    }
  };

  const getExpiryStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    
    switch (status.toLowerCase()) {
      case 'expired':
        return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
      case 'unexpired':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'n/a':
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
      default:
        return `${baseClasses} bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400`;
    }
  };

  // Calculate summary stats
  const totalTickets = report?.total || 0;
  const totalBets = report?.items.reduce((sum: number, item: DetailedDrawAccountingItem) => sum + item.no_of_bets, 0) || 0;
  const totalAmountStaked = report?.items.reduce((sum: number, item: DetailedDrawAccountingItem) => sum + item.amount_staked, 0) || 0;
  const totalWinningAmount = report?.items.reduce((sum: number, item: DetailedDrawAccountingItem) => sum + item.winning_amount, 0) || 0;
  const totalClaimedAmount = report?.items
    .filter((item: DetailedDrawAccountingItem) => item.claim_status?.toLowerCase() === 'claimed')
    .reduce((sum: number, item: DetailedDrawAccountingItem) => sum + item.winning_amount, 0) || 0;
  const pendingTickets = report?.items.filter((item: DetailedDrawAccountingItem) => item.win_lose === 'Pending').length || 0;
  const winTickets = report?.items.filter((item: DetailedDrawAccountingItem) => item.win_lose === 'Win').length || 0;
  const loseTickets = report?.items.filter((item: DetailedDrawAccountingItem) => item.win_lose === 'Lose').length || 0;
  const claimedTickets = report?.items.filter((item: DetailedDrawAccountingItem) => item.claim_status?.toLowerCase() === 'claimed').length || 0;
  const unclaimedTickets = report?.items.filter((item: DetailedDrawAccountingItem) => item.claim_status?.toLowerCase() === 'unclaimed').length || 0;
  
  // Get cumulative values from the last item if available
  const lastItem = report?.items && report.items.length > 0 ? report.items[report.items.length - 1] : null;
  const cumulativeBets = lastItem?.no_of_bets_cumulative || 0;
  const cumulativeAmountStaked = lastItem?.amount_staked_cumulative || 0;
  const cumulativeWinningAmount = lastItem?.winning_amount_cumulative || 0;
  const cumulativeWinBets = lastItem?.win_bets_cumulative || 0;

  // Group tickets by retailer for accounting
  const ticketsByRetailer: { [key: string]: RetailerSummary } = report?.items.reduce((acc: { [key: string]: RetailerSummary }, item: DetailedDrawAccountingItem) => {
    const retailerId = item.retailer;
    if (!acc[retailerId]) {
      acc[retailerId] = {
        retailer: retailerId,
        tickets: [],
        total_bets: 0,
        total_amount_staked: 0,
        total_winning_amount: 0,
        pending_count: 0,
        win_count: 0,
        lose_count: 0,
      };
    }
    acc[retailerId].tickets.push(item);
    acc[retailerId].total_bets += item.no_of_bets;
    acc[retailerId].total_amount_staked += item.amount_staked;
    acc[retailerId].total_winning_amount += item.winning_amount;
    
    if (item.win_lose === 'Pending') {
      acc[retailerId].pending_count++;
    } else if (item.win_lose === 'Win') {
      acc[retailerId].win_count++;
    } else if (item.win_lose === 'Lose') {
      acc[retailerId].lose_count++;
    }
    
    return acc;
  }, {}) || {};

  const retailerSummaries = Object.values(ticketsByRetailer);

  // Handle CSV export directly from API
  const handleCSVExport = async () => {
    try {
      setIsExporting(true);
      const params = {
        skip: 0,
        limit: 500, // Export more records
        export_csv: true,
        ...(filterType === 'game' ? { draw_id: selectedDrawId } : {}),
        ...(filterType === 'date' ? { closing_date: selectedClosingDate } : {}),
      };

      // This will trigger a download from the API
      await reportsAPI.getDetailedDrawAccounting(params);
    } catch (error) {
      console.error('CSV export error:', error);
      setErrorMessage('Failed to export CSV. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Handle exports
  const handleExport = async (type: 'excel' | 'pdf') => {
    if (!report) return;

    setIsExporting(true);
    try {
      const reportTitle = filterType === 'game' && selectedGameName 
        ? `Detailed Draw Accounting Report - ${selectedGameName} - ${selectedDrawId}`
        : filterType === 'date' 
        ? `Detailed Draw Accounting Report - ${selectedClosingDate}`
        : 'Detailed Draw Accounting Report';
      
      const title = reportTitle;
      const subtitle = `Generated on ${new Date().toLocaleString()}`;

      // Prepare ticket data
      const ticketData = report.items.map(ticket => ({
        serial_no: ticket.serial_no,
        ticket_public_id: ticket.ticket_public_id,
        draw_id: ticket.draw_id,
        sales_channel: ticket.sales_channel,
        stakes_per_line: ticket.stakes_per_line,
        game_type: ticket.game_type,
        staked_no: ticket.staked_no,
        retailer: ticket.retailer,
        winning_no: ticket.winning_no || 'N/A',
        no_of_bets: ticket.no_of_bets,
        no_of_bets_cumulative: ticket.no_of_bets_cumulative,
        amount_staked: ticket.amount_staked,
        amount_staked_cumulative: ticket.amount_staked_cumulative,
        win_lose: ticket.win_lose,
        win_bets_cumulative: ticket.win_bets_cumulative,
        winning_amount: ticket.winning_amount,
        winning_amount_cumulative: ticket.winning_amount_cumulative,
        claim_status: ticket.claim_status,
        expiry_status: ticket.expiry_status,
        sales_timestamp: ticket.sales_timestamp
      }));

      // Prepare retailer summary data
      const summaryData = retailerSummaries.map(summary => ({
        retailer: summary.retailer,
        total_tickets: summary.tickets.length,
        total_bets: summary.total_bets,
        total_amount_staked: summary.total_amount_staked,
        total_winning_amount: summary.total_winning_amount,
        pending_tickets: summary.pending_count,
        win_tickets: summary.win_count,
        lose_tickets: summary.lose_count
      }));

      const ticketColumns = [
        { header: 'Serial No', key: 'serial_no', width: 10 },
        { header: 'Ticket ID', key: 'ticket_public_id', width: 20 },
        { header: 'Draw ID', key: 'draw_id', width: 15 },
        { header: 'Sales Channel', key: 'sales_channel', width: 15 },
        { header: 'Stakes/Line', key: 'stakes_per_line', width: 12 },
        { header: 'Game Type', key: 'game_type', width: 12 },
        { header: 'Staked No', key: 'staked_no', width: 15 },
        { header: 'Retailer', key: 'retailer', width: 20 },
        { header: 'Winning No', key: 'winning_no', width: 15 },
        { header: 'No of Bets', key: 'no_of_bets', width: 12 },
        { header: 'Cumulative Bets', key: 'no_of_bets_cumulative', width: 15 },
        { header: 'Amount Staked', key: 'amount_staked', width: 15 },
        { header: 'Cumulative Staked', key: 'amount_staked_cumulative', width: 18 },
        { header: 'Win/Lose', key: 'win_lose', width: 12 },
        { header: 'Cumulative Win Bets', key: 'win_bets_cumulative', width: 18 },
        { header: 'Winning Amount', key: 'winning_amount', width: 15 },
        { header: 'Cumulative Winnings', key: 'winning_amount_cumulative', width: 20 },
        { header: 'Claim Status', key: 'claim_status', width: 15 },
        { header: 'Expiry Status', key: 'expiry_status', width: 15 },
        { header: 'Sales Timestamp', key: 'sales_timestamp', width: 18 }
      ];

      const summaryColumns = [
        { header: 'Retailer', key: 'retailer', width: 20 },
        { header: 'Total Tickets', key: 'total_tickets', width: 15 },
        { header: 'Total Bets', key: 'total_bets', width: 15 },
        { header: 'Total Staked', key: 'total_amount_staked', width: 15 },
        { header: 'Total Winnings', key: 'total_winning_amount', width: 15 },
        { header: 'Pending Tickets', key: 'pending_tickets', width: 15 },
        { header: 'Win Tickets', key: 'win_tickets', width: 15 },
        { header: 'Lose Tickets', key: 'lose_tickets', width: 15 }
      ];

      const filenameSuffix = filterType === 'game' && selectedGameName 
        ? `${selectedGameName.replace(/[^a-zA-Z0-9]/g, '-')}-${selectedDrawId}`
        : filterType === 'date' 
        ? selectedClosingDate
        : 'report';

      if (type === 'excel') {
        // Export tickets sheet
        exportToExcel({
          filename: `detailed-draw-accounting-tickets-${filenameSuffix}-${Date.now()}`,
          sheetName: 'Tickets',
          columns: ticketColumns,
          data: ticketData as unknown as Record<string, unknown>[],
          title,
          subtitle: `${subtitle}\nTickets Report`
        });

        // Export summary sheet
        exportToExcel({
          filename: `detailed-draw-accounting-summary-${filenameSuffix}-${Date.now()}`,
          sheetName: 'Retailer Summary',
          columns: summaryColumns,
          data: summaryData as unknown as Record<string, unknown>[],
          title,
          subtitle: `${subtitle}\nRetailer Summary Report`
        });
      } else {
        // Export tickets PDF
        exportToPDF({
          filename: `detailed-draw-accounting-tickets-${filenameSuffix}-${Date.now()}`,
          columns: ticketColumns,
          data: ticketData as unknown as Record<string, unknown>[],
          title,
          subtitle: `${subtitle}\nTickets Report`
        });

        // Export summary PDF
        exportToPDF({
          filename: `detailed-draw-accounting-summary-${filenameSuffix}-${Date.now()}`,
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
    <div className="space-y-6 max-w-full overflow-hidden">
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
          <button
            onClick={handleCSVExport}
            disabled={isExporting || (!selectedDrawId && !selectedClosingDate)}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            {isExporting ? (
              <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg className="-ml-1 mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            )}
            Export CSV
          </button>
          <ExportButtons
            onExport={handleExport}
            isExporting={isExporting}
          />
        </div>
      </div>

      {/* Filter Selection */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Filter Options</h3>
        
        {/* Filter Type Selection */}
        <div className="mb-4">
          <div className="flex space-x-4">
            <label className="inline-flex items-center">
              <input
                type="radio"
                className="form-radio"
                name="filterType"
                value="game"
                checked={filterType === 'game'}
                onChange={(e) => {
                  setFilterType(e.target.value as 'game' | 'date');
                  setCurrentPage(1);
                }}
              />
              <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Filter by Game</span>
            </label>
            <label className="inline-flex items-center">
              <input
                type="radio"
                className="form-radio"
                name="filterType"
                value="date"
                checked={filterType === 'date'}
                onChange={(e) => {
                  setFilterType(e.target.value as 'game' | 'date');
                  setCurrentPage(1);
                }}
              />
              <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Filter by Closing Date</span>
            </label>
          </div>
        </div>

        {/* Game Filter */}
        {filterType === 'game' && (
          <div className="space-y-4">
            {/* First Row: Template and Game Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  Game Name
                </label>
                <select
                  value={selectedGameName}
                  onChange={(e) => {
                    setSelectedGameName(e.target.value);
                    setCurrentPage(1);
                  }}
                  disabled={loadingGames || !selectedTemplateId}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white disabled:opacity-50"
                >
                  <option value="">Select a game name...</option>
                  {/* Get unique game names */}
                  {[...new Set(games.map(game => game.name))].map((gameName) => (
                    <option key={gameName} value={gameName}>
                      {gameName}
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
            </div>

            {/* Second Row: Date and Draw ID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  End Date
                </label>
                <select
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  disabled={loadingDates || !selectedGameName}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white disabled:opacity-50"
                >
                  <option value="">Select an end date...</option>
                  {availableDates.map((date) => (
                    <option key={date} value={date}>
                      {new Date(date).toLocaleDateString()}
                    </option>
                  ))}
                </select>
                {loadingDates && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Loading dates...</p>
                )}
                {!selectedGameName && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Select a game name first</p>
                )}
                {selectedGameName && availableDates.length === 0 && !loadingDates && (
                  <p className="text-xs text-orange-500 dark:text-orange-400 mt-1">No dates found for this game</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Draw ID
                </label>
                <select
                  value={selectedDrawId}
                  onChange={(e) => {
                    setSelectedDrawId(e.target.value);
                    setCurrentPage(1);
                  }}
                  disabled={loadingDraws || !selectedDate}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white disabled:opacity-50"
                >
                  <option value="">Select a draw ID...</option>
                  {availableDraws.map((draw) => (
                    <option key={draw.draw_id} value={draw.draw_id}>
                      {draw.draw_id} - {new Date(draw.draw_time).toLocaleDateString()} {new Date(draw.draw_time).toLocaleTimeString()}
                    </option>
                  ))}
                </select>
                {loadingDraws && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Loading draws...</p>
                )}
                {!selectedDate && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Select a date first</p>
                )}
                {selectedDate && availableDraws.length === 0 && !loadingDraws && (
                  <p className="text-xs text-orange-500 dark:text-orange-400 mt-1">No draws found for this date</p>
                )}
              </div>
            </div>

            {/* Load Button */}
            <div className="flex justify-center">
              <button
                onClick={fetchDetailedDrawAccounting}
                disabled={loading || !selectedDrawId}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
              >
                {loading ? 'Loading...' : 'Load Accounting Data'}
              </button>
            </div>
          </div>
        )}

        {/* Date Filter */}
        {filterType === 'date' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Closing Date
              </label>
              <input
                type="date"
                value={selectedClosingDate}
                onChange={(e) => {
                  setSelectedClosingDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Select a closing date to view draws</p>
            </div>
            <div className="flex items-end">
              <button
                onClick={fetchDetailedDrawAccounting}
                disabled={loading || !selectedClosingDate}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
              >
                {loading ? 'Loading...' : 'Load Accounting Data'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Filter Type</div>
          <div className="text-lg font-bold text-gray-900 dark:text-white mt-1">
            {filterType === 'game' 
              ? (selectedDrawId 
                  ? `${selectedGameName} - Draw: ${selectedDrawId}`
                  : 'No Draw Selected'
                )
              : (selectedClosingDate || 'No Date Selected')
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
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Amount Staked</div>
          <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
            GHS {totalAmountStaked.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Winnings</div>
          <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">
            GHS {totalWinningAmount.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Claimed Amount</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            GHS {totalClaimedAmount.toLocaleString()}
          </div>
        </div>
        {/* Commented out less critical metrics to reduce clutter */}
        {/* <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Bets</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            {totalBets.toLocaleString()}
          </div>
        </div> */}
        {/* <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Pending Tickets</div>
          <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">
            {pendingTickets.toLocaleString()}
          </div>
        </div> */}
        {/* <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Win Tickets</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            {winTickets.toLocaleString()}
          </div>
        </div> */}
        {/* <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Lose Tickets</div>
          <div className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
            {loseTickets.toLocaleString()}
          </div>
        </div> */}
        {/* <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Claimed Tickets</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            {claimedTickets.toLocaleString()}
          </div>
        </div> */}
        {/* <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Unclaimed Tickets</div>
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 mt-1">
            {unclaimedTickets.toLocaleString()}
          </div>
        </div> */}
      </div>

      {/* Cumulative Summary Cards */}
      {lastItem && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Cumulative Totals</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Cumulative Bets</div>
              <div className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                {cumulativeBets.toLocaleString()}
              </div>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Cumulative Amount Staked</div>
              <div className="text-xl font-bold text-purple-600 dark:text-purple-400 mt-1">
                GHS {cumulativeAmountStaked.toLocaleString()}
              </div>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Cumulative Win Bets</div>
              <div className="text-xl font-bold text-green-600 dark:text-green-400 mt-1">
                {cumulativeWinBets.toLocaleString()}
              </div>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Cumulative Winnings</div>
              <div className="text-xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">
                GHS {cumulativeWinningAmount.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Retailer Summary Cards */}
      {retailerSummaries.length > 0 && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Game Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {retailerSummaries.map((retailer: RetailerSummary) => (
              <div key={retailer.retailer} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Retailer: {retailer.retailer}
                </div>
                {retailer.tickets.length > 0 && retailer.tickets[0].draw_id && (
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                    Draw ID: {retailer.tickets[0].draw_id}
                  </div>
                )}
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
                    <span className="text-purple-600 dark:text-purple-400">Amount Staked:</span>
                    <span className="text-purple-600 dark:text-purple-400">GHS {retailer.total_amount_staked.toLocaleString()}</span>
                  </div>
                  {/* <div className="flex justify-between">
                    <span className="text-yellow-600 dark:text-yellow-400">Winnings:</span>
                    <span className="text-yellow-600 dark:text-yellow-400">GHS {retailer.total_winning_amount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-yellow-600 dark:text-yellow-400">Pending:</span>
                    <span className="text-yellow-600 dark:text-yellow-400">{retailer.pending_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-600 dark:text-green-400">Win:</span>
                    <span className="text-green-600 dark:text-green-400">{retailer.win_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-red-600 dark:text-red-400">Lose:</span>
                    <span className="text-red-600 dark:text-red-400">{retailer.lose_count}</span>
                  </div> */}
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
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden w-full" style={{ maxWidth: '100%' }}>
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
          <div className="overflow-x-auto overflow-y-visible" style={{ maxWidth: '100%' }}>
            <table className="divide-y divide-gray-200 dark:divide-gray-700" style={{ minWidth: '1200px', width: 'max-content' }}>
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Serial No
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Ticket ID
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Sales Channel
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Game Details
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Numbers
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Retailer
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Bet Details
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Amount & Winnings
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Cumulative Values
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Status
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Claim Status
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Expiry Status
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    Sales Timestamp
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {report?.items.map((ticket: DetailedDrawAccountingItem) => (
                  <tr key={`${ticket.serial_no}-${ticket.ticket_public_id}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-3 py-4 whitespace-nowrap">
                      <div className="text-sm font-mono text-blue-600 dark:text-blue-400">
                        #{ticket.serial_no}
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <div className="text-sm font-mono text-gray-900 dark:text-white">
                        {ticket.ticket_public_id}
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <span className={getSalesChannelBadge(ticket.sales_channel)}>
                        {ticket.sales_channel}
                      </span>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {ticket.game_type}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Stakes: GHS {ticket.stakes_per_line}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Draw: {ticket.draw_id}
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        Staked: {ticket.staked_no}
                      </div>
                      {ticket.winning_no && (
                        <div className="text-xs text-green-600 dark:text-green-400">
                          Winning: {ticket.winning_no}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {ticket.retailer}
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        Bets: {ticket.no_of_bets}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Cumulative: {ticket.no_of_bets_cumulative}
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        Staked: GHS {ticket.amount_staked.toLocaleString()}
                      </div>
                      <div className="text-xs text-green-600 dark:text-green-400">
                        Winnings: GHS {ticket.winning_amount.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Staked: GHS {ticket.amount_staked_cumulative.toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Winnings: GHS {ticket.winning_amount_cumulative.toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Win Bets: {ticket.win_bets_cumulative}
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <span className={getWinLoseStatusBadge(ticket.win_lose)}>
                        {ticket.win_lose}
                      </span>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <span className={getClaimStatusBadge(ticket.claim_status)}>
                        {ticket.claim_status}
                      </span>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <span className={getExpiryStatusBadge(ticket.expiry_status)}>
                        {ticket.expiry_status}
                      </span>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {new Date(ticket.sales_timestamp).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(ticket.sales_timestamp).toLocaleTimeString()}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {(!report?.items || report.items.length === 0) && !loading && ((filterType === 'game' && selectedDrawId) || (filterType === 'date' && selectedClosingDate)) && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No accounting data</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  No ticket sales records found for the selected {filterType === 'game' ? 'game' : 'closing date'}.
                </p>
              </div>
            )}
            
            {((filterType === 'game' && !selectedDrawId) || (filterType === 'date' && !selectedClosingDate)) && !loading && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">Select filter criteria</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {filterType === 'game' 
                    ? 'Choose a template, then select a game name, date, and draw ID to view detailed accounting data.'
                    : 'Select a closing date to view detailed accounting data for draws on that date.'
                  }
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
