'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  DetailedDrawAccountingReport,
  DetailedDrawAccountingItem,
  handleAPIError,
  GameConfiguration,
  gameConfigurationAPI
} from '@/lib/api';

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
  const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingConfigurations, setLoadingConfigurations] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedConfiguration, setSelectedConfiguration] = useState<GameConfiguration | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(50);
  const [isExporting, setIsExporting] = useState(false);

  const fetchConfigurations = useCallback(async () => {
    try {
      setLoadingConfigurations(true);
      const configsData = await gameConfigurationAPI.listConfigurations();
      setConfigurations(configsData);
    } catch (error) {
      console.error('Error fetching configurations:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoadingConfigurations(false);
    }
  }, []);


  const handleConfigurationChange = useCallback(async (configId: number) => {
    const config = configurations.find(c => c.id === configId);
    setSelectedConfiguration(config || null);
    setReport(null);
  }, [configurations]);


  const fetchDetailedDrawAccounting = useCallback(async () => {
    // Validate that template_id and date are provided
    if (!selectedConfiguration || !selectedDate) return;

    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        template_id: selectedConfiguration.id,
        date: selectedDate,
      };

      const data = await reportsAPI.getDetailedDrawAccounting(params);
      setReport(data);
    } catch (error) {
      console.error('Error fetching detailed draw accounting:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [selectedConfiguration, selectedDate, currentPage, itemsPerPage]);

  useEffect(() => {
    fetchConfigurations();
  }, [fetchConfigurations]);

  useEffect(() => {
    if (selectedConfiguration && selectedDate) {
      fetchDetailedDrawAccounting();
    }
  }, [selectedConfiguration, selectedDate, currentPage, fetchDetailedDrawAccounting]);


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
  const totalAmountStaked = report?.items.reduce((sum: number, item: DetailedDrawAccountingItem) => sum + Number(item.amount_staked), 0) || 0;
  const totalWinningAmount = report?.items.reduce((sum: number, item: DetailedDrawAccountingItem) => sum + Number(item.winning_amount), 0) || 0;
  const totalClaimedAmount = report?.items
    .filter((item: DetailedDrawAccountingItem) => item.claim_status?.toLowerCase() === 'claimed')
    .reduce((sum: number, item: DetailedDrawAccountingItem) => sum + Number(item.winning_amount), 0) || 0;
  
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
    acc[retailerId].total_bets += Number(item.no_of_bets);
    acc[retailerId].total_amount_staked += Number(item.amount_staked);
    acc[retailerId].total_winning_amount += Number(item.winning_amount);
    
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

  // Handle CSV export
  const handleCSVExport = async () => {
    if (!selectedConfiguration || !selectedDate) return;

    setIsExporting(true);
    try {
      await reportsAPI.exportDetailedDrawAccountingCSV({
        template_id: selectedConfiguration.id,
        date: selectedDate,
      });
    } catch (error) {
      console.error('CSV Export error:', error);
      setErrorMessage('Failed to export CSV report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Handle XLSX export
  const handleXLSXExport = async () => {
    if (!selectedConfiguration || !selectedDate) return;

    setIsExporting(true);
    try {
      await reportsAPI.exportDetailedDrawAccountingXLSX({
        template_id: selectedConfiguration.id,
        date: selectedDate,
      });
    } catch (error) {
      console.error('XLSX Export error:', error);
      setErrorMessage('Failed to export XLSX report. Please try again.');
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
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Detailed Draw Accounting
            </h1>
          </div>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={handleCSVExport}
            disabled={isExporting || !selectedConfiguration || !selectedDate}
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
          <button
            onClick={handleXLSXExport}
            disabled={isExporting || !selectedConfiguration || !selectedDate}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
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
            Export XLSX
          </button>
        </div>
      </div>

      {/* Filter Selection */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Step 1: Configuration Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Game Configuration *
            </label>
            <select
              value={selectedConfiguration?.id || ''}
              onChange={(e) => handleConfigurationChange(Number(e.target.value))}
              disabled={loadingConfigurations}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">Select a configuration...</option>
              {configurations.map((config) => (
                <option key={config.id} value={config.id}>
                  {config.name}
                </option>
              ))}
            </select>
            {loadingConfigurations && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Loading configurations...</p>
            )}
            {configurations.length === 0 && !loadingConfigurations && (
              <p className="text-xs text-red-500 dark:text-red-400 mt-1">No configurations available</p>
            )}
          </div>

          {/* Step 2: Date Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Date *
            </label>
            <div className="relative">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setCurrentPage(1);
                }}
                onClick={(e) => {
                  // Force the date picker to open on click
                  const input = e.currentTarget;
                  if (input.showPicker) {
                    input.showPicker();
                  }
                }}
                disabled={!selectedConfiguration}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white disabled:opacity-50 cursor-pointer"
                style={{
                  colorScheme: 'light dark',
                }}
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
            {!selectedConfiguration && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Select configuration first</p>
            )}
            {selectedConfiguration && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Click to select a date to view accounting data</p>
            )}
          </div>
        </div>

        {/* Load Button */}
        {selectedConfiguration && (
          <div className="mt-6 flex justify-end">
            <button
              onClick={fetchDetailedDrawAccounting}
              disabled={loading || !selectedDate}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? 'Loading...' : 'Load Report'}
            </button>
          </div>
        )}
      </div>

      {/* Draw ID Display */}
      {report?.items && report.items.length > 0 && report.items[0].draw_id && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Draw ID
            </h3>
            <div className="text-xl font-bold text-gray-900 dark:text-white">
              {report.items[0].draw_id}
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      {report && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 mb-4">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="text-sm text-yellow-800 dark:text-yellow-300">
              <span className="font-semibold">Note:</span> Summary statistics below reflect only the current page ({itemsPerPage} items per page). For complete totals, see the &quot;Cumulative Totals&quot; section.
            </div>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Configuration & Date</div>
          <div className="text-lg font-bold text-gray-900 dark:text-white mt-1">
            {selectedConfiguration?.name || 'No Configuration Selected'}
          </div>
          {selectedDate && (
            <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {new Date(selectedDate).toLocaleDateString()}
            </div>
          )}
        </div>
        {report?.items && report.items.length > 0 && report.items[0].winning_no && (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Winning Numbers</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {report.items[0].winning_no.split(',').map((num, index) => (
                <span key={index} className="inline-flex items-center justify-center min-w-[32px] px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded text-sm font-mono font-medium">
                  {num.trim()}
                </span>
              ))}
            </div>
          </div>
        )}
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
                      <div className={`text-xs ${ticket.win_lose?.toLowerCase() === 'lose' ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}`}>
                        Amount won: GHS {ticket.winning_amount_cumulative.toLocaleString()}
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

            {(!report?.items || report.items.length === 0) && !loading && selectedConfiguration && selectedDate && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No accounting data</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  No ticket sales records found for the selected configuration and date.
                </p>
              </div>
            )}

            {(!selectedConfiguration || !selectedDate) && !loading && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">Select report criteria</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Choose a configuration and select a date to view detailed accounting data.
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