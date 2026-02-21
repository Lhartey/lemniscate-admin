'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { reportsAPI, handleAPIError, Game, gameAPI, GameStatistics as ApiGameStatistics } from '@/lib/api';

export default function GameStatisticsPage() {
  const params = useParams();
  const gameId = Number(params.game_id);
  
  const [statistics, setStatistics] = useState<ApiGameStatistics | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const fetchGameDetails = useCallback(async () => {
    try {
      const gameData = await gameAPI.getGame(gameId);
      setGame(gameData);
    } catch (error) {
      console.error('Error fetching game details:', error);
    }
  }, [gameId]);

  const fetchGameStatistics = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      
      const data = await reportsAPI.getGameStatistics(gameId);
      setStatistics(data);
    } catch (error) {
      console.error('Error fetching game statistics:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [gameId]);

  useEffect(() => {
    if (gameId) {
      fetchGameDetails();
      fetchGameStatistics();
    }
  }, [gameId, fetchGameDetails, fetchGameStatistics]);

  // Normalize API response: backend may send total_sale/total_win instead of total_stake_amount/total_winning_amount
  const stakeAmount = useMemo(() => {
    if (!statistics) return 0;
    return statistics.total_stake_amount ?? statistics.total_sale ?? 0;
  }, [statistics]);

  const winningAmount = useMemo(() => {
    if (!statistics) return 0;
    return statistics.total_winning_amount ?? statistics.total_win ?? 0;
  }, [statistics]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatPercentage = (percentage: number) => {
    return `${percentage.toFixed(2)}%`;
  };

  const getGameStatusBadge = (game: Game) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    switch (game.status) {
      case 'active':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'completed':
        return `${baseClasses} bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400`;
      case 'scheduled':
        return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400`;
      case 'cancelled':
        return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading game statistics...</p>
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
              Game Statistics
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Detailed performance metrics and analytics for game ID {gameId}
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            onClick={fetchGameStatistics}
            disabled={loading}
            className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Game Information Card */}
      {game && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Game Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Game Name
              </label>
              <p className="text-sm text-gray-900 dark:text-white font-medium">{game.name}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Draw ID
              </label>
              <p className="text-sm text-gray-900 dark:text-white font-mono">{game.draw_id}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Status
              </label>
              <span className={getGameStatusBadge(game)}>
                {game.status.charAt(0).toUpperCase() + game.status.slice(1)}
              </span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                End Time
              </label>
              <p className="text-sm text-gray-900 dark:text-white">
                {new Date(game.end_time).toLocaleString()}
              </p>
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

      {/* Statistics Cards */}
      {statistics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Tickets Sold</div>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
              {statistics.total_tickets_sold.toLocaleString()}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">tickets</div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Stake Amount</div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
              {formatCurrency(stakeAmount)}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">revenue generated</div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Winning Amount</div>
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
              {formatCurrency(winningAmount)}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">paid to winners</div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Win Ratio</div>
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 mt-1">
              {formatPercentage(statistics.payout_percentage)}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">of total stakes</div>
          </div>
        </div>
      )}

      {/* Additional Insights */}
      {statistics && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Financial Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                {formatCurrency(stakeAmount)}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">Total Revenue</div>
            </div>
            
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
                {formatCurrency(winningAmount)}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">Total Wins</div>
            </div>
            
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {formatCurrency(stakeAmount - winningAmount)}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">Net Revenue</div>
            </div>
          </div>
          
          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Average Ticket Value:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {statistics.total_tickets_sold > 0 
                    ? formatCurrency(stakeAmount / statistics.total_tickets_sold)
                    : formatCurrency(0)
                  }
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Profit Margin:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {stakeAmount > 0 
                    ? formatPercentage(((stakeAmount - winningAmount) / stakeAmount) * 100)
                    : '0.00%'
                  }
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* No Data State */}
      {!statistics && !loading && !errorMessage && (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2-2V7a2 2 0 012-2h2a2 2 0 002 2v2a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 00-2 2h-2a2 2 0 00-2 2v6a2 2 0 01-2 2H9z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No statistics available</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Statistics for this game are not yet available or the game has no activity.
          </p>
        </div>
      )}
    </div>
  );
}

