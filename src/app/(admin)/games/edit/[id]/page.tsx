"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { gameAPI, UpdateGamePayload, Game, handleAPIError } from "../../../../../lib/api";
import { PlusIcon } from "../../../../../icons";
// import { ChevronLeftIcon, PlusIcon } from "../../../../../icons";

const EditGame: React.FC = () => {
  const router = useRouter();
  const params = useParams();
  const gameId = parseInt(params.id as string);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [originalGame, setOriginalGame] = useState<Game | null>(null);
  const [formData, setFormData] = useState<UpdateGamePayload>({});

  const [payoutStructure, setPayoutStructure] = useState<
    { bet_type: string; payout_multiplier: number }[]
  >([]);

  // Fetch game data on component mount
  useEffect(() => {
    const fetchGame = async () => {
      try {
        setIsLoading(true);
        const game = await gameAPI.getGame(gameId);
        setOriginalGame(game);
        
        // Initialize form data with game data
        setFormData({
          name: game.name,
          description: game.template?.description || '',
          ticket_price: game.template?.ticket_price || 0,
          numbers_to_draw: game.template?.winning_numbers_count || 6,
          number_range: game.template?.number_range || 49,
          payout_structure: game.template?.payout_structure || {},
          is_active: game.is_active,
          is_template: !!game.template,
          end_time: game.end_time,
        });

        // Initialize payout structure array
        const payoutArray = Object.entries(game.template?.payout_structure || {}).map(([bet_type, config]: [string, { payout_multiplier: number }]) => ({
          bet_type,
          payout_multiplier: config.payout_multiplier,
        }));
        setPayoutStructure(payoutArray.length > 0 ? payoutArray : [{ bet_type: '', payout_multiplier: 0 }]);

      } catch (error) {
        setErrors({ 
          general: `Failed to load game: ${handleAPIError(error)}`
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (gameId && !isNaN(gameId)) {
      fetchGame();
    } else {
      setErrors({ general: 'Invalid game ID' });
      setIsLoading(false);
    }
  }, [gameId]);

  const handlePayoutChange = (index: number, field: 'bet_type' | 'payout_multiplier', value: string | number) => {
    const updated = [...payoutStructure];
    updated[index] = {
      ...updated[index],
      [field]: field === 'payout_multiplier' ? Number(value) : value
    };
    setPayoutStructure(updated);

    // Update formData payout_structure
    const payoutObj: Record<string, { payout_multiplier: number }> = {};
    updated.forEach(item => {
      if (item.bet_type && item.payout_multiplier) {
        payoutObj[item.bet_type] = { payout_multiplier: item.payout_multiplier };
      }
    });
    
    setFormData(prev => ({
      ...prev,
      payout_structure: payoutObj
    }));
  };

  const addPayoutStructure = () => {
    setPayoutStructure(prev => [...prev, { bet_type: '', payout_multiplier: 0 }]);
  };

  const removePayoutStructure = (index: number) => {
    setPayoutStructure(prev => prev.filter((_, i) => i !== index));
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name?.trim()) {
      newErrors.name = "Game name is required";
    }

    if (!formData.description?.trim()) {
      newErrors.description = "Game description is required";
    }

    if (formData.ticket_price !== undefined && formData.ticket_price <= 0) {
      newErrors.ticket_price = "Ticket price must be greater than 0";
    }

    if (formData.numbers_to_draw !== undefined && formData.numbers_to_draw <= 0) {
      newErrors.numbers_to_draw = "Numbers to draw must be greater than 0";
    }

    if (formData.number_range !== undefined && formData.number_range <= 0) {
      newErrors.number_range = "Number range must be greater than 0";
    }

    if (formData.numbers_to_draw && formData.number_range && formData.numbers_to_draw > formData.number_range) {
      newErrors.numbers_to_draw = "Numbers to draw cannot exceed number range";
    }

    if (formData.payout_structure && Object.keys(formData.payout_structure).length === 0) {
      newErrors.payout_structure = "At least one payout structure is required";
    }

    // Validate end time if provided
    if (formData.end_time) {
      const endTime = new Date(formData.end_time);
      const now = new Date();
      if (endTime <= now) {
        newErrors.end_time = "End time must be in the future";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({
        ...prev,
        [name]: checked
      }));
    } else if (type === "number") {
      setFormData(prev => ({
        ...prev,
        [name]: parseFloat(value) || 0
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setSuccessMessage('');

    try {
      const updatedGame = await gameAPI.updateGame(gameId, formData);
      setSuccessMessage(`Game "${updatedGame.name}" updated successfully!`);
      
      // Redirect to manage games after a delay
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!originalGame && errors.general) {
    return (
      <div className="p-6">
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
          <p className="text-red-600 dark:text-red-400">{errors.general}</p>
        </div>
        {/* <button
          onClick={() => router.push("/games/manage")}
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-500"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back to Games
        </button> */}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        {/* <button
          onClick={() => router.push("/games/manage")}
          className="mb-4 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back to Games
        </button> */}
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Edit Game: {originalGame?.name}
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Update the game settings and payout structure.
        </p>
        {originalGame && (
          <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Event Number: {originalGame.id} • Created: {originalGame.template?.created_at ? new Date(originalGame.template.created_at).toLocaleDateString() : 'N/A'}
          </div>
        )}
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
          <p className="text-green-600 dark:text-green-400">{successMessage}</p>
        </div>
      )}

      {errors.general && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
          <p className="text-red-600 dark:text-red-400">{errors.general}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Game Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Game Name *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name || ''}
              onChange={handleInputChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white ${
                errors.name ? "border-red-500" : "border-gray-300 dark:border-gray-600"
              }`}
              placeholder="Enter game name"
            />
            {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
          </div>

          {/* Ticket Price */}
          <div>
            <label htmlFor="ticket_price" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Ticket Price *
            </label>
            <input
              type="number"
              id="ticket_price"
              name="ticket_price"
              value={formData.ticket_price || ''}
              onChange={handleInputChange}
              step="0.01"
              min="0"
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white ${
                errors.ticket_price ? "border-red-500" : "border-gray-300 dark:border-gray-600"
              }`}
              placeholder="0.00"
            />
            {errors.ticket_price && <p className="mt-1 text-sm text-red-600">{errors.ticket_price}</p>}
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Description *
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description || ''}
            onChange={handleInputChange}
            rows={3}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white ${
              errors.description ? "border-red-500" : "border-gray-300 dark:border-gray-600"
            }`}
            placeholder="Enter game description"
          />
          {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Numbers to Draw */}
          <div>
            <label htmlFor="numbers_to_draw" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Numbers to Draw *
            </label>
            <input
              type="number"
              id="numbers_to_draw"
              name="numbers_to_draw"
              value={formData.numbers_to_draw || ''}
              onChange={handleInputChange}
              min="1"
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white ${
                errors.numbers_to_draw ? "border-red-500" : "border-gray-300 dark:border-gray-600"
              }`}
              placeholder="5"
            />
            {errors.numbers_to_draw && <p className="mt-1 text-sm text-red-600">{errors.numbers_to_draw}</p>}
          </div>

          {/* Number Range */}
          <div>
            <label htmlFor="number_range" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Number Range *
            </label>
            <input
              type="number"
              id="number_range"
              name="number_range"
              value={formData.number_range || ''}
              onChange={handleInputChange}
              min="1"
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white ${
                errors.number_range ? "border-red-500" : "border-gray-300 dark:border-gray-600"
              }`}
              placeholder="90"
            />
            {errors.number_range && <p className="mt-1 text-sm text-red-600">{errors.number_range}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* End Time */}
          <div>
            <label htmlFor="end_time" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Game End Time
            </label>
            <input
              type="datetime-local"
              id="end_time"
              name="end_time"
              value={formData.end_time ? new Date(formData.end_time).toISOString().slice(0, 16) : ''}
              onChange={(e) => {
                const value = e.target.value ? new Date(e.target.value).toISOString() : null;
                setFormData(prev => ({
                  ...prev,
                  end_time: value
                }));
                // Clear error when user changes value
                if (errors.end_time) {
                  setErrors(prev => ({
                    ...prev,
                    end_time: ""
                  }));
                }
              }}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white ${
                errors.end_time ? "border-red-500" : "border-gray-300 dark:border-gray-600"
              }`}
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Optional: Set when this game should automatically expire
            </p>
            {errors.end_time && <p className="mt-1 text-sm text-red-600">{errors.end_time}</p>}
          </div>
        </div>

        {/* Payout Structure */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-md p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Payout Structure</h3>
            <button
              type="button"
              onClick={addPayoutStructure}
              className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-500"
            >
              <PlusIcon className="h-4 w-4" />
              Add Payout
            </button>
          </div>

          <div className="space-y-3">
            {payoutStructure.map((payout, index) => (
              <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Bet Type</label>
                  <input
                    type="text"
                    value={payout.bet_type}
                    onChange={(e) => handlePayoutChange(index, 'bet_type', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., direct_5"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Payout Multiplier</label>
                  <input
                    type="number"
                    value={payout.payout_multiplier}
                    onChange={(e) => handlePayoutChange(index, 'payout_multiplier', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    min="0"
                  />
                </div>
                <div>
                  {payoutStructure.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePayoutStructure(index)}
                      className="px-3 py-2 text-sm text-red-600 hover:text-red-500 border border-red-300 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {errors.payout_structure && <p className="mt-1 text-sm text-red-600">{errors.payout_structure}</p>}
        </div>

        {/* Game Settings */}
        <div className="space-y-4">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="is_active"
              name="is_active"
              checked={formData.is_active || false}
              onChange={handleInputChange}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
              Game is active
            </label>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="is_template"
              name="is_template"
              checked={formData.is_template || false}
              onChange={handleInputChange}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="is_template" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
              Use as template
            </label>
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex items-center justify-end space-x-4">
          <button
            type="button"
            onClick={() => router.push("/games/manage")}
            className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className={`px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed ${
              isSubmitting ? "cursor-not-allowed" : ""
            }`}
          >
            {isSubmitting ? "Updating..." : "Update Game"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditGame;
