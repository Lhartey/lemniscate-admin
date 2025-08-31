"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { gameAPI, CreateGamePayload, handleAPIError } from "../../../../lib/api";
import { PlusIcon } from "../../../../icons";
// import { ChevronLeftIcon, PlusIcon } from "../../../../icons";

const CreateGame: React.FC = () => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState<CreateGamePayload>({
    name: "",
    description: "",
    ticket_price: 5.0,
    numbers_to_draw: 5,
    number_range: 90,
    payout_structure: {
      direct_5: { payout_multiplier: 1000 }
    },
    is_active: false,
    is_template: false,
    end_time: null,
  });

  const [payoutStructure, setPayoutStructure] = useState([
    { bet_type: 'direct_5', payout_multiplier: 1000, isCustom: false }
  ]);

  // Predefined bet types
  const predefinedBetTypes = [
    'direct_1',
    'direct_2', 
    'direct_3',
    'direct_4',
    'direct_5',
    'Permutation_2',
    'Permutation_3'
  ];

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

  const handleBetTypeSelection = (index: number, selectedValue: string) => {
    const updated = [...payoutStructure];
    
    if (selectedValue === 'custom') {
      updated[index] = {
        ...updated[index],
        bet_type: '',
        isCustom: true
      };
    } else {
      updated[index] = {
        ...updated[index],
        bet_type: selectedValue,
        isCustom: false
      };
    }
    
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
    setPayoutStructure(prev => [...prev, { bet_type: '', payout_multiplier: 0, isCustom: false }]);
  };

  const removePayoutStructure = (index: number) => {
    setPayoutStructure(prev => prev.filter((_, i) => i !== index));
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = "Game name is required";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Game description is required";
    }

    if (formData.ticket_price <= 0) {
      newErrors.ticket_price = "Ticket price must be greater than 0";
    }

    if (formData.numbers_to_draw <= 0) {
      newErrors.numbers_to_draw = "Numbers to draw must be greater than 0";
    }

    if (formData.number_range <= 0) {
      newErrors.number_range = "Number range must be greater than 0";
    }

    if (formData.numbers_to_draw > formData.number_range) {
      newErrors.numbers_to_draw = "Numbers to draw cannot exceed number range";
    }

    if (Object.keys(formData.payout_structure).length === 0) {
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
      const newGame = await gameAPI.createGame(formData);
      setSuccessMessage(`Game "${newGame.name}" created successfully!`);
      
      // Reset form
      setFormData({
        name: "",
        description: "",
        ticket_price: 5.0,
        numbers_to_draw: 5,
        number_range: 90,
        payout_structure: {
          direct_5: { payout_multiplier: 1000 }
        },
        is_active: false,
        is_template: false,
      });
      setPayoutStructure([{ bet_type: 'direct_5', payout_multiplier: 1000, isCustom: false }]);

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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Create New Game</h1>
          <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
            Set up a new lottery game with custom settings and payout structure.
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
            
            {/* Basic Information Section */}
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-5 h-5 text-blue-600 dark:text-blue-300" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Basic Information</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Enter the core details for your lottery game</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Game Name */}
                <div className="lg:col-span-1">
                  <label htmlFor="name" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Game Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                      errors.name ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                    }`}
                    placeholder="e.g., Evening Jackpot"
                  />
                  {errors.name && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.name}</p>}
                </div>

                {/* Ticket Price */}
                <div className="lg:col-span-1">
                  <label htmlFor="ticket_price" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Ticket Price <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-400">₵</span>
                    <input
                      type="number"
                      id="ticket_price"
                      name="ticket_price"
                      value={formData.ticket_price}
                      onChange={handleInputChange}
                      step="0.01"
                      min="0"
                      className={`w-full pl-8 pr-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                        errors.ticket_price ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                      }`}
                      placeholder="5.00"
                    />
                  </div>
                  {errors.ticket_price && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.ticket_price}</p>}
                </div>

                {/* Description - Full Width */}
                <div className="lg:col-span-2">
                  <label htmlFor="description" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={4}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white resize-none ${
                      errors.description ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                    }`}
                    placeholder="Describe your lottery game, rules, and what makes it exciting..."
                  />
                  {errors.description && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.description}</p>}
                </div>
              </div>
            </div>

            {/* Game Configuration Section */}
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-5 h-5 text-purple-600 dark:text-purple-300" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Game Configuration</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Set up the number selection parameters</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Numbers to Draw */}
                <div>
                  <label htmlFor="numbers_to_draw" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Numbers to Draw <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    id="numbers_to_draw"
                    name="numbers_to_draw"
                    value={formData.numbers_to_draw}
                    onChange={handleInputChange}
                    min="1"
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                      errors.numbers_to_draw ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                    }`}
                    placeholder="5"
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">How many numbers will be drawn?</p>
                  {errors.numbers_to_draw && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.numbers_to_draw}</p>}
                </div>

                {/* Number Range */}
                <div>
                  <label htmlFor="number_range" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Number Range <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    id="number_range"
                    name="number_range"
                    value={formData.number_range}
                    onChange={handleInputChange}
                    min="1"
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                      errors.number_range ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                    }`}
                    placeholder="90"
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Numbers will be selected from 1 to this value</p>
                  {errors.number_range && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.number_range}</p>}
                </div>
              </div>

              {/* Game End Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div>
                  <label htmlFor="end_time" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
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
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:bg-gray-700 dark:text-white ${
                      errors.end_time ? "border-red-300 focus:border-red-500" : "border-gray-200 dark:border-gray-600 focus:border-blue-500"
                    }`}
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Optional: Set when this game should automatically expire
                  </p>
                  {errors.end_time && <p className="mt-2 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.end_time}</p>}
                </div>
              </div>
            </div>



            {/* Payout Structure Section */}
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-5 h-5 text-green-600 dark:text-green-300" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Payout Structure</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Define winning combinations and their rewards</p>
                </div>
                <button
                  type="button"
                  onClick={addPayoutStructure}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors duration-200"
                >
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Add Payout
                </button>
              </div>

              <div className="space-y-4">
                {payoutStructure.map((payout, index) => (
                  <div key={index} className="bg-gray-50 dark:bg-gray-700 rounded-xl p-6 border border-gray-200 dark:border-gray-600">
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-end">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                          Bet Type
                        </label>
                        <div className="space-y-2">
                          <select
                            value={payout.isCustom ? 'custom' : payout.bet_type}
                            onChange={(e) => handleBetTypeSelection(index, e.target.value)}
                            className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white transition-colors"
                          >
                            <option value="">Select bet type...</option>
                            {predefinedBetTypes.map((betType) => (
                              <option key={betType} value={betType}>
                                {betType}
                              </option>
                            ))}
                            <option value="custom">Custom (Enter manually)</option>
                          </select>
                          {payout.isCustom && (
                            <input
                              type="text"
                              value={payout.bet_type}
                              onChange={(e) => handlePayoutChange(index, 'bet_type', e.target.value)}
                              className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white transition-colors"
                              placeholder="Enter custom bet type..."
                            />
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                          Payout Multiplier
                        </label>
                        <input
                          type="number"
                          value={payout.payout_multiplier}
                          onChange={(e) => handlePayoutChange(index, 'payout_multiplier', e.target.value)}
                          className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white transition-colors"
                          min="0"
                          placeholder="1000"
                        />
                      </div>
                      <div className="flex justify-end">
                        {payoutStructure.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removePayoutStructure(index)}
                            className="px-4 py-3 text-sm text-red-600 hover:text-white hover:bg-red-600 border-2 border-red-300 hover:border-red-600 rounded-lg transition-all duration-200 font-medium"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {errors.payout_structure && <p className="mt-3 text-sm text-red-600 flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>{errors.payout_structure}</p>}
            </div>

            {/* Game Settings Section */}
            <div className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-300" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Game Settings</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Configure game activation and template options</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="is_active"
                      name="is_active"
                      checked={formData.is_active}
                      onChange={handleInputChange}
                      className="h-5 w-5 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <div className="ml-4">
                      <label htmlFor="is_active" className="text-sm font-semibold text-gray-900 dark:text-white">
                        Activate Game Immediately
                      </label>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        Players can start purchasing tickets right away
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="is_template"
                      name="is_template"
                      checked={formData.is_template}
                      onChange={handleInputChange}
                      className="h-5 w-5 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                    />
                    <div className="ml-4">
                      <label htmlFor="is_template" className="text-sm font-semibold text-gray-900 dark:text-white">
                        Save as Template
                      </label>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        Reuse this configuration for future games
                      </p>
                    </div>
                  </div>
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
                        Creating Game...
                      </div>
                    ) : (
                      "Create Game"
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

export default CreateGame;
