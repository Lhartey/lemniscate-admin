"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { gameAPI, Game, handleAPIError, ListGamesParams } from '../../../../lib/api';
import { CalenderIcon, TimeIcon } from '../../../../icons';
import { toast } from 'react-hot-toast';

const ViewGamesClosingTime: React.FC = () => {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [skip, setSkip] = useState(0);
  const [limit] = useState(20);
  const [hasMore, setHasMore] = useState(true);

  const fetchGames = React.useCallback(async (loadMore = false) => {
    try {
      if (!loadMore) {
        setLoading(true);
      }
      
      const params: ListGamesParams = {
        skip: loadMore ? skip : 0,
        limit: limit,
        // Fetch all games (both active and inactive, both templates and instances)
      };
      
      const gamesData = await gameAPI.listGames(params);
      
      if (loadMore) {
        setGames(prev => [...prev, ...gamesData]);
      } else {
        setGames(gamesData);
      }
      
      setHasMore(gamesData.length === limit);
      setError('');
    } catch (err) {
      setError(handleAPIError(err));
      toast.error('Failed to fetch games');
    } finally {
      setLoading(false);
    }
  }, [skip, limit]);

  const loadMoreGames = () => {
    const newSkip = skip + limit;
    setSkip(newSkip);
    fetchGames(true);
  };

  useEffect(() => {
    setSkip(0);
    fetchGames();
  }, [limit, fetchGames]);

  const filteredGames = games.filter(game => {
    if (!game.end_time) return false; // Skip games without end_time
    return true; // Show all games
  });

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getTimeStatus = (endTime: string) => {
    const now = new Date();
    const end = new Date(endTime);
    const diffMs = end.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    if (diffMs <= 0) {
      return { status: 'ended', label: 'Ended', color: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300' };
    } else if (diffHours <= 24) {
      return { status: 'closing-soon', label: 'Closing Soon', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300' };
    } else {
      return { status: 'active', label: 'Active', color: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300' };
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
Closing Time for All Games
            </h1>
            {/* <p className="text-gray-600 dark:text-gray-400">
              View and monitor closing times for all active games
            </p> */}
          </div>
          <Link
            href="/games/schedule"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
          >
            <CalenderIcon className="h-5 w-5" />
            Set closing time
          </Link>
        </div>

        {/* Filter buttons and page size selector */}
        {/* <div className="flex justify-between items-center mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              All Games ({games.length})
            </button>
            <button
              onClick={() => setFilter('active')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'active'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              Active ({games.filter(g => g.end_time && new Date(g.end_time) > new Date()).length})
            </button>
            <button
              onClick={() => setFilter('ended')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'ended'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              Ended ({games.filter(g => g.end_time && new Date(g.end_time) <= new Date()).length})
            </button>
          </div>
          
          <div className="flex items-center gap-2">
            <label htmlFor="pageSize" className="text-sm text-gray-600 dark:text-gray-400">
              Show:
            </label>
            <select
              id="pageSize"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span className="text-sm text-gray-600 dark:text-gray-400">per page</span>
          </div>
        </div> */}
      </div>

      {error && (
        <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex justify-between items-start">
            <div className="flex">
              <div className="flex-shrink-0">
                <div className="w-5 h-5 text-red-400">
                  <svg fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800 dark:text-red-300">Error</h3>
                <div className="mt-1 text-sm text-red-700 dark:text-red-400">{error}</div>
              </div>
            </div>
            <button
              onClick={() => setError('')}
              className="ml-4 text-red-400 hover:text-red-600 focus:outline-none"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        {filteredGames.length === 0 ? (
          <div className="text-center py-12">
            <TimeIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No games found
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              No games have been scheduled yet.
            </p>
            <Link
              href="/games/schedule"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              <CalenderIcon className="h-5 w-5" />
              Schedule Your First Game
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
Serial No.
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Game
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Ticket Price
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Closing Time
                  </th>
                  {/* <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Time Remaining
                  </th> */}
                  {/* <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th> */}
                  {/* <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th> */}
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredGames.map((game) => {
                  if (!game.end_time) return null; // Skip games without end_time
                  const timeStatus = getTimeStatus(game.end_time);
                  return (
                    <tr key={game.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">

                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {game.id}
                          </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {game.name}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">
                            {game.description}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          GHS{game.ticket_price}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {game.numbers_to_draw} from {game.number_range}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <TimeIcon className="h-4 w-4 text-gray-400" />
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {formatDateTime(game.end_time)}
                            </div>
                          </div>
                        </div>
                      </td>
                      {/* <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {getTimeRemaining(game.end_time)}
                        </div>
                      </td> */}
                      {/* <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${timeStatus.color}`}>
                          {timeStatus.label}
                        </span>
                      </td> */}
                      {/* <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/games/edit/${game.id}`}
                            className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                            title="Edit Game"
                          >
                            <PencilIcon className="h-4 w-4" />
                          </Link>
                          <Link
                            href={`/games/manage`}
                            className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-300"
                            title="View Details"
                          >
                            <EyeIcon className="h-4 w-4" />
                          </Link>
                        </div>
                      </td> */}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Load More Button */}
      {hasMore && filteredGames.length > 0 && (
        <div className="mt-6 text-center">
          <button
            onClick={loadMoreGames}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors"
          >
            Load More Games
          </button>
        </div>
      )}

      {/* <div className="mt-8 text-center">
        <div className="inline-flex gap-4 text-sm">
          <Link
            href="/games/create"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Create New Template
          </Link>
          <span className="text-gray-300 dark:text-gray-600">•</span>
          <Link
            href="/games/schedule"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Schedule Game
          </Link>
          <span className="text-gray-300 dark:text-gray-600">•</span>
          <Link
            href="/games/manage"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Manage Games
          </Link>
        </div>
      </div> */}
    </div>
  );
};

export default ViewGamesClosingTime;
