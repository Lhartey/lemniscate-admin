"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  gameAPI,
  gameConfigurationAPI,
  handleAPIError,
  Game,
  GameConfiguration,
  WinningNumbersStatus
} from "../../../../lib/api";
import { CheckCircleIcon } from "../../../../icons";
import { useAuth } from "../../../../context/AuthContext";
import DatePicker from "../../../../components/form/date-picker";

const EnterWinningNumbers: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const gameId = searchParams.get("gameId");
  const { user } = useAuth();
  
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [availableConfigurations, setAvailableConfigurations] = useState<GameConfiguration[]>([]);
  const [selectedConfiguration, setSelectedConfiguration] = useState<GameConfiguration | null>(null);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [selectedEndDate, setSelectedEndDate] = useState<string>('');
  const [selectedDrawDate, setSelectedDrawDate] = useState<string>('');
  const [isLoadingConfigurations, setIsLoadingConfigurations] = useState(false);
  const [winningNumbers, setWinningNumbers] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingGames, setIsLoadingGames] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [winningNumbersStatus, setWinningNumbersStatus] = useState<WinningNumbersStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  // Helper function to check if game has ended
  const hasGameEnded = (endTime: string): boolean => {
    const now = new Date();
    const gameEndTime = new Date(endTime);
    return gameEndTime <= now;
  };

  // Helper function to check if current user has already entered winning numbers
  const hasCurrentUserAlreadyEntered = (): boolean => {
    if (!winningNumbersStatus || !user?.email) return false;
    
    return (
      (winningNumbersStatus.entry1_made && winningNumbersStatus.entry1_by_admin_email === user.email) ||
      (winningNumbersStatus.entry2_made && winningNumbersStatus.entry2_by_admin_email === user.email)
    );
  };

  // Function to fetch winning numbers status
  const fetchWinningNumbersStatus = async (gameId: number) => {
    try {
      setIsLoadingStatus(true);
      const status = await gameAPI.getWinningNumbersStatus(gameId);
      setWinningNumbersStatus(status);
    } catch (error) {
      console.error('Failed to fetch winning numbers status:', error);
      // Don't set error state here as it might be expected for new games
      setWinningNumbersStatus(null);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  // Function to fetch game by end date and configuration
  const fetchGameByEndDate = async (endDate: string, configId: number) => {
    try {
      setIsLoadingGames(true);
      setErrors({});

      const game = await gameAPI.getGameByConfigAndDate(configId, endDate);

      // Automatically select the game
      setSelectedGame(game);
      setSelectedGameId(game.id);
      setSelectedEndDate(game.end_time || '');

      // Fetch winning numbers status for this game
      await fetchWinningNumbersStatus(game.id);

    } catch (error) {
      setErrors({
        games: handleAPIError(error)
      });
      setSelectedGame(null);
      setSelectedGameId(null);
      setSelectedEndDate('');
    } finally {
      setIsLoadingGames(false);
    }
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

  // Fetch all configurations on component mount
  useEffect(() => {
    const fetchAllConfigurations = async () => {
      try {
        setIsLoadingConfigurations(true);
        const configurations = await gameConfigurationAPI.listConfigurations();
        setAvailableConfigurations(configurations);
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      } finally {
        setIsLoadingConfigurations(false);
      }
    };

    fetchAllConfigurations();
  }, []);

  // Handle end date selection
  const handleEndDateChange = (_selectedDates: Date[], dateStr: string) => {
    const endDate = dateStr;
    setSelectedDrawDate(endDate);

    // Clear previous game selections
    setSelectedGame(null);
    setSelectedGameId(null);
    setSelectedEndDate('');
    setWinningNumbersStatus(null);

    // Fetch the game for this end date and configuration
    if (endDate && selectedConfiguration) {
      fetchGameByEndDate(endDate, selectedConfiguration.id);
    }

    // Clear error when user selects a date
    if (errors.draw_date) {
      setErrors(prev => ({
        ...prev,
        draw_date: ""
      }));
    }
  };

  // Handle configuration selection
  const handleConfigurationChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const configId = parseInt(e.target.value);
    if (!configId) {
      setSelectedConfiguration(null);
      setSelectedGame(null);
      setSelectedGameId(null);
      setSelectedEndDate('');
      setSelectedDrawDate('');
      setWinningNumbersStatus(null);
      setErrors({});
      return;
    }

    const configuration = availableConfigurations.find(c => c.id === configId);
    if (!configuration) return;

    setSelectedConfiguration(configuration);
    setSelectedGame(null);
    setSelectedGameId(null);
    setSelectedEndDate('');
    setWinningNumbersStatus(null);

    // Clear draw date when changing configuration - user needs to select date next
    setSelectedDrawDate('');
    setErrors({});
  };

  // If gameId is provided, fetch the specific game details
  useEffect(() => {
    const fetchGameDetails = async () => {
      if (!gameId) return;

      try {
        const game = await gameAPI.getGameById(parseInt(gameId));
        setSelectedGame(game);
        setSelectedGameId(game.id);
        setSelectedEndDate(game.end_time || '');
        
        // Also fetch winning numbers status for this game
        await fetchWinningNumbersStatus(game.id);
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      }
    };

    fetchGameDetails();
  }, [gameId]);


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

    // Check winning numbers status before submission
    if (winningNumbersStatus?.is_confirmed) {
      setErrors({
        general: "Winning numbers have already been confirmed for this game. No further entries are allowed."
      });
      return;
    }

    // Check if current user has already entered winning numbers
    if (hasCurrentUserAlreadyEntered()) {
      setErrors({
        general: "You have already entered winning numbers for this game. Only one entry per admin is allowed."
      });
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
      
      // Refresh the winning numbers status after successful submission
      await fetchWinningNumbersStatus(selectedGame.id);
      
      setSuccessMessage(`Winning numbers entered successfully for game "${updatedGame.name || `Game ${updatedGame.id}`}"!`);
      
      // Reset form
      setWinningNumbers([]);
      
    } catch (error) {
      setErrors({ 
        general: handleAPIError(error)
      });
      
      // Also refresh status on error in case there were validation issues
      if (selectedGame) {
        await fetchWinningNumbersStatus(selectedGame.id);
      }
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Enter Winning Numbers</h1>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <CheckCircleIcon className="w-5 h-5 text-green-500 dark:text-green-400 flex-shrink-0" />
            <p className="text-green-700 dark:text-green-300 font-medium">{successMessage}</p>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errors.general && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <svg className="w-5 h-5 text-red-500 dark:text-red-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <p className="text-red-700 dark:text-red-300 font-medium">{errors.general}</p>
          </div>
        </div>
      )}

      {/* Main Form Card */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <form onSubmit={handleSubmit} className="divide-y divide-gray-200 dark:divide-gray-700">

          {/* Game Selection Section */}
          <div className="p-6">
            <div className="mb-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Game Selection</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">First select a game configuration, then choose a date to view games</p>
            </div>

              <div className="grid grid-cols-1 gap-6">
                {/* Step 1: Configuration Selection */}
                <div>
                  <label htmlFor="config_id" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Step 1: Select Game Configuration <span className="text-red-500">*</span>
                  </label>
                  {isLoadingConfigurations ? (
                    <div className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-700">
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                        <span className="text-gray-500 dark:text-gray-400">Loading configurations...</span>
                      </div>
                    </div>
                  ) : (
                    <select
                      id="config_id"
                      name="config_id"
                      value={selectedConfiguration?.id || ''}
                      onChange={handleConfigurationChange}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                        errors.config_id ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                      }`}
                    >
                      <option value="">
                        {availableConfigurations.length === 0 ? "No configurations available" : "Choose a configuration..."}
                      </option>
                      {availableConfigurations.map((config) => (
                        <option key={config.id} value={config.id}>
                          {config.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {errors.config_id && (
                    <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.config_id}</p>
                  )}
                </div>

                {/* Step 2: Date Selection - Only show after configuration is selected */}
                {selectedConfiguration && (
                  <div>
                    <DatePicker
                      id="end_date"
                      label="Step 2: Select End Date"
                      placeholder="Choose a date..."
                      onChange={handleEndDateChange}
                      defaultDate={selectedDrawDate || undefined}
                    />
                    {errors.draw_date && (
                      <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.draw_date}</p>
                    )}
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      Select the date when the game from &quot;{selectedConfiguration.name}&quot; ended
                    </p>
                  </div>
                )}

                {/* Loading/Found Game Display - Show after both configuration and date are selected */}
                {selectedConfiguration && selectedDrawDate && (
                  <div>
                    {isLoadingGames ? (
                      <div className="w-full px-4 py-8 border-2 border-gray-200 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-700">
                        <div className="flex flex-col items-center justify-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3"></div>
                          <span className="text-gray-500 dark:text-gray-400">Finding game...</span>
                        </div>
                      </div>
                    ) : errors.games ? (
                      <div className="p-6 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-700">
                        <div className="flex items-start">
                          <svg className="w-6 h-6 text-red-500 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                          </svg>
                          <div>
                            <p className="text-red-800 dark:text-red-300 text-sm font-semibold">Game Not Found</p>
                            <p className="text-red-700 dark:text-red-400 text-sm mt-1">
                              {errors.games}
                            </p>
                            <p className="text-red-600 dark:text-red-500 text-xs mt-2">
                              No game from &quot;{selectedConfiguration.name}&quot; ended on {new Date(selectedDrawDate).toLocaleDateString()}. Please try a different end date.
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : selectedGame && (
                      <div className="p-5 rounded-xl border-2 border-green-500 bg-green-50 dark:bg-green-900/20">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-800 flex items-center justify-center flex-shrink-0">
                            <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-3">
                              <h4 className="text-lg font-bold text-gray-900 dark:text-white">
                                {selectedGame.name || `Game ${selectedGame.id}`}
                              </h4>
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-600 text-white">
                                Ready for Entry
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                              <div>
                                <span className="text-gray-600 dark:text-gray-400">Draw ID:</span>
                                <span className="ml-2 font-semibold text-gray-900 dark:text-white">{selectedGame.public_id}</span>
                              </div>
                              <div>
                                <span className="text-gray-600 dark:text-gray-400">End Time:</span>
                                <span className="ml-2 font-semibold text-gray-900 dark:text-white">
                                  {new Date(selectedGame.end_time).toLocaleString()}
                                </span>
                              </div>
                              {selectedGame.template && (
                                <div>
                                  <span className="text-gray-600 dark:text-gray-400">Template:</span>
                                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">{selectedGame.template.name}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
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

              {/* Winning Numbers Status Display */}
              {selectedGameId && (
                <div className="mt-6">
                  {isLoadingStatus ? (
                    <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-3"></div>
                        <span className="text-gray-600 dark:text-gray-400">Checking winning numbers status...</span>
                      </div>
                    </div>
                  ) : winningNumbersStatus ? (
                    <div className={`p-4 rounded-lg border ${
                      winningNumbersStatus.is_confirmed 
                        ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700' 
                        : 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-700'
                    }`}>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center">
                          <div className={`w-3 h-3 rounded-full mr-3 ${
                            winningNumbersStatus.is_confirmed ? 'bg-green-500' : 'bg-yellow-500'
                          }`}></div>
                          <div>
                            <h3 className={`text-sm font-semibold ${
                              winningNumbersStatus.is_confirmed 
                                ? 'text-green-800 dark:text-green-300' 
                                : 'text-yellow-800 dark:text-yellow-300'
                            }`}>
                              {winningNumbersStatus.is_confirmed ? 'Winning Numbers Confirmed' : 'Winning Numbers Entry Status'}
                            </h3>
                            <p className={`text-sm mt-1 ${
                              winningNumbersStatus.is_confirmed 
                                ? 'text-green-700 dark:text-green-400' 
                                : 'text-yellow-700 dark:text-yellow-400'
                            }`}>
                              {hasCurrentUserAlreadyEntered() 
                                ? `${winningNumbersStatus.message} You have already made your entry.`
                                : winningNumbersStatus.message}
                            </p>
                          </div>
                        </div>
                        <div className="text-right text-xs">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-medium ${
                            winningNumbersStatus.is_confirmed 
                              ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100' 
                              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100'
                          }`}>
                            {winningNumbersStatus.status}
                          </span>
                        </div>
                      </div>
                      
                      {/* Entry Details */}
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* First Entry */}
                        <div className={`p-3 rounded-lg border-2 ${
                          winningNumbersStatus.entry1_made 
                            ? winningNumbersStatus.entry1_by_admin_email === user?.email
                              ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-300 dark:border-blue-600'
                              : 'bg-green-100 dark:bg-green-800/30 border-green-300 dark:border-green-600'
                            : 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600'
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center">
                              {winningNumbersStatus.entry1_made ? (
                                <svg className="w-4 h-4 text-green-600 dark:text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              ) : (
                                <svg className="w-4 h-4 text-gray-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm0-2a6 6 0 100-12 6 6 0 000 12z" clipRule="evenodd" />
                                </svg>
                              )}
                              <span className={`text-sm font-medium ${
                                winningNumbersStatus.entry1_made 
                                  ? winningNumbersStatus.entry1_by_admin_email === user?.email
                                    ? 'text-blue-800 dark:text-blue-300'
                                    : 'text-green-800 dark:text-green-300'
                                  : 'text-gray-600 dark:text-gray-400'
                              }`}>
                                First Entry
                              </span>
                            </div>
                            {winningNumbersStatus.entry1_made && winningNumbersStatus.entry1_by_admin_email === user?.email && (
                              <span className="text-xs bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 px-2 py-1 rounded-full font-medium">
                                You
                              </span>
                            )}
                          </div>
                          {winningNumbersStatus.entry1_made ? (
                            <div className={`text-xs ${
                              winningNumbersStatus.entry1_by_admin_email === user?.email
                                ? 'text-blue-700 dark:text-blue-400'
                                : 'text-green-700 dark:text-green-400'
                            }`}>
                              <div>By: {winningNumbersStatus.entry1_by_admin_email}</div>
                              <div>At: {new Date(winningNumbersStatus.entry1_timestamp).toLocaleString()}</div>
                            </div>
                          ) : (
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              Pending first admin entry
                            </div>
                          )}
                        </div>

                        {/* Second Entry */}
                        <div className={`p-3 rounded-lg border-2 ${
                          winningNumbersStatus.entry2_made 
                            ? winningNumbersStatus.entry2_by_admin_email === user?.email
                              ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-300 dark:border-blue-600'
                              : 'bg-green-100 dark:bg-green-800/30 border-green-300 dark:border-green-600'
                            : 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600'
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center">
                              {winningNumbersStatus.entry2_made ? (
                                <svg className="w-4 h-4 text-green-600 dark:text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              ) : (
                                <svg className="w-4 h-4 text-gray-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm0-2a6 6 0 100-12 6 6 0 000 12z" clipRule="evenodd" />
                                </svg>
                              )}
                              <span className={`text-sm font-medium ${
                                winningNumbersStatus.entry2_made 
                                  ? winningNumbersStatus.entry2_by_admin_email === user?.email
                                    ? 'text-blue-800 dark:text-blue-300'
                                    : 'text-green-800 dark:text-green-300'
                                  : 'text-gray-600 dark:text-gray-400'
                              }`}>
                                Second Entry
                              </span>
                            </div>
                            {winningNumbersStatus.entry2_made && winningNumbersStatus.entry2_by_admin_email === user?.email && (
                              <span className="text-xs bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 px-2 py-1 rounded-full font-medium">
                                You
                              </span>
                            )}
                          </div>
                          {winningNumbersStatus.entry2_made ? (
                            <div className={`text-xs ${
                              winningNumbersStatus.entry2_by_admin_email === user?.email
                                ? 'text-blue-700 dark:text-blue-400'
                                : 'text-green-700 dark:text-green-400'
                            }`}>
                              <div>By: {winningNumbersStatus.entry2_by_admin_email}</div>
                              <div>At: {new Date(winningNumbersStatus.entry2_timestamp).toLocaleString()}</div>
                            </div>
                          ) : (
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              Pending second admin entry
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Confirmation Details */}
                      {winningNumbersStatus.is_confirmed && winningNumbersStatus.confirmed_at && (
                        <div className="mt-4 p-3 bg-green-200 dark:bg-green-800/50 rounded-lg">
                          <div className="flex items-center">
                            <svg className="w-4 h-4 text-green-600 dark:text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <div className="text-sm text-green-800 dark:text-green-300">
                              <span className="font-medium">Confirmed at:</span> {new Date(winningNumbersStatus.confirmed_at).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-700">
                      <div className="flex items-center">
                        <svg className="w-4 h-4 text-blue-600 dark:text-blue-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        <div className="text-sm text-blue-800 dark:text-blue-300">
                          <span className="font-medium">Ready for winning numbers entry</span>
                          <p className="text-blue-700 dark:text-blue-400 mt-1">No previous entries found for this game. You can proceed with entering the winning numbers.</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Draw ID Display */}
              {selectedGame && selectedEndDate && (
                <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="text-center">
                    <span className="text-sm text-gray-500 dark:text-gray-400">Draw ID: </span>
                    <span className="text-lg font-semibold text-gray-900 dark:text-white">{selectedGame.public_id}</span>
                  </div>
                </div>
              )}
            </div>

          {/* Winning Numbers Entry Section */}
          <div className="p-6">
            <div className="mb-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Winning Numbers</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Enter the winning numbers in the boxes below
              </p>
            </div>

              <div className="grid grid-cols-1 gap-6">
                {/* Winning Numbers Input */}
                <div>
                  <div className="mb-2">
                    <label htmlFor="winning_numbers" className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                      Winning Numbers <span className="text-red-500">*</span>
                    </label>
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
                          disabled={!selectedGameId || !selectedEndDate}
                          className={`w-20 h-16 text-center text-xl font-bold border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                            errors.winning_numbers ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                          } ${!selectedGameId || !selectedEndDate ? "bg-gray-100 dark:bg-gray-600" : ""}`}
                        >
                          <option value="">--</option>
                          {Array.from({ length: selectedGame?.template?.number_range || 90 }, (_, i) => i + 1).map((num) => (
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
          <div className="px-6 py-5 bg-gray-50 dark:bg-gray-800/50">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                <span className="text-red-500">*</span> Required fields
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="px-5 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 font-medium transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedGame || !selectedEndDate || (selectedGame?.end_time ? !hasGameEnded(selectedGame.end_time) : false) || winningNumbersStatus?.is_confirmed || hasCurrentUserAlreadyEntered()}
                  className={`px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm ${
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
                    ) : winningNumbersStatus?.is_confirmed ? (
                      <>
                        <svg className="w-4 h-4 mr-2 inline" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Numbers Already Confirmed
                      </>
                    ) : hasCurrentUserAlreadyEntered() ? (
                      <>
                        <svg className="w-4 h-4 mr-2 inline" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        You Already Entered
                      </>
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
  );
};

export default EnterWinningNumbers;
