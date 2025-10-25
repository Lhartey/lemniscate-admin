"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { gameAPI, gameConfigurationAPI, Game, GameConfiguration, handleAPIError, ListGamesParams } from '../../../../lib/api';
import { PencilIcon, PlusIcon, EyeIcon, TrashBinIcon } from '../../../../icons';
import { Modal } from '../../../../components/ui/modal';
import { useModal } from '../../../../hooks/useModal';
import StartGameModal from '../../../../components/games/StartGameModal';
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';
import { useAuth } from '@/context/AuthContext';
import Pagination from '@/components/user-management/Pagination';

const ManageGames: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [games, setGames] = useState<Game[]>([]);
  const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActive, setFilterActive] = useState<boolean | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [startGameModalOpen, setStartGameModalOpen] = useState(false);
  const [launchGameModalOpen, setLaunchGameModalOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | undefined>(undefined);
  const [selectedConfigurationId, setSelectedConfigurationId] = useState<number | null>(null);
  const [launchingGame, setLaunchingGame] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [gameToDelete, setGameToDelete] = useState<Game | null>(null);
  const deleteModal = useModal();

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalGames, setTotalGames] = useState(0);

  // Check if user is super admin
  const isSuperAdmin = user?.role === 'super_admin';

  // Sorting hook
  const { sortedData: sortedGames, sortConfig, requestSort } = useSortableData(games, 'end_time', 'desc');

  const fetchGames = React.useCallback(async () => {
    try {
      setLoading(true);
      const params: ListGamesParams = {
        skip: (currentPage - 1) * pageSize,
        limit: pageSize,
      };

      if (filterActive !== null) {
        params.is_active = filterActive;
      }

      // Add status filter if not "all"
      if (filterStatus !== 'all') {
        params.status = filterStatus as "scheduled" | "active" | "ended" | "drawing" | "completed" | "cancelled";
      }

      // Fetch both games and configurations in parallel
      const [gamesData, configurationsData] = await Promise.all([
        gameAPI.listGames(params),
        gameConfigurationAPI.listConfigurations()
      ]);
      console.log('Fetched configurations in manage games:', configurationsData);
      console.log('Available configs (no active game):', configurationsData.filter(c => !c.has_active_game).map(c => c.name));
      console.log('Blocked configs (has active game):', configurationsData.filter(c => c.has_active_game).map(c => c.name));
      setGames(gamesData);
      setConfigurations(configurationsData);

      // Update total count - since we don't have total from API, we estimate based on response
      if (gamesData.length < pageSize && currentPage === 1) {
        setTotalGames(gamesData.length);
      } else if (gamesData.length < pageSize) {
        setTotalGames((currentPage - 1) * pageSize + gamesData.length);
      } else {
        // We have a full page, so there might be more - set a higher estimate
        setTotalGames(currentPage * pageSize + 1);
      }

      setError('');
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  }, [filterActive, filterStatus, currentPage, pageSize]);


  useEffect(() => {
    fetchGames();
  }, [fetchGames]);

  // Reset to page 1 when filters or page size change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterActive, filterStatus, searchTerm, pageSize]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const totalPages = Math.ceil(totalGames / pageSize);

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

  const _handleStartGame = (templateId?: number) => {
    setSelectedTemplateId(templateId);
    setStartGameModalOpen(true);
  };

  const handleLaunchGameFromConfig = () => {
    setLaunchGameModalOpen(true);
  };

  const handleLaunchSubmit = async (endTime: string, drawId: string) => {
    if (!selectedConfigurationId) return;

    try {
      setLaunchingGame(true);
      await gameConfigurationAPI.launchGameFromConfiguration(selectedConfigurationId, {
        end_time: endTime,
        draw_id: drawId
      });

      // Refresh games list and close modal
      await fetchGames();
      setLaunchGameModalOpen(false);
      setSelectedConfigurationId(null);
      setError('');
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLaunchingGame(false);
    }
  };

  const handleGameStarted = () => {
    // Refresh the games list after a new game is started
    fetchGames();
  };

  const handleDeleteGame = (game: Game) => {
    setGameToDelete(game);
    deleteModal.openModal();
  };

  const confirmDeleteGame = async () => {
    if (!gameToDelete) return;
    
    try {
      setDeletingId(gameToDelete.id);
      await gameAPI.deleteGame(gameToDelete.id);
      
      // Remove the game from the local state
      setGames(prev => prev.filter(g => g.id !== gameToDelete.id));
      
      // Close modal and reset state
      deleteModal.closeModal();
      setGameToDelete(null);
      setError('');
    } catch (err) {
      const errorMessage = handleAPIError(err);
      setError(`Failed to delete game: ${errorMessage}`);
      // Close modal but keep error visible
      deleteModal.closeModal();
      setGameToDelete(null);
    } finally {
      setDeletingId(null);
    }
  };

  const cancelDeleteGame = () => {
    deleteModal.closeModal();
    setGameToDelete(null);
  };

  // Client-side filtering for search only (status filtering is done server-side)
  const filteredGames = sortedGames.filter(game => {
    const matchesSearch = game.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (game.template?.description || '').toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'drawing':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'ended':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300';
      case 'completed':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const getStatusDotColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-500';
      case 'active':
        return 'bg-green-500';
      case 'drawing':
        return 'bg-yellow-500';
      case 'ended':
        return 'bg-orange-500';
      case 'completed':
        return 'bg-purple-500';
      case 'cancelled':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  if (loading && games.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Manage Games</h1>
        <button
          onClick={() => handleLaunchGameFromConfig()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Start Game
        </button>
      </div>

      {/* Summary Stats */}
      {games.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Total Games</p>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{games.length}</div>
              </div>
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Active</p>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{games.filter(g => g.is_active).length}</div>
              </div>
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Scheduled</p>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{games.filter(g => g.status === 'scheduled').length}</div>
              </div>
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Completed</p>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{games.filter(g => g.status === 'completed').length}</div>
              </div>
              <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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
                placeholder="Search current page..."
              />
              {searchTerm && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Searching within {filteredGames.length} game(s) on this page
                </p>
              )}
            </div>

            <div>
              <label htmlFor="filterActive" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Active Status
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
              <label htmlFor="filterStatus" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Game Status
              </label>
              <select
                id="filterStatus"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
              >
                <option value="all">All Status</option>
                <option value="scheduled">Scheduled</option>
                <option value="active">Active</option>
                <option value="drawing">Drawing</option>
                <option value="ended">Ended</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label htmlFor="pageSize" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Items Per Page
              </label>
              <select
                id="pageSize"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
                <option value="100">100</option>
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
          <SortableTable>
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <SortableTableHeader
                  sortKey="name"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Game Details
                </SortableTableHeader>
                <SortableTableHeader
                  sortable={false}
                >
                  Image
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="status"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                  align="center"
                >
                  Status
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="end_time"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Dates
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
                {filteredGames.map((game) => (
                  <tr key={game.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-6 py-4">
                      <div className="max-w-xs">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="text-sm font-semibold text-gray-900 dark:text-white">
                            {game.name}
                          </div>
                          <div className="flex gap-1">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              game.template?.game_type === 'daily' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' :
                              game.template?.game_type === 'weekly' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                              game.template?.game_type === 'monthly' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300' :
                              'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300'
                            }`}>
                              {game.template?.game_type || 'Unknown'}
                            </span>
                          </div>
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 overflow-hidden">
                          <div className="line-clamp-2" style={{
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}>
                            {game.template?.description || 'No description available'}
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-500 mt-2 space-x-4">
                          <span>Draw ID: {game.draw_id}</span>
                          <span>Price: ₵{game.template?.ticket_price || 0}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600">
                        {(game.image_url || game.template?.image_url) ? (
                          <img
                            src={`${process.env.NEXT_PUBLIC_API_URL}${game.image_url || game.template.image_url}`}
                            alt={game.template?.name || game.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                              target.parentElement!.innerHTML = `
                                <div class="w-full h-full flex items-center justify-center">
                                  <svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                  </svg>
                                </div>
                              `;
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </td>
                    {/* <td className="px-6 py-4">
                      <div className="text-sm space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Numbers:</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {game.template?.winning_numbers_count || 0} from {game.template?.number_range || 0}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Payouts:</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {game.template?.payout_structure ? Object.keys(game.template.payout_structure).length : 0} types
                          </span>
                        </div>
                      </div>
                    </td> */}
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadgeColor(game.status)}`}>
                        <div className={`w-2 h-2 rounded-full mr-2 ${getStatusDotColor(game.status)}`}></div>
                        {game.status.charAt(0).toUpperCase() + game.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Closing Time:</span>
                          <span className="text-gray-900 dark:text-white">
                            {new Date(game.end_time).toLocaleString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: true
                            })}
                          </span>
                        </div>
                        {game.winning_numbers && game.winning_numbers.length > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">Winning Numbers:</span>
                            <span className="text-gray-900 dark:text-white">{game.winning_numbers.join(', ')}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {isSuperAdmin ? (
                          <>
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

                            {/* Delete Button - API will validate if tickets have been sold */}
                            {(game.status === 'scheduled' || game.status === 'active') && (
                              <div className="group relative">
                                <button
                                  onClick={() => handleDeleteGame(game)}
                                  disabled={deletingId === game.id}
                                  className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {deletingId === game.id ? (
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-red-400"></div>
                                  ) : (
                                    <TrashBinIcon className="h-5 w-5" />
                                  )}
                                </button>
                                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                  {deletingId === game.id ? 'Deleting...' : 'Delete Game'}
                                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="text-sm text-gray-500 dark:text-gray-400 italic">
                            Restricted
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </TableBody>
            </SortableTable>
        )}
      </div>

      {/* Pagination */}
      {filteredGames.length > 0 && totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          showInfo={true}
          pageSize={pageSize}
          totalItems={totalGames}
        />
      )}

      {/* Start Game Modal */}
      <StartGameModal
        isOpen={startGameModalOpen}
        onClose={() => setStartGameModalOpen(false)}
        onGameStarted={handleGameStarted}
        selectedTemplateId={selectedTemplateId}
      />

      {/* Launch Game from Configuration Modal */}
      <Modal
        isOpen={launchGameModalOpen}
        onClose={() => {
          setLaunchGameModalOpen(false);
          setSelectedConfigurationId(null);
        }}
        className="max-w-2xl"
      >
        <LaunchGameFromConfigModal
          configurations={configurations}
          games={games}
          onSubmit={handleLaunchSubmit}
          onCancel={() => {
            setLaunchGameModalOpen(false);
            setSelectedConfigurationId(null);
          }}
          isSubmitting={launchingGame}
          selectedConfigurationId={selectedConfigurationId}
          setSelectedConfigurationId={setSelectedConfigurationId}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModal.isOpen}
        onClose={cancelDeleteGame}
        className="max-w-md p-6"
        showCloseButton={false}
      >
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/20 mb-4">
            <TrashBinIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Delete Game
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            Are you sure you want to delete <strong>{gameToDelete?.name}</strong>? This action cannot be undone.
            <span className="block mt-2 text-yellow-600 dark:text-yellow-400 text-xs">
              Note: Games can only be deleted if no tickets have been sold.
            </span>
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={cancelDeleteGame}
              disabled={deletingId !== null}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              onClick={confirmDeleteGame}
              disabled={deletingId !== null}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {deletingId !== null ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Deleting...
                </>
              ) : (
                'Delete Game'
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Launch Game from Configuration Modal Component
interface LaunchGameFromConfigModalProps {
  configurations: GameConfiguration[];
  games: Game[];
  onSubmit: (endTime: string, drawId: string) => void;
  onCancel: () => void;
  isSubmitting: boolean;
  selectedConfigurationId: number | null;
  setSelectedConfigurationId: (id: number | null) => void;
}

const LaunchGameFromConfigModal: React.FC<LaunchGameFromConfigModalProps> = ({
  configurations,
  games: _games,
  onSubmit,
  onCancel,
  isSubmitting,
  selectedConfigurationId,
  setSelectedConfigurationId
}) => {
  const [endTime, setEndTime] = useState('');
  const [drawId, setDrawId] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});


  // Filter configurations to show only those without active games
  const availableConfigurations = configurations.filter(config => !config.has_active_game);

  // Auto-generate draw ID and set default end time when configuration is selected
  useEffect(() => {
    if (selectedConfigurationId) {
      const selectedConfig = configurations.find(c => c.id === selectedConfigurationId);
      if (selectedConfig) {
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
        const timeStr = now.toTimeString().slice(0, 5).replace(':', '');
        setDrawId(`${selectedConfig.name.replace(/\s+/g, '').toUpperCase()}_${dateStr}_${timeStr}`);

        // Set default end time to 1 hour from now
        const defaultEndTime = new Date(now.getTime() + 60 * 60 * 1000);
        setEndTime(defaultEndTime.toISOString().slice(0, 16));
      }
    }
  }, [selectedConfigurationId, configurations]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: { [key: string]: string } = {};

    if (!selectedConfigurationId) {
      newErrors.configuration = 'Please select a configuration';
    }

    if (!endTime) {
      newErrors.endTime = 'End time is required';
    } else {
      const endDateTime = new Date(endTime);
      if (endDateTime <= new Date()) {
        newErrors.endTime = 'End time must be in the future';
      }
    }

    if (!drawId.trim()) {
      newErrors.drawId = 'Draw ID is required';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      onSubmit(endTime, drawId.trim());
    }
  };

  const selectedConfiguration = selectedConfigurationId
    ? configurations.find(c => c.id === selectedConfigurationId)
    : null;

  return (
    <div className="p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Launch Game from Configuration
      </h3>

      {availableConfigurations.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            No available configurations to launch. All configurations have active games.
          </p>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
          >
            Close
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Configuration
            </label>
            <select
              value={selectedConfigurationId || ''}
              onChange={(e) => setSelectedConfigurationId(e.target.value ? Number(e.target.value) : null)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            >
              <option value="">-- Select a configuration --</option>
              {availableConfigurations.map(config => (
                <option key={config.id} value={config.id}>
                  {config.name} - {config.template.name} {config.has_active_game ? '(Game Active)' : ''}
                </option>
              ))}
            </select>
            {/* {availableConfigurations.length < configurations.length && (
              <p className="mt-2 text-xs text-orange-600 dark:text-orange-400">
                {configurations.length - availableConfigurations.length} configuration(s) hidden because they have active games
              </p>
            )} */}
            {errors.configuration && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.configuration}</p>
            )}
          </div>

          {selectedConfiguration && (
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg space-y-2">
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">Configuration Details</h4>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Name:</span>
                  <span className="text-gray-900 dark:text-white">{selectedConfiguration.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Template:</span>
                  <span className="text-gray-900 dark:text-white">{selectedConfiguration.template.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Game Type:</span>
                  <span className="text-gray-900 dark:text-white capitalize">{selectedConfiguration.template.game_type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Ticket Price:</span>
                  <span className="text-gray-900 dark:text-white">₵{selectedConfiguration.template.ticket_price}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Numbers:</span>
                  <span className="text-gray-900 dark:text-white">
                    {selectedConfiguration.template.winning_numbers_count} from 1-{selectedConfiguration.template.number_range}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              End Time
            </label>
            <input
              type="datetime-local"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
            {errors.endTime && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.endTime}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Draw ID
            </label>
            <input
              type="text"
              value={drawId}
              onChange={(e) => setDrawId(e.target.value)}
              placeholder="Enter unique draw identifier"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
            {errors.drawId && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.drawId}</p>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg transition-colors duration-200 flex items-center justify-center"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Launching...
                </>
              ) : (
                'Launch Game'
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ManageGames;
