"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { drawAPI, gameAPI, handleAPIError, Draw, Game } from "../../../../lib/api";
import { CheckCircleIcon } from "../../../../icons";

const EnterWinningNumbers: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const drawId = searchParams.get("drawId");
  
  const [selectedDraw, setSelectedDraw] = useState<Draw | null>(null);
  const [availableDraws, setAvailableDraws] = useState<Draw[]>([]);
  const [availableGames, setAvailableGames] = useState<Game[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingDraws, setIsLoadingDraws] = useState(false);
  const [isLoadingGames, setIsLoadingGames] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [successMessage, setSuccessMessage] = useState('');
  
  const [formData, setFormData] = useState({
    draw_id: drawId ? parseInt(drawId) : undefined,
    winning_numbers: ["", "", "", "", ""], // Changed to array of 5 empty strings
  });

  // Fetch available games on component mount
  useEffect(() => {
    const fetchGames = async () => {
      try {
        setIsLoadingGames(true);
        const games = await gameAPI.listGames({ is_active: true });
        setAvailableGames(games);
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      } finally {
        setIsLoadingGames(false);
      }
    };

    fetchGames();
  }, []);

  // Fetch draws when a game is selected
  useEffect(() => {
    const fetchDrawsForGame = async () => {
      if (!selectedGameId) return;
      
      try {
        setIsLoadingDraws(true);
        const draws = await drawAPI.listDrawsForGame(selectedGameId);
        // Filter to show only draws that haven't been completed and need winning numbers
        const pendingDraws = draws.filter(draw => !draw.is_completed);
        setAvailableDraws(pendingDraws);

        // If drawId is provided in URL, find and set the selected draw
        if (drawId) {
          const draw = pendingDraws.find(d => d.id === parseInt(drawId));
          if (draw) {
            setSelectedDraw(draw);
            setFormData(prev => ({ ...prev, draw_id: draw.id }));
          }
        }
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      } finally {
        setIsLoadingDraws(false);
      }
    };

    fetchDrawsForGame();
  }, [selectedGameId, drawId]);

  // If drawId is provided, fetch the specific draw details
  useEffect(() => {
    const fetchDrawDetails = async () => {
      if (!drawId) return;

      try {
        const draw = await drawAPI.getDrawDetails(parseInt(drawId));
        setSelectedDraw(draw);
        setSelectedGameId(draw.game_id);
        setFormData(prev => ({ ...prev, draw_id: draw.id }));
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      }
    };

    fetchDrawDetails();
  }, [drawId]);

  const handleGameChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gameId = parseInt(e.target.value);
    setSelectedGameId(gameId);
    setSelectedDraw(null);
    setAvailableDraws([]);
    setFormData(prev => ({
      ...prev,
      draw_id: undefined
    }));

    // Clear error when user selects a game
    if (errors.game_id) {
      setErrors(prev => ({
        ...prev,
        game_id: ""
      }));
    }
  };

  const handleDrawChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedDrawId = parseInt(e.target.value);
    const draw = availableDraws.find(d => d.id === selectedDrawId);
    
    setSelectedDraw(draw || null);
    setFormData(prev => ({
      ...prev,
      draw_id: selectedDrawId
    }));

    // Clear error when user selects a draw
    if (errors.draw_id) {
      setErrors(prev => ({
        ...prev,
        draw_id: ""
      }));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const index = parseInt(name.replace('winning_number_', ''));
    
    // Only allow numbers and limit to 2 digits
    if (value === '' || (/^\d{1,2}$/.test(value) && parseInt(value) >= 0)) {
      setFormData(prev => ({
        ...prev,
        winning_numbers: prev.winning_numbers.map((num, i) => i === index ? value : num)
      }));

      // Auto-focus next input when current is filled (and it's a 2-digit number or single digit followed by space/tab)
      if (value.length === 2 && index < 4) {
        const nextInput = document.querySelector(`input[name="winning_number_${index + 1}"]`) as HTMLInputElement;
        if (nextInput) {
          nextInput.focus();
        }
      }

      // Clear error when user starts typing
      if (errors.winning_numbers) {
        setErrors(prev => ({
          ...prev,
          winning_numbers: ""
        }));
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    // Handle backspace to move to previous input when current is empty
    if (e.key === 'Backspace' && formData.winning_numbers[index] === '' && index > 0) {
      const prevInput = document.querySelector(`input[name="winning_number_${index - 1}"]`) as HTMLInputElement;
      if (prevInput) {
        prevInput.focus();
      }
    }
    
    // Handle Enter key to move to next input
    if (e.key === 'Enter' && index < 4) {
      const nextInput = document.querySelector(`input[name="winning_number_${index + 1}"]`) as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
      }
    }
  };

  const validateWinningNumbers = (numbers: string, numbersRequired: number, numberRange: number): boolean => {
    const numbersArray = numbers.split(',').map(n => n.trim()).filter(n => n);
    
    // Check if we have the correct number of numbers
    if (numbersArray.length !== numbersRequired) {
      return false;
    }

    // Check if all numbers are valid integers within range
    for (const num of numbersArray) {
      const parsed = parseInt(num);
      if (isNaN(parsed) || parsed < 1 || parsed > numberRange) {
        return false;
      }
    }

    // Check for duplicates
    const uniqueNumbers = new Set(numbersArray);
    if (uniqueNumbers.size !== numbersArray.length) {
      return false;
    }

    return true;
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.draw_id) {
      newErrors.draw_id = "Please select a draw";
    }

    // Check if all boxes are filled
    const numbersArray = formData.winning_numbers.filter(num => num.trim() !== '');
    if (numbersArray.length === 0) {
      newErrors.winning_numbers = "Winning numbers are required";
    } else if (selectedDraw) {
      const numbersAsString = formData.winning_numbers.join(',');
      const isValid = validateWinningNumbers(
        numbersAsString,
        selectedDraw.game.numbers_to_draw,
        selectedDraw.game.number_range
      );
      
      if (!isValid) {
        newErrors.winning_numbers = `Please enter ${selectedDraw.game.numbers_to_draw} unique numbers between 1 and ${selectedDraw.game.number_range}`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !formData.draw_id) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setSuccessMessage('');

    try {
      // Convert array to comma-separated string and clean it
      const cleanedNumbers = formData.winning_numbers
        .filter(num => num.trim() !== '') // Remove empty values
        .map(num => num.trim()) // Trim whitespace
        .join(',');
      
      const updatedDraw = await drawAPI.enterWinningNumbers(formData.draw_id, {
        winning_numbers: cleanedNumbers,
      });
      
      if (updatedDraw.is_completed) {
        setSuccessMessage(`Winning numbers confirmed for draw "${updatedDraw.draw_identifier}"! Payouts are being processed.`);
      } else {
        setSuccessMessage(`First entry recorded for draw "${updatedDraw.draw_identifier}". Waiting for second admin confirmation.`);
      }
      
      // Reset form
      setFormData({
        draw_id: undefined,
        winning_numbers: ["", "", "", "", ""],
      });
      setSelectedDraw(null);
      setSelectedGameId(null);
      setAvailableDraws([]);
      
    } catch (error) {
      setErrors({ 
        general: handleAPIError(error)
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const generateSampleNumbers = () => {
    if (!selectedDraw) return;
    
    const numbers: number[] = [];
    const { numbers_to_draw, number_range } = selectedDraw.game;
    
    while (numbers.length < numbers_to_draw) {
      const num = Math.floor(Math.random() * number_range) + 1;
      if (!numbers.includes(num)) {
        numbers.push(num);
      }
    }
    
    const sortedNumbers = numbers.sort((a, b) => a - b);
    const numbersArray = ["", "", "", "", ""];
    
    // Fill the first 'numbers_to_draw' positions with the generated numbers
    for (let i = 0; i < Math.min(numbers_to_draw, 5); i++) {
      numbersArray[i] = sortedNumbers[i]?.toString() || "";
    }
    
    setFormData(prev => ({
      ...prev,
      winning_numbers: numbersArray
    }));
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
            Enter winning numbers for a lottery draw. Two admin entries are required for confirmation.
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
            
            {/* Draw Selection Section */}
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-5 h-5 text-blue-600 dark:text-blue-300" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Draw Selection</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Choose the game and draw for winning numbers entry</p>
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
                      disabled={!!drawId} // Disable if draw is pre-selected
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                        errors.game_id ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                      } ${drawId ? "bg-gray-100 dark:bg-gray-600" : ""}`}
                    >
                      <option value="">Choose a game...</option>
                      {availableGames.map((game) => (
                        <option key={game.id} value={game.id}>
                          {/* {game.name} - Ends: {game.end_time ? new Date(game.end_time).toLocaleDateString() : 'No end date'} */}
                          {game.name} 
                        </option>
                      ))}
                    </select>
                  )}
                  {errors.game_id && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.game_id}</p>}
                </div>

                {/* Draw Selection */}
                <div>
                  <label htmlFor="draw_id" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Select Draw <span className="text-red-500">*</span>
                  </label>
                  {isLoadingDraws ? (
                    <div className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-700">
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                        <span className="text-gray-500 dark:text-gray-400">Loading draws...</span>
                      </div>
                    </div>
                  ) : (
                    <select
                      id="draw_id"
                      name="draw_id"
                      value={formData.draw_id || ''}
                      onChange={handleDrawChange}
                      disabled={!selectedGameId || !!drawId} // Disable if no game selected or draw is pre-selected
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                        errors.draw_id ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                      } ${!selectedGameId || drawId ? "bg-gray-100 dark:bg-gray-600" : ""}`}
                    >
                      <option value="">
                        {!selectedGameId ? "Select a game first..." : availableDraws.length === 0 ? "No pending draws available" : "Choose a draw..."}
                      </option>
                      {availableDraws.map((draw) => (
                        <option key={draw.id} value={draw.id}>
                          {draw.draw_identifier} - {new Date(draw.draw_time).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                  )}
                  {errors.draw_id && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.draw_id}</p>}
                </div>
              </div>

              {/* Selected Draw Info */}
              {selectedDraw && (
                <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Selected Draw Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Draw Identifier:</span>
                      <p className="font-medium text-gray-900 dark:text-white">{selectedDraw.draw_identifier}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Draw Time:</span>
                      <p className="font-medium text-gray-900 dark:text-white">{new Date(selectedDraw.draw_time).toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Game:</span>
                      <p className="font-medium text-gray-900 dark:text-white">{selectedDraw.game.name}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Numbers Required:</span>
                      <p className="font-medium text-gray-900 dark:text-white">{selectedDraw.game.numbers_to_draw}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Number Range:</span>
                      <p className="font-medium text-gray-900 dark:text-white">1 - {selectedDraw.game.number_range}</p>
                    </div>
                    {/* <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">Status:</span>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {selectedDraw.winning_numbers_entry1 && !selectedDraw.winning_numbers_entry2 
                          ? "Awaiting second entry" 
                          : "Awaiting first entry"}
                      </p>
                    </div> */}
                  </div>
                </div>
              )}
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
                    {selectedDraw && (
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
                    {[0, 1, 2, 3, 4].map((index) => (
                      <div key={index} className="flex flex-col items-center">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Number {index + 1}
                        </label>
                        <input
                          type="text"
                          name={`winning_number_${index}`}
                          value={formData.winning_numbers[index]}
                          onChange={handleInputChange}
                          onKeyDown={(e) => handleKeyDown(e, index)}
                          disabled={!selectedDraw}
                          maxLength={2}
                          className={`w-16 h-16 text-center text-xl font-bold border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                            errors.winning_numbers ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                          } ${!selectedDraw ? "bg-gray-100 dark:bg-gray-600" : ""}`}
                          placeholder={!selectedDraw ? "" : `1-${selectedDraw.game.number_range}`}
                        />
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
                  
                  {selectedDraw && (
                    <div className="mt-4 text-center">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Required: {selectedDraw.game.numbers_to_draw} unique numbers between 1 and {selectedDraw.game.number_range}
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
                    disabled={isSubmitting || !selectedDraw}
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
