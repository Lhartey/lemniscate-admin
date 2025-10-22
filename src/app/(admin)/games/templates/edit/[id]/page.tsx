"use client";
import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { templateAPI, GameTemplate, CreateGameTemplatePayload, handleAPIError } from '../../../../../../lib/api';
import { PlusIcon, ChevronLeftIcon } from '../../../../../../icons';

interface PayoutStructure {
  [bet_type: string]: {
    payout_multiplier: number;
  };
}

const EditTemplate: React.FC = () => {
  const router = useRouter();
  const params = useParams();
  const templateId = parseInt(params.id as string);
  
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState('');
  const [template, setTemplate] = useState<GameTemplate | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Available payout types
  const PAYOUT_TYPES = [
    { value: 'direct_1', label: 'Direct 1' },
    { value: 'direct_2', label: 'Direct 2' }, 
    { value: 'direct_3', label: 'Direct 3' },
    { value: 'direct_4', label: 'Direct 4' },
    { value: 'direct_5', label: 'Direct 5' },
    { value: 'perm_2', label: 'Perm 2' },
    { value: 'perm_3', label: 'Perm 3' },
    { value: 'banker', label: 'Banker' }
  ];

  const [formData, setFormData] = useState<CreateGameTemplatePayload>({
    name: '',
    description: '',
    game_type: 'daily',
    ticket_price: 1,
    winning_numbers_count: 1,
    number_range: 90,
    payout_structure: {
      direct_1: {
        payout_multiplier: 40
      }
    },
    image_url: ''
  });

  const [payoutEntries, setPayoutEntries] = useState([
    { bet_type: 'direct_1', payout_multiplier: 40 }
  ]);

  // Load template data
  useEffect(() => {
    const fetchTemplate = async () => {
      try {
        setInitialLoading(true);
        const templateData = await templateAPI.getTemplate(templateId);
        setTemplate(templateData);
        
        // Convert template data to form data
        setFormData({
          name: templateData.name,
          description: templateData.description,
          game_type: templateData.game_type,
          ticket_price: templateData.ticket_price,
          winning_numbers_count: templateData.winning_numbers_count,
          number_range: templateData.number_range,
          payout_structure: templateData.payout_structure,
          image_url: templateData.image_url || ''
        });

        // Convert payout structure to entries
        const entries = Object.entries(templateData.payout_structure).map(([bet_type, config]) => ({
          bet_type,
          payout_multiplier: config.payout_multiplier
        }));
        setPayoutEntries(entries.length > 0 ? entries : [{ bet_type: 'direct_1', payout_multiplier: 40 }]);
        
        setError('');
      } catch (err) {
        setError(handleAPIError(err));
      } finally {
        setInitialLoading(false);
      }
    };

    if (templateId) {
      fetchTemplate();
    }
  }, [templateId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name === 'ticket_price' || name === 'winning_numbers_count' || name === 'number_range') {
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
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        setError('Please select a valid image file (JPEG, PNG, or WebP)');
        return;
      }
      
      // Validate file size (e.g., max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        setError('File size must be less than 5MB');
        return;
      }
      
      setSelectedFile(file);
      setError(''); // Clear any previous errors
    }
  };

  const handlePayoutChange = (index: number, field: 'bet_type' | 'payout_multiplier', value: string | number) => {
    const updatedPayouts = [...payoutEntries];
    updatedPayouts[index] = {
      ...updatedPayouts[index],
      [field]: field === 'payout_multiplier' ? parseFloat(value.toString()) || 0 : value
    };
    setPayoutEntries(updatedPayouts);

    // Update the payout_structure in formData
    const payoutStructure: PayoutStructure = {};
    updatedPayouts.forEach(entry => {
      if (entry.bet_type && entry.payout_multiplier > 0) {
        payoutStructure[entry.bet_type] = {
          payout_multiplier: entry.payout_multiplier
        };
      }
    });
    
    setFormData(prev => ({
      ...prev,
      payout_structure: payoutStructure
    }));
  };

  const addPayoutEntry = () => {
    const usedTypes = payoutEntries.map(entry => entry.bet_type);
    const availableTypes = PAYOUT_TYPES.filter(type => !usedTypes.includes(type.value));
    
    if (availableTypes.length > 0) {
      setPayoutEntries(prev => [...prev, { bet_type: availableTypes[0].value, payout_multiplier: 0 }]);
    }
  };

  const removePayoutEntry = (index: number) => {
    if (payoutEntries.length > 1) {
      const updatedPayouts = payoutEntries.filter((_, i) => i !== index);
      setPayoutEntries(updatedPayouts);
      
      // Update the payout_structure in formData
      const payoutStructure: PayoutStructure = {};
      updatedPayouts.forEach(entry => {
        if (entry.bet_type && entry.payout_multiplier > 0) {
          payoutStructure[entry.bet_type] = {
            payout_multiplier: entry.payout_multiplier
          };
        }
      });
      
      setFormData(prev => ({
        ...prev,
        payout_structure: payoutStructure
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.name.trim()) {
      setError('Template name is required');
      return;
    }
    if (!formData.description.trim()) {
      setError('Description is required');
      return;
    }
    if (formData.ticket_price <= 0) {
      setError('Ticket price must be greater than 0');
      return;
    }
    if (formData.winning_numbers_count <= 0) {
      setError('Winning numbers count must be greater than 0');
      return;
    }
    if (formData.number_range <= 0) {
      setError('Number range must be greater than 0');
      return;
    }
    if (Object.keys(formData.payout_structure).length === 0) {
      setError('At least one payout structure entry is required');
      return;
    }

    try {
      setLoading(true);
      await templateAPI.updateTemplate(templateId, formData);
      
      // If there's a file selected, upload it
      if (selectedFile) {
        await templateAPI.uploadTemplateImage(templateId, selectedFile);
      }
      
      router.push('/games/templates');
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Template Not Found</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">The template you&apos;re looking for doesn&apos;t exist.</p>
          <Link
            href="/games/templates"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Back to Templates
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-center gap-4">
        <Link
          href="/games/templates"
          className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Edit Template</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Update template: {template.name}
          </p>
        </div>
      </div>

      {/* Error Display */}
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

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Basic Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Template Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                placeholder="Enter template name"
                required
              />
            </div>

            <div>
              <label htmlFor="game_type" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Game Type *
              </label>
              <select
                id="game_type"
                name="game_type"
                value={formData.game_type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                required
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="special">Special</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Description *
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                placeholder="Enter template description"
                required
              />
            </div>

            <div>
              <label htmlFor="image" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Template Image
              </label>
              <div className="space-y-2">
                <input
                  type="file"
                  id="image"
                  name="image"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900 dark:file:text-blue-300"
                />
                {selectedFile && (
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <svg className="h-4 w-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}
                {formData.image_url && !selectedFile && (
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <svg className="h-4 w-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Current image: {formData.image_url}
                  </div>
                )}
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Upload a new image file (JPEG, PNG, WebP). Maximum size: 5MB. {selectedFile ? 'This will replace the current image.' : formData.image_url ? 'Leave empty to keep current image.' : ''}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Game Configuration */}
        {/* <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Game Configuration</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label htmlFor="ticket_price" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Ticket Price (₵) *
              </label>
              <input
                type="number"
                id="ticket_price"
                name="ticket_price"
                value={formData.ticket_price}
                onChange={handleInputChange}
                min="0.01"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                required
              />
            </div>

            <div>
              <label htmlFor="winning_numbers_count" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Winning Numbers Count *
              </label>
              <input
                type="number"
                id="winning_numbers_count"
                name="winning_numbers_count"
                value={formData.winning_numbers_count}
                onChange={handleInputChange}
                min="1"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                required
              />
            </div>

            <div>
              <label htmlFor="number_range" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Number Range (1 to N) *
              </label>
              <input
                type="number"
                id="number_range"
                name="number_range"
                value={formData.number_range}
                onChange={handleInputChange}
                min="2"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                required
              />
            </div>
          </div>
        </div> */}

        {/* Payout Structure */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Payout Structure</h2>
            <button
              type="button"
              onClick={addPayoutEntry}
              disabled={payoutEntries.length >= PAYOUT_TYPES.length}
              className="inline-flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-md text-sm font-medium transition-colors"
            >
              <PlusIcon className="h-4 w-4" />
              Add Payout
            </button>
          </div>

          <div className="space-y-4">
            {payoutEntries.map((entry, index) => (
              <div key={index} className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Bet Type
                  </label>
                  <select
                    value={entry.bet_type}
                    onChange={(e) => handlePayoutChange(index, 'bet_type', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white transition-colors"
                  >
                    <option value="">Select bet type...</option>
                    {PAYOUT_TYPES.map(type => {
                      const isUsedByOthers = payoutEntries.some((e, i) => i !== index && e.bet_type === type.value);
                      return (
                        <option 
                          key={type.value} 
                          value={type.value}
                          disabled={isUsedByOthers}
                        >
                          {type.label}
                        </option>
                      );
                    })}
                  </select>
                </div>
                
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Payout Multiplier
                  </label>
                  <input
                    type="number"
                    value={entry.payout_multiplier}
                    onChange={(e) => handlePayoutChange(index, 'payout_multiplier', e.target.value)}
                    min="0"
                    step="0.1"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white transition-colors"
                    placeholder="40"
                  />
                </div>

                {payoutEntries.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePayoutEntry(index)}
                    className="mt-6 p-2 text-red-600 hover:text-red-800 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  >
                    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex items-center justify-end gap-4">
          <Link
            href="/games/templates"
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg font-medium transition-colors disabled:cursor-not-allowed"
          >
            {loading && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            )}
            {loading ? 'Updating...' : 'Update Template'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditTemplate;
