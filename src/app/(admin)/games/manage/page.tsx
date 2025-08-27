"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { gameAPI, Game, handleAPIError, ListGamesParams } from '../../../../lib/api';
import { PencilIcon, CopyIcon, PlusIcon, EyeIcon } from '../../../../icons';

const ManageGames: React.FC = () => {
  const router = useRouter();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActive, setFilterActive] = useState<boolean | null>(null);
  const [filterTemplate, setFilterTemplate] = useState<boolean | null>(null);
  const [cloningId, setCloningId] = useState<number | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const fetchGames = React.useCallback(async () => {
    try {
      setLoading(true);
      const params: ListGamesParams = {};
      
      if (filterActive !== null) {
        params.is_active = filterActive;
      }
      if (filterTemplate !== null) {
        params.is_template = filterTemplate;
      }
      
      const gamesData = await gameAPI.listGames(params);
      setGames(gamesData);
      setError('');
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  }, [filterActive, filterTemplate]);

  useEffect(() => {
    fetchGames();
  }, [fetchGames]);

  const handleCloneGame = async (gameId: number, gameName: string) => {
    try {
      setCloningId(gameId);
      const clonedGame = await gameAPI.cloneGame(gameId);
      setGames(prev => [clonedGame, ...prev]);
      
      // Show success message temporarily
      setError('');
      const successMsg = `Game "${gameName}" cloned successfully as "${clonedGame.name}"`;
      // You could use a proper toast notification here
      alert(successMsg);
    } catch (err) {
      setError(`Failed to clone game: ${handleAPIError(err)}`);
    } finally {
      setCloningId(null);
    }
  };

  const handleToggleActive = async (game: Game) => {
    try {
      setTogglingId(game.id);
      const updatedGame = await gameAPI.updateGame(game.id, {
        is_active: !game.is_active
      });
      
      setGames(prev => 
        prev.map(g => g.id === game.id ? updatedGame : g)
      );
    } catch (err) {
      setError(`Failed to update game: ${handleAPIError(err)}`);
    } finally {
      setTogglingId(null);
    }
  };

  const filteredGames = games.filter(game =>
    game.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    game.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  const getBadgeColor = (isActive: boolean) => {
    return isActive
      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
      : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
  };

  if (loading && games.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Manage Games</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            View, edit, and manage all lottery games
          </p>
        </div>
        <Link
          href="/games/create"
          className="mt-4 sm:mt-0 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium"
        >
          <PlusIcon className="h-4 w-4" />
          Create Game
        </Link>
      </div>

      {/* Summary Stats */}
      {games.length > 0 && (
        <div className="mb-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100 dark:bg-blue-900/20">
                <PlusIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{games.length}</div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Games</div>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100 dark:bg-green-900/20">
                <EyeIcon className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">{games.filter(g => g.is_active).length}</div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Games</div>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-purple-100 dark:bg-purple-900/20">
                <CopyIcon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{games.filter(g => g.is_template).length}</div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Templates</div>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-orange-100 dark:bg-orange-900/20">
                <PencilIcon className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{games.filter(g => !g.is_active).length}</div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Inactive Games</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Display */}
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

      {/* Filters and Search */}
      <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
        <div className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="search" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Search Games
              </label>
              <input
                type="text"
                id="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                placeholder="Search by name or description..."
              />
            </div>

            <div>
              <label htmlFor="filterActive" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status Filter
              </label>
              <select
                id="filterActive"
                value={filterActive === null ? 'all' : filterActive.toString()}
                onChange={(e) => {
                  const value = e.target.value;
                  setFilterActive(value === 'all' ? null : value === 'true');
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
              >
                <option value="all">All Games</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
            </div>

            <div>
              <label htmlFor="filterTemplate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Type Filter
              </label>
              <select
                id="filterTemplate"
                value={filterTemplate === null ? 'all' : filterTemplate.toString()}
                onChange={(e) => {
                  const value = e.target.value;
                  setFilterTemplate(value === 'all' ? null : value === 'true');
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
              >
                <option value="all">All Types</option>
                <option value="false">Games Only</option>
                <option value="true">Templates Only</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={fetchGames}
                disabled={loading}
                className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                    Loading...
                  </span>
                ) : (
                  'Refresh'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Games Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 overflow-hidden">
        {filteredGames.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
              <PlusIcon className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              {searchTerm ? 'No games found' : 'No games yet'}
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              {searchTerm 
                ? 'No games match your current search and filter criteria.' 
                : 'Get started by creating your first lottery game.'
              }
            </p>
            {!searchTerm && (
              <Link
                href="/games/create"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                <PlusIcon className="h-4 w-4" />
                Create Your First Game
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Game Details
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Configuration
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Dates
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredGames.map((game) => (
                  <tr key={game.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-6 py-4">
                      <div className="max-w-xs">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="text-sm font-semibold text-gray-900 dark:text-white">
                            {game.name}
                          </div>
                          <div className="flex gap-1">
                            {game.is_template && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                                Template
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 overflow-hidden">
                          <div className="line-clamp-2" style={{
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}>
                            {game.description}
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-500 mt-2 space-x-4">
                          <span>ID: {game.id}</span>
                          <span>Price: ₵{game.ticket_price}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Numbers:</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {game.numbers_to_draw} from {game.number_range}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Payouts:</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {Object.keys(game.payout_structure).length} types
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getBadgeColor(game.is_active)}`}>
                        <div className={`w-2 h-2 rounded-full mr-2 ${game.is_active ? 'bg-green-500' : 'bg-red-500'}`}></div>
                        {game.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Created:</span>
                          <span className="text-gray-900 dark:text-white">{formatDate(game.created_at)}</span>
                        </div>
                        {game.start_time && (
                          <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">Started:</span>
                            <span className="text-gray-900 dark:text-white">{formatDate(game.start_time)}</span>
                          </div>
                        )}
                        {game.end_time && (
                          <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">Ends:</span>
                            <span className="text-gray-900 dark:text-white">{formatDate(game.end_time)}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {/* Edit Button */}
                        <div className="group relative">
                          <button
                            onClick={() => router.push(`/games/edit/${game.id}`)}
                            className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                          >
                            <PencilIcon className="h-5 w-5" />
                          </button>
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                            Edit Game
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </div>

                        {/* Clone Button */}
                        <div className="group relative">
                          <button
                            onClick={() => handleCloneGame(game.id, game.name)}
                            disabled={cloningId === game.id}
                            className={`p-2 rounded-lg transition-colors ${
                              cloningId === game.id
                                ? 'text-gray-400 cursor-not-allowed'
                                : 'text-green-600 hover:text-green-800 hover:bg-green-50 dark:text-green-400 dark:hover:text-green-300 dark:hover:bg-green-900/20'
                            }`}
                          >
                            {cloningId === game.id ? (
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400"></div>
                            ) : (
                              <CopyIcon className="h-5 w-5" />
                            )}
                          </button>
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                            {cloningId === game.id ? 'Cloning...' : 'Clone Game'}
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </div>

                        {/* Toggle Active Button */}
                        <div className="group relative">
                          <button
                            onClick={() => handleToggleActive(game)}
                            disabled={togglingId === game.id}
                            className={`p-2 rounded-lg transition-colors ${
                              togglingId === game.id
                                ? 'text-gray-400 cursor-not-allowed'
                                : game.is_active
                                ? 'text-orange-600 hover:text-orange-800 hover:bg-orange-50 dark:text-orange-400 dark:hover:text-orange-300 dark:hover:bg-orange-900/20'
                                : 'text-green-600 hover:text-green-800 hover:bg-green-50 dark:text-green-400 dark:hover:text-green-300 dark:hover:bg-green-900/20'
                            }`}
                          >
                            {togglingId === game.id ? (
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400"></div>
                            ) : (
                              <EyeIcon className="h-5 w-5" />
                            )}
                          </button>
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                            {togglingId === game.id 
                              ? 'Updating...' 
                              : game.is_active ? 'Deactivate' : 'Activate'
                            }
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </div>

                        {/* Create Draw Button - Only for active games */}
                        {game.is_active && (
                          <div className="group relative">
                            <button
                              onClick={() => router.push(`/draws/create?gameId=${game.id}`)}
                              className="p-2 text-purple-600 hover:text-purple-800 hover:bg-purple-50 dark:text-purple-400 dark:hover:text-purple-300 dark:hover:bg-purple-900/20 rounded-lg transition-colors"
                            >
                              <PlusIcon className="h-5 w-5" />
                            </button>
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                              Create Draw
                              <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default ManageGames;
