"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { drawAPI, gameAPI, handleAPIError, Draw, Game } from "../../../../lib/api";
import { PlusIcon, EyeIcon, PencilIcon } from "../../../../icons";
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';

const DrawsList: React.FC = () => {
  const router = useRouter();
  const [draws, setDraws] = useState<Draw[]>([]);
  const [availableGames, setAvailableGames] = useState<Game[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingGames, setLoadingGames] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Sorting hook
  const { sortedData: sortedDraws, sortConfig, requestSort } = useSortableData(draws, 'draw_time', 'desc');

  // Fetch available games on component mount
  useEffect(() => {
    const fetchGames = async () => {
      try {
        setLoadingGames(true);
        const games = await gameAPI.listGames();
        setAvailableGames(games);
      } catch (err) {
        setError(handleAPIError(err));
      } finally {
        setLoadingGames(false);
      }
    };

    fetchGames();
  }, []);

  // Fetch draws when a game is selected
  useEffect(() => {
    const fetchDrawsForGame = async () => {
      if (!selectedGameId) {
        setDraws([]);
        return;
      }
      
      try {
        setLoading(true);
        setError('');
        const drawsData = await drawAPI.listDrawsForGame(selectedGameId);
        setDraws(drawsData);
      } catch (err) {
        setError(handleAPIError(err));
        setDraws([]);
      } finally {
        setLoading(false);
      }
    };

    fetchDrawsForGame();
  }, [selectedGameId]);

  const handleGameChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gameId = e.target.value ? parseInt(e.target.value) : null;
    setSelectedGameId(gameId);
    setSearchTerm('');
  };

  const filteredDraws = sortedDraws.filter(draw =>
    draw.draw_identifier.toLowerCase().includes(searchTerm.toLowerCase()) ||
    draw.winning_numbers?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (draw: Draw) => {
    if (draw.is_completed) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5"></div>
          Completed
        </span>
      );
    } else if (draw.winning_numbers_entry1 && !draw.winning_numbers_entry2) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100">
          <div className="w-1.5 h-1.5 rounded-full bg-yellow-500 mr-1.5"></div>
          Awaiting 2nd Entry
        </span>
      );
    } else if (draw.winning_numbers_entry1) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-800 dark:text-orange-100">
          <div className="w-1.5 h-1.5 rounded-full bg-orange-500 mr-1.5"></div>
          First Entry Done
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100">
          <div className="w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5"></div>
          Pending
        </span>
      );
    }
  };

  const getTimeStatus = (drawTime: string) => {
    const now = new Date();
    const draw = new Date(drawTime);
    
    if (draw > now) {
      return { status: 'upcoming', label: 'Upcoming', color: 'text-blue-600 dark:text-blue-400' };
    } else {
      return { status: 'past', label: 'Due', color: 'text-red-600 dark:text-red-400' };
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Draws List
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            View and manage lottery draws for your games.
          </p>
        </div>
        <div className="flex items-center gap-3 mt-4 sm:mt-0">
          <Link
            href="/draws/winning-numbers"
            className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium"
          >
            <PencilIcon className="h-4 w-4" />
            Enter Winning Numbers
          </Link>
          <Link
            href="/draws/create"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium"
          >
            <PlusIcon className="h-4 w-4" />
            Create Draw
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Game Selection */}
          <div>
            <label htmlFor="game_filter" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Filter by Game
            </label>
            {loadingGames ? (
              <div className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700">
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                  <span className="text-gray-500 dark:text-gray-400">Loading games...</span>
                </div>
              </div>
            ) : (
              <select
                id="game_filter"
                value={selectedGameId || ''}
                onChange={handleGameChange}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="">All Games</option>
                {availableGames.map((game) => (
                  <option key={game.id} value={game.id}>
                    {game.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Search */}
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Search Draws
            </label>
            <input
              type="text"
              id="search"
              placeholder="Search by identifier or winning numbers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
          <p className="text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Content */}
      {!selectedGameId ? (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="px-6 py-12 text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">Select a Game</h3>
            <p className="mt-2 text-gray-500 dark:text-gray-400">
              Choose a game from the dropdown above to view its draws.
            </p>
          </div>
        </div>
      ) : loading ? (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="px-6 py-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading draws...</p>
          </div>
        </div>
      ) : draws.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="px-6 py-12 text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">No Draws Found</h3>
            <p className="mt-2 text-gray-500 dark:text-gray-400">
              This game doesn&apos;t have any draws yet. Create the first draw to get started.
            </p>
            <div className="mt-6">
              <Link
                href={`/draws/create?gameId=${selectedGameId}`}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Create First Draw
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="mb-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow border border-gray-200 dark:border-gray-700">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{draws.length}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Total Draws</div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow border border-gray-200 dark:border-gray-700">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {draws.filter(d => d.is_completed).length}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Completed</div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow border border-gray-200 dark:border-gray-700">
              <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                {draws.filter(d => d.winning_numbers_entry1 && !d.is_completed).length}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Partial Entry</div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow border border-gray-200 dark:border-gray-700">
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {draws.filter(d => !d.winning_numbers_entry1).length}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Pending</div>
            </div>
          </div>

          {/* Draws Table */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Draws for {availableGames.find(g => g.id === selectedGameId)?.name}
              </h3>
            </div>
            
            <SortableTable>
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <SortableTableHeader
                    sortKey="draw_identifier"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Draw Details
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="draw_time"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Draw Time
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="winning_numbers"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Winning Numbers
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="is_completed"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Status
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortable={false}
                  >
                    Admin Entries
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortable={false}
                    align="center"
                  >
                    Actions
                  </SortableTableHeader>
                </tr>
              </thead>
              <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredDraws.map((draw) => {
                    const timeStatus = getTimeStatus(draw.draw_time);
                    return (
                      <tr key={draw.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4">
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {draw.draw_identifier}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              ID: {draw.id}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <div className="text-sm text-gray-900 dark:text-white">
                              {new Date(draw.draw_time).toLocaleDateString()}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {new Date(draw.draw_time).toLocaleTimeString()}
                            </div>
                            <div className={`text-xs font-medium mt-1 ${timeStatus.color}`}>
                              {timeStatus.label}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {draw.winning_numbers || (
                              <span className="text-gray-400 italic">Not drawn yet</span>
                            )}
                          </div>
                          {draw.winning_numbers_confirmed_at && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              Confirmed: {new Date(draw.winning_numbers_confirmed_at).toLocaleDateString()}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {getStatusBadge(draw)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm space-y-1">
                            <div className="flex items-center">
                              <span className="text-gray-500 dark:text-gray-400 text-xs mr-2">Entry 1:</span>
                              {draw.admin_entry1_id ? (
                                <span className="text-green-600 dark:text-green-400 text-xs">✓ Admin {draw.admin_entry1_id}</span>
                              ) : (
                                <span className="text-gray-400 text-xs">Pending</span>
                              )}
                            </div>
                            <div className="flex items-center">
                              <span className="text-gray-500 dark:text-gray-400 text-xs mr-2">Entry 2:</span>
                              {draw.admin_entry2_id ? (
                                <span className="text-green-600 dark:text-green-400 text-xs">✓ Admin {draw.admin_entry2_id}</span>
                              ) : (
                                <span className="text-gray-400 text-xs">Pending</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            {/* View Details Button */}
                            <div className="group relative">
                              <button
                                onClick={() => router.push(`/draws/details/${draw.id}`)}
                                className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                              >
                                <EyeIcon className="h-5 w-5" />
                              </button>
                              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                View Details
                                <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                              </div>
                            </div>

                            {/* Enter Winning Numbers Button - Only for incomplete draws */}
                            {!draw.is_completed && (
                              <div className="group relative">
                                <button
                                  onClick={() => router.push(`/draws/winning-numbers?drawId=${draw.id}`)}
                                  className="p-2 text-green-600 hover:text-green-800 hover:bg-green-50 dark:text-green-400 dark:hover:text-green-300 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                                >
                                  <PencilIcon className="h-5 w-5" />
                                </button>
                                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                  Enter Numbers
                                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </TableBody>
              </SortableTable>

            {/* Table Footer */}
            <div className="px-6 py-3 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 text-sm text-gray-600 dark:text-gray-400">
              Showing {filteredDraws.length} of {draws.length} draws
              {searchTerm && ` (filtered)`}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DrawsList;
