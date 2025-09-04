"use client";
import React, { useState, useEffect } from 'react';
import { gameAPI, Game, handleAPIError } from '../../../../lib/api';
import { CopyIcon } from '../../../../icons';
// import { CopyIcon, ChevronLeftIcon } from '../../../../icons';

const CloneGame: React.FC = () => {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [cloningId, setCloningId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchGames = async () => {
    try {
      setLoading(true);
      const gamesData = await gameAPI.listGames();
      setGames(gamesData);
      setError('');
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGames();
  }, []);

  const handleCloneGame = async (game: Game) => {
    try {
      setCloningId(game.id);
      const clonedGame = await gameAPI.cloneGame(game.id);
      setSuccessMessage(`Game "${game.name}" cloned successfully as "${clonedGame.name}"`);
      
      // Refresh the games list to show the new clone
      await fetchGames();
      
      // Clear success message after a delay
      setTimeout(() => {
        setSuccessMessage('');
      }, 5000);
      
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setCloningId(null);
    }
  };

  const filteredGames = games.filter(game =>
    game.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (game.template?.description || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  if (loading && games.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        {/* <button
          onClick={() => router.back()}
          className="mb-4 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back to Games
        </button> */}
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Clone Game</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Select a game to create a copy with the same settings. The cloned game will be created as inactive and can be customized before activation.
        </p>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
          <p className="text-green-600 dark:text-green-400">{successMessage}</p>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={() => setError('')}
            className="mt-2 text-sm text-red-600 hover:text-red-500 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search */}
      <div className="mb-6 bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
        <div className="max-w-md">
          <label htmlFor="search" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Search Games
          </label>
          <input
            type="text"
            id="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="Search by name or description..."
          />
        </div>
      </div>

      {/* Games Grid */}
      {filteredGames.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
          <p className="text-gray-500 dark:text-gray-400">
            {searchTerm ? 'No games found matching your search.' : 'No games available to clone.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGames.map((game) => (
            <div
              key={game.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition-shadow"
            >
              <div className="p-6">
                {/* Game Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {game.name}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      {game.template?.description || 'No description'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {game.is_active && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                        Active
                      </span>
                    )}
                    {game.template && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                        Template
                      </span>
                    )}
                  </div>
                </div>

                {/* Game Details */}
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Ticket Price:</span>
                    <span className="font-medium text-gray-900 dark:text-white">₵{game.template?.ticket_price || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Draw Format:</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {game.template?.winning_numbers_count || 'N/A'} from {game.template?.number_range || 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Payout Types:</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {game.template?.payout_structure ? Object.keys(game.template.payout_structure).length : 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Created:</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatDate(game.template?.created_at || null)}
                    </span>
                  </div>
                </div>

                {/* Payout Structure Preview */}
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Payout Structure:
                  </h4>
                  <div className="max-h-20 overflow-y-auto">
                    {game.template?.payout_structure ? Object.entries(game.template.payout_structure).map(([betType, details]: [string, { payout_multiplier: number }]) => (
                      <div key={betType} className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                        <span>{betType}:</span>
                        <span>{details.payout_multiplier}x</span>
                      </div>
                    )) : (
                      <div className="text-xs text-gray-500">No payout structure available</div>
                    )}
                  </div>
                </div>

                {/* Clone Button */}
                <button
                  onClick={() => handleCloneGame(game)}
                  disabled={cloningId === game.id}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    cloningId === game.id
                      ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {cloningId === game.id ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500"></div>
                      Cloning...
                    </>
                  ) : (
                    <>
                      <CopyIcon className="h-4 w-4" />
                      Clone Game
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Info Box */}
      <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md p-4">
        <h3 className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-2">
          About Cloning Games
        </h3>
        <ul className="text-sm text-blue-700 dark:text-blue-400 space-y-1">
          <li>• Cloned games are created with the same configuration as the original</li>
          <li>• The clone will have &quot;(Copy)&quot; appended to the name</li>
          <li>• Cloned games are inactive by default - you can edit and activate them manually</li>
          <li>• Start and end times are cleared - you can set them when ready to launch</li>
        </ul>
      </div>
    </div>
  );
};

export default CloneGame;
