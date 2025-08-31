"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { drawAPI, gameAPI, CreateDrawPayload, handleAPIError, Game } from "../../../../lib/api";
import { PlusIcon } from "../../../../icons";

const CreateDraw: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const gameId = searchParams.get("gameId");
  
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [availableGames, setAvailableGames] = useState<Game[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingGames, setIsLoadingGames] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [successMessage, setSuccessMessage] = useState('');
  
  const [formData, setFormData] = useState<CreateDrawPayload & { game_id?: number }>({
    draw_identifier: "",
    draw_time: "",
    game_id: gameId ? parseInt(gameId) : undefined,
  });

  // Fetch available games on component mount
  useEffect(() => {
    const fetchGames = async () => {
      try {
        setIsLoadingGames(true);
        const games = await gameAPI.listGames({ is_active: true });
        setAvailableGames(games);

        // If gameId is provided in URL, find and set the selected game
        if (gameId) {
          const game = games.find(g => g.id === parseInt(gameId));
          if (game) {
            setSelectedGame(game);
            setFormData(prev => ({ ...prev, game_id: game.id }));
            generateDrawIdentifier(game);
          }
        }
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      } finally {
        setIsLoadingGames(false);
      }
    };

    fetchGames();
  }, [gameId]);

  const generateDrawIdentifier = (game: Game) => {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, ''); // HHMMSS
    const identifier = `${game.name.substring(0, 3).toUpperCase()}-${dateStr}-${timeStr}`;
    
    setFormData(prev => ({
      ...prev,
      draw_identifier: identifier
    }));
  };

  const handleGameChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedGameId = parseInt(e.target.value);
    const game = availableGames.find(g => g.id === selectedGameId);
    
    setSelectedGame(game || null);
    setFormData(prev => ({
      ...prev,
      game_id: selectedGameId
    }));

    if (game) {
      generateDrawIdentifier(game);
    }

    // Clear error when user selects a game
    if (errors.game_id) {
      setErrors(prev => ({
        ...prev,
        game_id: ""
      }));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.game_id) {
      newErrors.game_id = "Please select a game";
    }

    if (!formData.draw_identifier.trim()) {
      newErrors.draw_identifier = "Draw identifier is required";
    }

    if (!formData.draw_time) {
      newErrors.draw_time = "Draw time is required";
    } else {
      const drawTime = new Date(formData.draw_time);
      const now = new Date();
      
      if (drawTime <= now) {
        newErrors.draw_time = "Draw time must be in the future";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !formData.game_id) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setSuccessMessage('');

    try {
      const newDraw = await drawAPI.createDraw(formData.game_id, {
        draw_identifier: formData.draw_identifier,
        draw_time: formData.draw_time,
      });
      
      setSuccessMessage(`Draw "${newDraw.draw_identifier}" created successfully!`);
      
      // Reset form
      setFormData({
        draw_identifier: "",
        draw_time: "",
        game_id: undefined,
      });
      setSelectedGame(null);
      
      // Redirect after a delay
      setTimeout(() => {
        router.push("/games/manage");
      }, 2000);
      
    } catch (error) {
      setErrors({ 
        general: handleAPIError(error)
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Generate current datetime in local timezone for datetime-local input
  const getCurrentDateTimeLocal = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="mb-4 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Create New Draw ID</h1>
          <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
            Schedule a new lottery draw for a specific game.
          </p>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border-l-4 border-green-400 rounded-lg shadow-sm">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-green-400 mr-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-green-700 dark:text-green-300 font-medium">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Error Message */}
        {errors.general && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-400 rounded-lg shadow-sm">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-red-400 mr-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-red-700 dark:text-red-300 font-medium">{errors.general}</p>
            </div>
          </div>
        )}

        {/* Main Form Card */}
        <div className="bg-white dark:bg-gray-800 shadow-xl rounded-2xl overflow-hidden">
          <form onSubmit={handleSubmit} className="divide-y divide-gray-200 dark:divide-gray-700">
            
            {/* Game Selection Section */}
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-5 h-5 text-blue-600 dark:text-blue-300" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Game Selection</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Choose the game for this draw</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label htmlFor="game_id" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Select Game <span className="text-red-500">*</span>
                  </label>
                  {isLoadingGames ? (
                    <div className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-700">
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                        <span className="text-gray-500 dark:text-gray-400">Loading games...</span>
                      </div>
                    </div>
                  ) : (
                    <select
                      id="game_id"
                      name="game_id"
                      value={formData.game_id || ''}
                      onChange={handleGameChange}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                        errors.game_id ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                      }`}
                    >
                      <option value="">Choose a game...</option>
                      {availableGames.map((game) => (
                        <option key={game.id} value={game.id}>
                          {/* {game.name} - ₵{game.ticket_price} ({game.numbers_to_draw} from {game.number_range}) */}
                          {game.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {errors.game_id && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.game_id}</p>}
                </div>

                {/* Selected Game Info */}
                {selectedGame && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Selected Game Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Game Name:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{selectedGame.name}</p>
                      </div>
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">End Time:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{selectedGame.end_time}</p>
                      </div>
                      {/* <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Ticket Price:</span>
                        <p className="font-medium text-gray-900 dark:text-white">₵{selectedGame.ticket_price}</p>
                      </div>
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Numbers to Draw:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{selectedGame.numbers_to_draw}</p>
                      </div>
                      <div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">Number Range:</span>
                        <p className="font-medium text-gray-900 dark:text-white">1 - {selectedGame.number_range}</p>
                      </div> */}
                    </div>
                    {/* <div className="mt-4">
                      <span className="text-sm text-gray-500 dark:text-gray-400">Description:</span>
                      <p className="font-medium text-gray-900 dark:text-white">{selectedGame.description}</p>
                    </div> */}
                  </div>
                )}
              </div>
            </div>

            {/* Draw Details Section */}
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-5 h-5 text-purple-600 dark:text-purple-300" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Draw Details</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Set the draw identifier and timing</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Draw Identifier */}
                <div>
                  <label htmlFor="draw_identifier" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Draw Identifier <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="draw_identifier"
                    name="draw_identifier"
                    value={formData.draw_identifier}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                      errors.draw_identifier ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                    }`}
                    placeholder="e.g., EVE-2025-08-26-190000"
                  />
                  {errors.draw_identifier && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.draw_identifier}</p>}
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Unique identifier for this draw (auto-generated when game is selected)
                  </p>
                </div>

                {/* Draw Time */}
                {/* <div>
                  <label htmlFor="draw_time" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Draw Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    id="draw_time"
                    name="draw_time"
                    value={formData.draw_time}
                    onChange={handleInputChange}
                    min={getCurrentDateTimeLocal()}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                      errors.draw_time ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                    }`}
                  />
                  {errors.draw_time && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.draw_time}</p>}
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    When the draw will take place (must be in the future)
                  </p>
                </div> */}
              </div>
            </div>

            {/* Submit Section */}
            <div className="px-8 py-6 bg-gray-50 dark:bg-gray-800/50">
              <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0 sm:space-x-4">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  <span className="text-red-500">*</span> Required fields
                </div>
                <div className="flex items-center space-x-4">
                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="px-6 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 font-medium transition-colors duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                      isSubmitting ? "cursor-not-allowed" : ""
                    }`}
                  >
                    {isSubmitting ? (
                      <div className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Creating Draw...
                      </div>
                    ) : (
                      <>
                        <PlusIcon className="w-4 h-4 mr-2 inline" />
                        Create Draw
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateDraw;
