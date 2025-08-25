"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { gameAPI, Game, handleAPIError, ListGamesParams } from '../../../../lib/api';
import { CalenderIcon, ChevronDownIcon } from '../../../../icons';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';

const SetClosingTimes: React.FC = () => {
  const router = useRouter();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scheduling, setScheduling] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [endTime, setEndTime] = useState('');

  const selectedGame = games.find(g => g.id === selectedGameId) || null;

  const fetchGames = React.useCallback(async () => {
    try {
      setLoading(true);
      const params: ListGamesParams = {
        // Fetch all games (both templates and instances)
      };
      const gamesData = await gameAPI.listGames(params);
      setGames(gamesData);
      setError('');
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGames();
  }, [fetchGames]);

  useEffect(() => {
    if (selectedGameId) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const defaultEndTime = tomorrow.toISOString().slice(0, 16);
      setEndTime(defaultEndTime);
    }
  }, [selectedGameId]);

  const handleScheduleGame = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedGame || !endTime) {
      toast.error('Please select a game and set an end time');
      return;
    }

    try {
      setScheduling(true);
      
      const scheduledEndTime = new Date(endTime).toISOString();
      
      const scheduledGame = await gameAPI.scheduleGameFromTemplate(selectedGame.id, {
        end_time: scheduledEndTime
      });
      
      toast.success(`Game "${scheduledGame.name}" scheduled successfully!`, {
        duration: 4000,
        position: 'top-center',
        style: {
          background: '#D1FAE5',
          color: '#065F46',
          fontWeight: '500',
        },
      });
      
      // Reset form
      setSelectedGameId(null);
      setEndTime('');
      setError('');
      router.push('/admin/games/closing-times');

    } catch (err) {
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to schedule game: ${errorMessage}`, {
        duration: 4000,
        position: 'top-center',
        style: {
          background: '#FEE2E2',
          color: '#DC2626',
          fontWeight: '500',
        },
      });
      setError(`Failed to schedule game: ${errorMessage}`);
    } finally {
      setScheduling(false);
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
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Set Closing Time for Games
        </h1>
        {/* <p className="text-gray-600 dark:text-gray-400">
          Select a game template and set when it should close for new tickets
        </p> */}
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

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
        <form onSubmit={handleScheduleGame} className="p-8">
          {games.length === 0 ? (
            <div className="text-center py-12">
              <CalenderIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No games found
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Create a game template first to schedule games from it.
              </p>
              <Link
                href="/games/create"
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                <CalenderIcon className="h-5 w-5" />
                Create Your First Template
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <label htmlFor="templateSelect" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Game *
                </label>
                <div className="relative">
                  <select
                    id="templateSelect"
                    value={selectedGameId || ''}
                    onChange={(e) => setSelectedGameId(Number(e.target.value))}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors appearance-none"
                    required
                  >
                    <option value="">Choose a game...</option>
                    {games.map((game) => (
                      <option key={game.id} value={game.id}>
                        {/* {game.name} - ${game.ticket_price} ({game.numbers_to_draw} from {game.number_range}) */}
                        {game.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* {selectedGame && (
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h3 className="font-medium text-gray-900 dark:text-white mb-2">Game Details</h3>
                  <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                    <p><span className="font-medium">Name:</span> {selectedGame.name}</p>
                    <p><span className="font-medium">Description:</span> {selectedGame.description}</p>
                    <p><span className="font-medium">Ticket Price:</span> ${selectedGame.ticket_price}</p>
                    <p><span className="font-medium">Numbers:</span> {selectedGame.numbers_to_draw} from {selectedGame.number_range}</p>
                  </div>
                </div>
              )} */}

              <div>
                <label htmlFor="endTime" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Closing Date & Time *
                </label>
                <input
                  type="datetime-local"
                  id="endTime"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  min={new Date().toISOString().slice(0, 16)}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                  required
                />
                {/* <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  The game will stop accepting tickets at this time
                </p> */}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!selectedGameId || !endTime || scheduling}
                  className={`px-8 py-3 rounded-lg font-medium transition-colors ${
                    !selectedGameId || !endTime || scheduling
                      ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {scheduling ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Scheduling...
                    </div>
                  ) : (
                    'Save'
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

      <div className="mt-8 text-center">
        <div className="inline-flex gap-4 text-sm">
          {/* <Link
            href="/games/create"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Create New Template
          </Link> */}
          <span className="text-gray-300 dark:text-gray-600">•</span>
          <Link
            href="/games/manage"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Manage Games
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SetClosingTimes;
