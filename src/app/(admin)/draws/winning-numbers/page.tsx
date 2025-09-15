"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { gameAPI, handleAPIError, Game } from "../../../../lib/api";
import { CheckCircleIcon } from "../../../../icons";

const EnterWinningNumbers: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const gameId = searchParams.get("gameId");
  
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [availableGames, setAvailableGames] = useState<Game[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [selectedEndDate, setSelectedEndDate] = useState<string>('');
  const [winningNumbers, setWinningNumbers] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingGames, setIsLoadingGames] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [successMessage, setSuccessMessage] = useState('');

  // Helper function to check if game has ended
  const hasGameEnded = (endTime: string): boolean => {
    const now = new Date();
    const gameEndTime = new Date(endTime);
    return gameEndTime <= now;
  };

  // Helper function to get time status with detailed info
  const getGameTimeStatus = (endTime: string) => {
    const now = new Date();
    const gameEndTime = new Date(endTime);
    const diffMs = gameEndTime.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    const diffMinutes = diffMs / (1000 * 60);

    if (diffMs <= 0) {
      return { 
        status: 'ended', 
        label: 'Game Ended', 
        description: 'Winning numbers can be entered',
        color: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300',
        canEnterNumbers: true
      };
    } else if (diffHours < 1) {
      return { 
        status: 'ending-soon', 
        label: `Ends in ${Math.ceil(diffMinutes)} min`, 
        description: 'Game is still active - wait until end time',
        color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
        canEnterNumbers: false
      };
    } else if (diffHours < 24) {
      return { 
        status: 'ending-today', 
        label: `Ends in ${Math.ceil(diffHours)} hours`, 
        description: 'Game is still active - wait until end time',
        color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
        canEnterNumbers: false
      };
    } else {
      return { 
        status: 'active', 
        label: 'Game Active', 
        description: 'Game is still running - wait until end time',
        color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
        canEnterNumbers: false
      };
    }
  };

  // Fetch all games on component mount
  useEffect(() => {
    const fetchAllGames = async () => {
      try {
        setIsLoadingGames(true);
        const games = await gameAPI.listGames();
        // Filter to show only active games that have ended
        const eligibleGames = games.filter((game: Game) => {
          return game.is_active && game.end_time && hasGameEnded(game.end_time);
        });
        setAvailableGames(eligibleGames);
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      } finally {
        setIsLoadingGames(false);
      }
    };

    fetchAllGames();
  }, []);

  // If gameId is provided, fetch the specific game details
  useEffect(() => {
    const fetchGameDetails = async () => {
      if (!gameId) return;

      try {
        const game = await gameAPI.getGameById(parseInt(gameId));
        setSelectedGame(game);
        setSelectedGameId(game.id);
        setSelectedEndDate(game.end_time || '');
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      }
    };

    fetchGameDetails();
  }, [gameId]);

  const handleGameChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gameId = parseInt(e.target.value);
    setSelectedGameId(gameId);
    
    // Find the selected game from available games
    const game = availableGames.find(g => g.id === gameId);
    setSelectedGame(game || null);
    
    // Reset end date selection when game changes
    setSelectedEndDate('');

    // Clear error when user selects a game
    if (errors.game_id) {
      setErrors(prev => ({
        ...prev,
        game_id: ""
      }));
    }
  };

  const handleEndDateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedEndDate(e.target.value);

    // Clear error when user selects an end date
    if (errors.end_date) {
      setErrors(prev => ({
        ...prev,
        end_date: ""
      }));
    }
  };

  const handleNumberChange = (index: number, value: number) => {
    const newNumbers = [...winningNumbers];
    newNumbers[index] = value;
    setWinningNumbers(newNumbers);

    // Clear error when user makes a selection
    if (errors.winning_numbers) {
      setErrors(prev => ({
        ...prev,
        winning_numbers: ""
      }));
    }
  };

  const validateWinningNumbers = (numbers: number[], numbersRequired: number): boolean => {
    // Check if we have the correct number of numbers
    if (numbers.length !== numbersRequired) {
      return false;
    }

    // Check if all numbers are valid integers within range (1-90)
    for (const num of numbers) {
      if (isNaN(num) || num < 1 || num > 90) {
        return false;
      }
    }

    // Check for duplicates
    const uniqueNumbers = new Set(numbers);
    if (uniqueNumbers.size !== numbers.length) {
      return false;
    }

    return true;
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!selectedGameId) {
      newErrors.game_id = "Please select a game";
    }

    if (!selectedEndDate) {
      newErrors.end_date = "Please select an end date";
    }

    if (!selectedGame) {
      newErrors.game_id = "No game available for selection";
    }

    // Check if game has ended (critical validation)
    if (selectedGame && selectedGame.end_time && !hasGameEnded(selectedGame.end_time)) {
      const timeStatus = getGameTimeStatus(selectedGame.end_time);
      newErrors.game_status = `Cannot enter winning numbers: ${timeStatus.description}`;
    }

    // Check if all numbers are filled
    const filledNumbers = winningNumbers.filter(num => num > 0);
    if (filledNumbers.length === 0) {
      newErrors.winning_numbers = "Winning numbers are required";
    } else if (selectedGame) {
      const isValid = validateWinningNumbers(
        filledNumbers,
        selectedGame.template?.winning_numbers_count || 6
      );
      
      if (!isValid) {
        newErrors.winning_numbers = `Please enter ${selectedGame.template?.winning_numbers_count || 6} unique numbers between 1 and 90`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !selectedGame) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setSuccessMessage('');

    try {
      // Convert numbers array to comma-separated string
      const cleanedNumbers = winningNumbers
        .filter(num => num > 0) // Remove empty values
        .join(',');
      
      const updatedGame = await gameAPI.enterWinningNumbers(selectedGame.id, {
        winning_numbers: cleanedNumbers,
      });
      
      setSuccessMessage(`Winning numbers entered successfully for game "${updatedGame.name || `Game ${updatedGame.id}`}"!`);
      
      // Reset form
      setWinningNumbers([]);
      setSelectedGame(null);
      setSelectedGameId(null);
      setSelectedEndDate('');
      
    } catch (error) {
      setErrors({ 
        general: handleAPIError(error)
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const generateSampleNumbers = () => {
    if (!selectedGame) return;
    
    const numbers: number[] = [];
    const numbers_to_draw = selectedGame.template?.winning_numbers_count || 6;
    const number_range = 90; // Fixed range 1-90
    
    while (numbers.length < numbers_to_draw) {
      const num = Math.floor(Math.random() * number_range) + 1;
      if (!numbers.includes(num)) {
        numbers.push(num);
      }
    }
    
    const sortedNumbers = numbers.sort((a, b) => a - b);
    
    // Update winning numbers array
    setWinningNumbers(sortedNumbers);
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Enter Winning Numbers</h1>
          <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
            Enter winning numbers for a lottery game. Select a game and confirm the end date to get started.
          </p>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border-l-4 border-green-400 rounded-lg shadow-sm">
            <div className="flex items-center">
              <CheckCircleIcon className="w-5 h-5 text-green-400 mr-3" />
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
                  <p className="text-sm text-gray-500 dark:text-gray-400">Choose the game and confirm the end date for winning numbers entry</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Game Selection */}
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
                      value={selectedGameId || ''}
                      onChange={handleGameChange}
                      disabled={!!gameId} // Disable if game is pre-selected
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                        errors.game_id ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                      } ${gameId ? "bg-gray-100 dark:bg-gray-600" : ""}`}
                    >
                      <option value="">
                        {availableGames.length === 0 ? "No games available for winning numbers entry" : "Choose a game..."}
                      </option>
                      {availableGames.map((game) => (
                        <option key={game.id} value={game.id}>
                          {game.name || `Game ${game.id}`} - Ended {new Date(game.end_time).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                  )}
                  {errors.game_id && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.game_id}</p>}
                  
                  {/* No games available message */}
                  {!isLoadingGames && availableGames.length === 0 && (
                    <div className="mt-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-700">
                      <div className="flex items-center">
                        <svg className="w-5 h-5 text-yellow-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        <div>
                          <p className="text-yellow-800 dark:text-yellow-300 text-sm font-medium">No Eligible Games</p>
                          <p className="text-yellow-700 dark:text-yellow-400 text-xs mt-1">
                            Only games that have ended can have winning numbers entered. Check back after games have reached their end time.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* End Date Selection */}
                <div>
                  <label htmlFor="end_date" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    End Date <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="end_date"
                    name="end_date"
                    value={selectedEndDate}
                    onChange={handleEndDateChange}
                    disabled={!selectedGame}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                      errors.end_date ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                    } ${!selectedGame ? "bg-gray-100 dark:bg-gray-600" : ""}`}
                  >
                    <option value="">
                      {!selectedGame ? "Select a game first..." : "Choose end date..."}
                    </option>
                    {selectedGame && selectedGame.end_time && (
                      <option value={selectedGame.end_time}>
                        {new Date(selectedGame.end_time).toLocaleDateString()}
                      </option>
                    )}
                  </select>
                  {errors.end_date && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.end_date}</p>}
                </div>
              </div>

              {/* Game Status Error */}
              {errors.game_status && (
                <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-400 rounded-lg shadow-sm">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 text-red-400 mr-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <p className="text-red-700 dark:text-red-300 font-medium">{errors.game_status}</p>
                  </div>
                </div>
              )}

              {/* Game Time Status Indicator */}
              {selectedGame && selectedGame.end_time && (
                <div className="mt-6">
                  {(() => {
                    const timeStatus = getGameTimeStatus(selectedGame.end_time);
                    return (
                      <div className={`p-4 rounded-lg border ${timeStatus.canEnterNumbers ? 'border-green-200 dark:border-green-700' : 'border-yellow-200 dark:border-yellow-700'}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-3 ${timeStatus.canEnterNumbers ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
                            <div>
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${timeStatus.color}`}>
                                {timeStatus.label}
                              </span>
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{timeStatus.description}</p>
                            </div>
                          </div>
                          <div className="text-right text-sm text-gray-500 dark:text-gray-400">
                            <div>End Time: {new Date(selectedGame.end_time).toLocaleString()}</div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Selected Game Info */}
              {/* {selectedGame && (
                <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Selected Game Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Template:</span>
                      <p className="font-medium text-gray-900 dark:text-white">{selectedGame.template?.name || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Game Date:</span>
                      <p className="font-medium text-gray-900 dark:text-white">{selectedGame.end_time ? new Date(selectedGame.end_time).toLocaleDateString() : 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Game Name:</span>
                      <p className="font-medium text-gray-900 dark:text-white">{selectedGame.name || `Game ${selectedGame.id}`}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Numbers Required:</span>
                      <p className="font-medium text-gray-900 dark:text-white">{selectedGame.template?.winning_numbers_count || 6}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Number Range:</span>
                      <p className="font-medium text-gray-900 dark:text-white">1 - 90</p>
                    </div>
                  </div>
                  <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-700">
                    <p className="text-sm text-green-700 dark:text-green-300 flex items-center">
                      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      This game is ready for winning numbers entry.
                    </p>
                  </div>
                </div>
              )} */}
            </div>

            {/* Winning Numbers Entry Section */}
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-5 h-5 text-green-600 dark:text-green-300" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Winning Numbers</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Enter the winning numbers in the boxes below
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {/* Winning Numbers Input */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="winning_numbers" className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                      Winning Numbers <span className="text-red-500">*</span>
                    </label>
                    {selectedGame && (
                      <button
                        type="button"
                        onClick={generateSampleNumbers}
                        className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        Generate Random
                      </button>
                    )}
                  </div>
                  
                  {/* Individual number input boxes */}
                  <div className="flex flex-wrap gap-4 justify-center">
                    {selectedGame && Array.from({ length: selectedGame.template?.winning_numbers_count || 6 }, (_, index) => (
                      <div key={index} className="flex flex-col items-center">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Number {index + 1}
                        </label>
                        <select
                          value={winningNumbers[index] || ''}
                          onChange={(e) => handleNumberChange(index, parseInt(e.target.value) || 0)}
                          disabled={!selectedGameId}
                          className={`w-20 h-16 text-center text-xl font-bold border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                            errors.winning_numbers ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                          } ${!selectedGameId ? "bg-gray-100 dark:bg-gray-600" : ""}`}
                        >
                          <option value="">--</option>
                          {Array.from({ length: 90 }, (_, i) => i + 1).map((num) => (
                            <option 
                              key={num} 
                              value={num}
                              disabled={winningNumbers.includes(num) && winningNumbers[index] !== num}
                            >
                              {num}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                  
                  {errors.winning_numbers && (
                    <div className="mt-4 flex justify-center">
                      <p className="text-sm text-red-600 flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {errors.winning_numbers}
                      </p>
                    </div>
                  )}
                  
                  {selectedGame && (
                    <div className="mt-4 text-center">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Required: {selectedGame.template?.winning_numbers_count || 6} unique numbers between 1 and 90
                      </p>
                    </div>
                  )}
                </div>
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
                    disabled={isSubmitting || !selectedGame || (selectedGame?.end_time ? !hasGameEnded(selectedGame.end_time) : false)}
                    className={`px-8 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                      isSubmitting ? "cursor-not-allowed" : ""
                    }`}
                  >
                    {isSubmitting ? (
                      <div className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Submitting Numbers...
                      </div>
                    ) : (
                      <>
                        <CheckCircleIcon className="w-4 h-4 mr-2 inline" />
                        Enter Winning Numbers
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

export default EnterWinningNumbers;
