'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { reportsAPI, GameActivityReport, handleAPIError } from '@/lib/api';
import { exportToExcel, exportToPDF } from '@/utils/exportUtils';
import { ExportButtons } from '@/components/common/ExportButtons';

export default function GameActivityReportPage() {
  const [gameActivity, setGameActivity] = useState<GameActivityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [dateRange, setDateRange] = useState({
    start_date: '',
    end_date: '',
  });

  const formatDateForAPI = (date: string) => {
    if (!date) return undefined;
    return new Date(date).toISOString().split('T')[0];
  };

  const fetchGameActivity = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      
      const params = {
        start_date: formatDateForAPI(dateRange.start_date),
        end_date: formatDateForAPI(dateRange.end_date),
      };

      const data = await reportsAPI.getGameActivity(params);
      setGameActivity(data);
    } catch (error) {
      console.error('Error fetching game activity:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [dateRange.start_date, dateRange.end_date]);

  useEffect(() => {
    fetchGameActivity();
  }, [fetchGameActivity]);

  const handleDateRangeChange = (field: string, value: string) => {
    setDateRange(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const formatCurrency = (amount: number) => `₵${amount.toFixed(2)}`;

  // Handle exports
  const handleExport = async (type: 'excel' | 'pdf') => {
    if (!gameActivity.length) return;

    setIsExporting(true);
    try {
      const title = 'Game Activity Report';
      const subtitle = `Generated on ${new Date().toLocaleString()}${dateRange.start_date ? `\nPeriod: ${dateRange.start_date} to ${dateRange.end_date}` : ''}`;

      const columns = [
        { header: 'Game Name', key: 'game_name', width: 20 },
        { header: 'Event Number', key: 'game_id', width: 15 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Tickets Sold', key: 'total_tickets_sold', width: 15 },
        { header: 'Total Stakes', key: 'total_stake_amount', width: 15 },
        { header: 'Total Draws', key: 'total_draws', width: 15 },
        { header: 'Winnings Paid', key: 'total_winnings_paid', width: 15 }
      ];

      const data = gameActivity.map(game => ({
        ...game,
        status: game.is_active ? 'Active' : 'Inactive',
        total_stake_amount: formatCurrency(game.total_stake_amount),
        total_winnings_paid: formatCurrency(game.total_winnings_paid)
      }));

      // Add totals row
      const totalsRow = {
        game_name: 'TOTALS',
        game_id: 'SUMMARY' as const,
        status: '',
        total_tickets_sold: totals.tickets,
        total_stake_amount: formatCurrency(totals.stakes),
        total_draws: totals.draws,
        total_winnings_paid: formatCurrency(totals.winnings)
      };
      
      (data as Record<string, unknown>[]).push(totalsRow);

      if (type === 'excel') {
        exportToExcel({
          filename: `game-activity-report-${Date.now()}`,
          columns,
          data: data as unknown as Record<string, unknown>[],
          title,
          subtitle
        });
      } else {
        exportToPDF({
          filename: `game-activity-report-${Date.now()}`,
          columns,
          data: data as unknown as Record<string, unknown>[],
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

  // Calculate totals
  const totals = gameActivity.reduce(
    (acc, game) => ({
      tickets: acc.tickets + game.total_tickets_sold,
      stakes: acc.stakes + game.total_stake_amount,
      draws: acc.draws + game.total_draws,
      winnings: acc.winnings + game.total_winnings_paid,
    }),
    { tickets: 0, stakes: 0, draws: 0, winnings: 0 }
  );

  if (loading && gameActivity.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading game activity...</p>
        </div>
      </div>
    );
  }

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
              Game Activity Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Sales performance and activity across all games
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <ExportButtons
            onExport={handleExport}
            isExporting={isExporting}
          />
        </div>
      </div>

      {/* Date Filter */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Date Range Filter</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={dateRange.start_date}
              onChange={(e) => handleDateRangeChange('start_date', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={dateRange.end_date}
              onChange={(e) => handleDateRangeChange('end_date', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={fetchGameActivity}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? 'Loading...' : 'Apply Filter'}
            </button>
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

      {/* Summary Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Total Tickets Sold
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {totals.tickets.toLocaleString()}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Total Stakes
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {formatCurrency(totals.stakes)}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Total Draws
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {totals.draws.toLocaleString()}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Total Winnings Paid
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {formatCurrency(totals.winnings)}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Games Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">
            Game Activity Details ({gameActivity.length} games)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Game
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Tickets Sold
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Total Stakes
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Total Draws
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Winnings Paid
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {gameActivity.map((game) => (
                <tr key={game.game_id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {game.game_name}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        ID: {game.game_id}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      game.is_active 
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                        : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
                    }`}>
                      {game.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {game.total_tickets_sold.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {formatCurrency(game.total_stake_amount)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {game.total_draws}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {formatCurrency(game.total_winnings_paid)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <Link
                      href={`/reports/live-game-sales/${game.game_id}`}
                      className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      View Live Sales
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
            {gameActivity.length > 0 && (
              <tfoot className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <td className="px-6 py-3 text-sm font-bold text-gray-900 dark:text-white" colSpan={2}>
                    TOTALS
                  </td>
                  <td className="px-6 py-3 text-sm font-bold text-gray-900 dark:text-white">
                    {totals.tickets.toLocaleString()}
                  </td>
                  <td className="px-6 py-3 text-sm font-bold text-gray-900 dark:text-white">
                    {formatCurrency(totals.stakes)}
                  </td>
                  <td className="px-6 py-3 text-sm font-bold text-gray-900 dark:text-white">
                    {totals.draws}
                  </td>
                  <td className="px-6 py-3 text-sm font-bold text-gray-900 dark:text-white">
                    {formatCurrency(totals.winnings)}
                  </td>
                  <td className="px-6 py-3"></td>
                </tr>
              </tfoot>
            )}
          </table>

          {gameActivity.length === 0 && !loading && (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No game activity found</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Try adjusting your date range or check if games have been created.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
