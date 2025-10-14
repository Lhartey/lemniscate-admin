"use client";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { GameConfiguration } from "@/lib/api";
import DatePicker from "@/components/form/date-picker";

interface WinningNumbersResult {
  id: number;
  public_id: string;
  end_time: string;
  winning_numbers: number[];
}

export default function WinningNumbersPage() {
  const [gameConfigurations, setGameConfigurations] = useState<GameConfiguration[]>([]);
  const [selectedConfigId, setSelectedConfigId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [winningResult, setWinningResult] = useState<WinningNumbersResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configurationsLoading, setConfigurationsLoading] = useState(true);

  // Load game configurations on mount
  useEffect(() => {
    const fetchGameConfigurations = async () => {
      try {
        setConfigurationsLoading(true);
        const response = await axios.get<GameConfiguration[]>('/api/public/game-configurations', {
          params: {
            skip: 0,
            limit: 100,
          },
        });
        setGameConfigurations(response.data);
      } catch (err) {
        console.error('Error fetching game configurations:', err);
        setError('Failed to load game configurations');
      } finally {
        setConfigurationsLoading(false);
      }
    };

    fetchGameConfigurations();
  }, []);

  const handleSearch = async () => {
    if (!selectedConfigId) {
      setError('Please select a game configuration');
      return;
    }
    if (!selectedDate) {
      setError('Please select a date');
      return;
    }

    // Find the selected configuration to get its template_id
    const selectedConfig = gameConfigurations.find(config => config.id === selectedConfigId);
    if (!selectedConfig) {
      setError('Selected game configuration not found');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setWinningResult(null);

      const response = await axios.get<WinningNumbersResult>('/api/public/result', {
        params: {
          template_id: selectedConfig.template_id,
          date: selectedDate,
        },
      });

      setWinningResult(response.data);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail || 'Failed to fetch winning numbers');
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Winning Numbers
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          View winning numbers for specific game instances by date
        </p>
      </div>

      {/* Search Form */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Game Configuration Selection */}
            <div>
              <label
                htmlFor="config"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Select Game Configuration
              </label>
              {configurationsLoading ? (
                <div className="animate-pulse bg-gray-200 dark:bg-gray-700 h-10 rounded-md"></div>
              ) : (
                <select
                  id="config"
                  value={selectedConfigId || ''}
                  onChange={(e) => setSelectedConfigId(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">-- Select a game configuration --</option>
                  {gameConfigurations.map((config) => (
                    <option key={config.id} value={config.id}>
                      {config.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Date Selection */}
            <div>
              <DatePicker
                id="winning-numbers-date"
                label="Select Date"
                placeholder="Select a date"
                mode="single"
                onChange={(selectedDates) => {
                  if (selectedDates.length > 0) {
                    const date = selectedDates[0];
                    const formattedDate = date.toISOString().split('T')[0];
                    setSelectedDate(formattedDate);
                  }
                }}
              />
            </div>
          </div>

          {/* Search Button */}
          <div className="flex justify-end">
            <button
              onClick={handleSearch}
              disabled={loading || !selectedConfigId || !selectedDate}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center">
            <svg
              className="w-5 h-5 text-red-400 mr-3"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
          </div>
        </div>
      )}

      {/* Winning Numbers Result */}
      {winningResult && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Winning Numbers Result
          </h2>

          <div className="space-y-4">
            {/* Game Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Game Configuration</p>
                <p className="text-lg font-medium text-gray-900 dark:text-white">
                  {gameConfigurations.find(c => c.id === selectedConfigId)?.name || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Game ID</p>
                <p className="text-lg font-medium text-gray-900 dark:text-white">
                  {winningResult.public_id}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Draw End Time</p>
                <p className="text-lg font-medium text-gray-900 dark:text-white">
                  {formatDate(winningResult.end_time)}
                </p>
              </div>
            </div>

            {/* Winning Numbers Display */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                Winning Numbers
              </h3>
              <div className="flex flex-wrap gap-3">
                {winningResult.winning_numbers.map((number, index) => (
                  <div
                    key={index}
                    className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center shadow-lg"
                  >
                    <span className="text-2xl font-bold text-white">{number}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && !winningResult && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-12 text-center">
          <svg
            className="w-16 h-16 text-gray-400 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
            />
          </svg>
          <p className="text-gray-500 dark:text-gray-400">
            Select a game configuration and date to view winning numbers
          </p>
        </div>
      )}
    </div>
  );
}
