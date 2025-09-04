"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { gameAPI, templateAPI, handleAPIError, Game, GameTemplate } from "../../../../lib/api";
import { CheckCircleIcon } from "../../../../icons";

const EnterWinningNumbers: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const gameId = searchParams.get("gameId");
  
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [availableTemplates, setAvailableTemplates] = useState<GameTemplate[]>([]);
  const [availableGames, setAvailableGames] = useState<Game[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [winningNumbers, setWinningNumbers] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [isLoadingGames, setIsLoadingGames] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [successMessage, setSuccessMessage] = useState('');

  // Fetch available templates on component mount
  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        setIsLoadingTemplates(true);
        const templates = await templateAPI.listTemplates();
        setAvailableTemplates(templates);
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      } finally {
        setIsLoadingTemplates(false);
      }
    };

    fetchTemplates();
  }, []);

  // Fetch games when a template is selected
  useEffect(() => {
    const fetchGamesForTemplate = async () => {
      if (!selectedTemplateId) return;
      
      try {
        setIsLoadingGames(true);
        const games = await gameAPI.getGamesByTemplate(selectedTemplateId);
        // Filter to show only active games
        const activeGames = games.filter((game: Game) => game.is_active);
        setAvailableGames(activeGames);
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      } finally {
        setIsLoadingGames(false);
      }
    };

    fetchGamesForTemplate();
  }, [selectedTemplateId]);

  // If gameId is provided, fetch the specific game details
  useEffect(() => {
    const fetchGameDetails = async () => {
      if (!gameId) return;

      try {
        const game = await gameAPI.getGameById(parseInt(gameId));
        setSelectedGame(game);
        setSelectedGameId(game.id);
        setSelectedTemplateId(game.template?.id || null);
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      }
    };

    fetchGameDetails();
  }, [gameId]);

  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const templateId = parseInt(e.target.value);
    setSelectedTemplateId(templateId);
    setSelectedGameId(null);
    setSelectedGame(null);
    setAvailableGames([]);

    // Clear error when user selects a template
    if (errors.template_id) {
      setErrors(prev => ({
        ...prev,
        template_id: ""
      }));
    }
  };

  const handleGameChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gameId = parseInt(e.target.value);
    setSelectedGameId(gameId);
    
    // Find the selected game from available games
    const game = availableGames.find(g => g.id === gameId);
    setSelectedGame(game || null);

    // Clear error when user selects a game
    if (errors.game_id) {
      setErrors(prev => ({
        ...prev,
        game_id: ""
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

    if (!selectedTemplateId) {
      newErrors.template_id = "Please select a template";
    }

    if (!selectedGameId) {
      newErrors.game_id = "Please select a game";
    }

    if (!selectedGame) {
      newErrors.game_id = "No game available for selection";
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
      setSelectedTemplateId(null);
      setSelectedGameId(null);
      setAvailableGames([]);
      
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
            Enter winning numbers for a lottery game. Select a template and game date to get started.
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
                  <p className="text-sm text-gray-500 dark:text-gray-400">Choose the template and game date for winning numbers entry</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Template Selection */}
                <div>
                  <label htmlFor="template_id" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Game Template <span className="text-red-500">*</span>
                  </label>
                  {isLoadingTemplates ? (
                    <div className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-700">
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                        <span className="text-gray-500 dark:text-gray-400">Loading templates...</span>
                      </div>
                    </div>
                  ) : (
                    <select
                      id="template_id"
                      name="template_id"
                      value={selectedTemplateId || ''}
                      onChange={handleTemplateChange}
                      disabled={!!gameId} // Disable if game is pre-selected
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                        errors.template_id ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                      } ${gameId ? "bg-gray-100 dark:bg-gray-600" : ""}`}
                    >
                      <option value="">Choose a template...</option>
                      {availableTemplates.map((template) => (
                        <option key={template.id} value={template.id}>
                          {template.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {errors.template_id && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.template_id}</p>}
                </div>

                {/* Game Selection (Show dates only) */}
                <div>
                  <label htmlFor="game_id" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Game Date <span className="text-red-500">*</span>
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
                      disabled={!selectedTemplateId || !!gameId} // Disable if no template selected or game is pre-selected
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                        errors.game_id ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                      } ${!selectedTemplateId || gameId ? "bg-gray-100 dark:bg-gray-600" : ""}`}
                    >
                      <option value="">
                        {!selectedTemplateId ? "Select a template first..." : availableGames.length === 0 ? "No games available" : "Choose a game date..."}
                      </option>
                      {availableGames.map((game) => (
                        <option key={game.id} value={game.id}>
                          {/* {game.end_time ? new Date(game.end_time).toLocaleDateString() : 'No end date'} - {game.name} */}
                          {game.end_time && new Date(game.end_time).toLocaleDateString() }
                        </option>
                      ))}
                    </select>
                  )}
                  {errors.game_id && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.game_id}</p>}
                </div>
              </div>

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
                    disabled={isSubmitting || !selectedGame}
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
