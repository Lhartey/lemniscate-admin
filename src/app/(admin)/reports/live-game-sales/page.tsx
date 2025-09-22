'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { reportsAPI, LiveGameSalesReport, LiveGameSalesItem, handleAPIError, Game, gameAPI } from '@/lib/api';

export default function LiveGameSalesPage() {
  const [report, setReport] = useState<LiveGameSalesReport | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingGames, setLoadingGames] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);

  const fetchActiveGames = useCallback(async () => {
    try {
      setLoadingGames(true);
      const activeGames = await gameAPI.getActiveGames();
      setGames(activeGames);
      if (activeGames.length > 0 && !selectedGameId) {
        setSelectedGameId(activeGames[0].id);
      }
    } catch (error) {
      console.error('Error fetching active games:', error);
    } finally {
      setLoadingGames(false);
    }
  }, [selectedGameId]);


  const fetchLiveGameSales = useCallback(async () => {
    if (!selectedGameId) return;
    
    try {
      setLoading(true);
      setErrorMessage('');
      
      const params = {
        skip: 0,
        limit: 100,
      };

      const data = await reportsAPI.getLiveGameSales(selectedGameId, params);
      setReport(data);
    } catch (error) {
      console.error('Error fetching live game sales:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [selectedGameId]);

  useEffect(() => {
    fetchActiveGames();
  }, [fetchActiveGames]);

  useEffect(() => {
    if (selectedGameId) {
      fetchLiveGameSales();
    }
  }, [selectedGameId, fetchLiveGameSales]);

  const getSalesChannelBadge = (channel: string) => {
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
  };

  // Calculate summary stats
  const totalSales = report?.total || 0;
  const totalBets = report?.items.reduce((sum: number, item: LiveGameSalesItem) => sum + item.bet_count, 0) || 0;
  const uniqueRetailers = new Set(report?.items.map((item: LiveGameSalesItem) => item.retailer_number)).size || 0;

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
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Monitor real-time game sales activity and performance
          </p>
        </div>
      </div>

      {/* Game Selection Filter */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Select Active Game</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Active Game
            </label>
            <select
              value={selectedGameId || ''}
              onChange={(e) => setSelectedGameId(Number(e.target.value))}
              disabled={loadingGames}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">Select a game...</option>
              {games.map((game) => (
                <option key={game.id} value={game.id}>
                  {game.name} (ID: {game.id})
                </option>
              ))}
            </select>
            {loadingGames && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Loading active games...</p>
            )}
            {games.length === 0 && !loadingGames && (
              <p className="text-xs text-red-500 dark:text-red-400 mt-1">No active games available</p>
            )}
          </div>
          <div className="flex items-end">
            <button
              onClick={fetchLiveGameSales}
              disabled={loading || !selectedGameId}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? 'Loading...' : 'Load Sales Data'}
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Selected Game</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
            {selectedGameId ? `Game ${selectedGameId}` : 'None'}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Sales</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {totalSales.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Bets</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            {totalBets.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Retailers</div>
          <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
            {uniqueRetailers.toLocaleString()}
          </div>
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

      {/* Live Game Sales Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Live Game Sales Details</h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading live game sales...</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Ticket Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Game & Draw
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Bet Info
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Retailer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    LMC
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Sales Channel
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Sales Time
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {report?.items.map((sale: LiveGameSalesItem) => (
                  <tr key={`${sale.ticket_id}-${sale.ticket_number}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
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
                        Game ID: {sale.game_id}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Draw ID: {sale.draw_id}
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
                      <div className="text-sm text-gray-900 dark:text-white">
                        Paid: {sale.paid}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Expired: {sale.expired}
                      </div>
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
                  No live game sales records found for Game {selectedGameId}.
                </p>
              </div>
            )}
            
            {!selectedGameId && !loading && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">Select a game</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Choose an active game to view its live sales data.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
