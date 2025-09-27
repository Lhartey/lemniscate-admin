'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { 
  reportsAPI, 
  LiveGameSalesReport, 
  LiveGameSalesItem, 
  handleAPIError, 
  Game, 
  GameConfiguration,
  gameAPI,
  gameConfigurationAPI 
} from '@/lib/api';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { exportToExcel, exportToPDF } from '@/utils/exportUtils';
import { ExportButtons } from '@/components/common/ExportButtons';

export default function LiveGameSalesReportPage() {
  const [report, setReport] = useState<LiveGameSalesReport | null>(null);
  const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingConfigurations, setLoadingConfigurations] = useState(true);
  const [loadingGames, setLoadingGames] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedConfiguration, setSelectedConfiguration] = useState<GameConfiguration | null>(null);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(50);
  const [autoRefresh, setAutoRefresh] = useState(false);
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

  const fetchGamesFromConfiguration = useCallback(async (configId: number) => {
    try {
      setLoadingGames(true);
      const gamesData = await gameConfigurationAPI.getGamesFromConfiguration(configId);
      // Show games that are either active or have recently ended (for live sales reporting)
      // Include games with status 'active', 'drawing', 'completed' but not 'cancelled' or 'scheduled'
      const eligibleGames = gamesData.filter(game => 
        game.status === 'active' || 
        game.status === 'drawing' || 
        game.status === 'completed' ||
        game.is_active
      );
      setGames(eligibleGames);
      
      // Auto-select first game if available
      if (eligibleGames.length > 0 && !selectedGameId) {
        setSelectedGameId(eligibleGames[0].id);
      } else if (eligibleGames.length === 0) {
        setSelectedGameId(null);
        setReport(null);
      }
    } catch (error) {
      console.error('Error fetching games from configuration:', error);
      setErrorMessage(handleAPIError(error));
      setGames([]);
    } finally {
      setLoadingGames(false);
    }
  }, [selectedGameId]);

  const handleConfigurationChange = useCallback(async (configId: number) => {
    const config = configurations.find(c => c.id === configId);
    setSelectedConfiguration(config || null);
    setSelectedGameId(null);
    setGames([]);
    setReport(null);
    
    if (configId) {
      await fetchGamesFromConfiguration(configId);
    }
  }, [configurations, fetchGamesFromConfiguration]);

  const fetchLiveGameSales = useCallback(async () => {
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
      console.error('Error fetching live game sales:', error);
      setErrorMessage(handleAPIError(error));
      throw error; // Re-throw for useAutoRefresh error handling
    } finally {
      setLoading(false);
    }
  }, [selectedGameId, currentPage, itemsPerPage]);

  // Setup auto-refresh with advanced features
  const {
    lastUpdateTime,
    currentInterval,
    errorCount,
    isVisible,
    refresh: triggerRefresh
  } = useAutoRefresh(fetchLiveGameSales, {
    enabled: autoRefresh && !!selectedGameId,
    baseInterval: 30000, // 30 seconds
    minInterval: 5000, // 5 seconds
    maxInterval: 60000, // 1 minute
    backoffFactor: 1.5,
    maxRetries: 3
  });

  useEffect(() => {
    fetchConfigurations();
  }, [fetchConfigurations]);

  useEffect(() => {
    if (selectedGameId) {
      fetchLiveGameSales();
    }
  }, [selectedGameId, currentPage, fetchLiveGameSales]);

  const getSalesChannelBadge = useCallback((channel: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    switch (channel.toLowerCase()) {
      case 'online':
        return `${baseClasses} bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400`;
      case 'retail':
        return `${baseClasses} bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400`;
      case 'pos':
        return `${baseClasses} bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400`;
      case 'mobile':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
    }
  }, []);


  // Calculate real-time metrics (memoized to prevent flickering)
  const metrics = useMemo(() => {
    if (!report?.items) {
      return {
        totalSales: 0,
        totalBets: 0,
        uniqueRetailers: 0,
        recentSales: 0
      };
    }

    const totalSales = report.total || 0;
    const totalBets = report.items.reduce((sum: number, item: LiveGameSalesItem) => sum + item.bet_count, 0);
    const uniqueRetailers = new Set(report.items.map((item: LiveGameSalesItem) => item.retailer_number)).size;
    
    // Calculate recent sales (last 30 minutes)
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    const recentSales = report.items.filter((item: LiveGameSalesItem) => 
      new Date(item.sales_time) > thirtyMinutesAgo
    ).length;

    return {
      totalSales,
      totalBets,
      uniqueRetailers,
      recentSales
    };
  }, [report]);

  // Handle exports
  const handleExport = async (type: 'excel' | 'pdf') => {
    if (!report || !selectedGameId) return;

    const selectedGame = games.find(g => g.id === selectedGameId);
    if (!selectedGame) return;

    setIsExporting(true);
    try {
      const title = `Live Game Sales Report - ${selectedGame.name}`;
      const subtitle = `Generated on ${new Date().toLocaleString()}`;

      const columns = [
        { header: 'Ticket #', key: 'ticket_number', width: 15 },
        { header: 'Serial Number', key: 'serial_number', width: 20 },
        { header: 'Draw ID', key: 'draw_id', width: 15 },
        { header: 'Bets', key: 'bet_count', width: 10 },
        { header: 'Numbers', key: 'staked_numbers', width: 20 },
        { header: 'Retailer', key: 'retailer_number', width: 20 },
        { header: 'LMC', key: 'lmc_public_id', width: 20 },
        { header: 'Channel', key: 'sales_channel', width: 15 },
        { header: 'Sales Time', key: 'sales_time', width: 20 },
        { header: 'Payment Status', key: 'paid', width: 15 },
        { header: 'Status', key: 'expired', width: 15 }
      ];

      if (type === 'excel') {
        exportToExcel({
          filename: `live-game-sales-${selectedGame.name}-${Date.now()}`,
          columns,
          data: report.items as unknown as Record<string, unknown>[],
          title,
          subtitle
        });
      } else {
        exportToPDF({
          filename: `live-game-sales-${selectedGame.name}-${Date.now()}`,
          columns,
          data: report.items as unknown as Record<string, unknown>[],
          title,
          subtitle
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
  const totalPages = Math.ceil(metrics.totalSales / itemsPerPage);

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
              Live Game Sales Report
            </h1>
            {autoRefresh && (
              <div className="flex items-center text-green-600 dark:text-green-400">
                <div className="animate-pulse w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                <span className="text-sm font-medium">Live</span>
              </div>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Real-time monitoring of game sales activity and ticket transactions by configuration
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
              />
              <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                Auto-refresh ({Math.round(currentInterval / 1000)}s)
              </span>
            </label>
            {lastUpdateTime && (
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Last updated: {lastUpdateTime.toLocaleTimeString()}
              </div>
            )}
            {errorCount > 0 && (
              <div className="text-sm text-red-500 dark:text-red-400">
                Retrying... ({errorCount}/{3})
              </div>
            )}
          </div>
          <div className="flex space-x-2">
            <button
              onClick={triggerRefresh}
              disabled={loading || !selectedGameId || !isVisible}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
            <ExportButtons
              onExport={handleExport}
              isExporting={isExporting}
            />
          </div>
        </div>
      </div>

      {/* Game Selection Filter */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Game Selection</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Configuration Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Game Configuration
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
              <p className="text-xs text-orange-500 dark:text-orange-400 mt-1">No configurations available</p>
            )}
          </div>

          {/* Game Selection - Always show but disabled if no configuration */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Game (Closing Time)
            </label>
            <select
              value={selectedGameId || ''}
              onChange={(e) => {
                setSelectedGameId(Number(e.target.value));
                setCurrentPage(1);
              }}
              disabled={loadingGames || !selectedConfiguration}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white disabled:opacity-50"
            >
              <option value="">
                {!selectedConfiguration ? "Select configuration first..." : "Select a game..."}
              </option>
              {games.map((game) => (
                <option key={game.id} value={game.id}>
                  Closes: {new Date(game.end_time).toLocaleString()} ({game.status})
                </option>
              ))}
            </select>
            {loadingGames && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Loading games...</p>
            )}
            {games.length === 0 && !loadingGames && selectedConfiguration && (
              <p className="text-xs text-orange-500 dark:text-orange-400 mt-1">No eligible games available for this configuration</p>
            )}
          </div>
        </div>

        {/* Last Updated Info */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700 mt-6">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium">Last updated:</span>
            <span className="ml-2">{lastUpdateTime ? lastUpdateTime.toLocaleTimeString() : 'Never'}</span>
          </div>
          {selectedConfiguration && (
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <span className="font-medium">Configuration:</span>
              <span className="ml-2">{selectedConfiguration.name}</span>
            </div>
          )}
        </div>
      </div>

      {/* Real-time Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Sales Today</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {metrics.totalSales.toLocaleString()}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">tickets sold</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Bets</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            {metrics.totalBets.toLocaleString()}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">individual bets</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Retailers</div>
          <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
            {metrics.uniqueRetailers.toLocaleString()}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">selling tickets</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Recent Sales</div>
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 mt-1">
            {metrics.recentSales.toLocaleString()}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">last 30 minutes</div>
        </div>
      </div>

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

      {/* Live Sales Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Live Sales Activity</h2>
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
              <p className="text-gray-600 dark:text-gray-400">Loading live sales data...</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Ticket Info
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Draw ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Bet Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Retailer/LMC
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Channel
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Sales Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {report?.items.map((sale: LiveGameSalesItem) => (
                  <tr 
                    key={`${sale.ticket_id}-${sale.ticket_number}`} 
                    className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        Ticket #{sale.ticket_number}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Serial: {sale.serial_number}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {sale.draw_id}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {sale.bet_count} bet(s)
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Numbers: {sale.staked_numbers}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {sale.retailer_number}
                      </div>
                      {sale.lmc_public_id && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          LMC: {sale.lmc_public_id}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={getSalesChannelBadge(sale.sales_channel)}>
                        {sale.sales_channel}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {new Date(sale.sales_time).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(sale.sales_time).toLocaleTimeString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col space-y-1">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          sale.paid === 'Yes' 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                        }`}>
                          {sale.paid === 'Yes' ? 'Paid' : 'Unpaid'}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          sale.expired === 'No' 
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                        }`}>
                          {sale.expired === 'No' ? 'Active' : 'Expired'}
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No live sales</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  No live sales records found for the selected game.
                </p>
              </div>
            )}
            
            {!selectedGameId && !loading && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">Select an active game</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Choose an active game to monitor its live sales activity.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, metrics.totalSales)} of {metrics.totalSales} results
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
