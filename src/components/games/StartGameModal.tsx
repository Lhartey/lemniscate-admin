"use client";
import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/modal';
import { gameAPI, templateAPI, StartGameFromTemplatePayload, GameTemplate, handleAPIError } from '../../lib/api';

interface StartGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGameStarted: () => void;
  selectedTemplateId?: number;
}

const StartGameModal: React.FC<StartGameModalProps> = ({
  isOpen,
  onClose,
  onGameStarted,
  selectedTemplateId
}) => {
  const [templates, setTemplates] = useState<GameTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [formData, setFormData] = useState({
    template_id: selectedTemplateId || 0,
    end_time: '',
    name: '',
    draw_id: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Fetch templates when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchTemplates();
    }
  }, [isOpen]);

  // Update template_id when selectedTemplateId prop changes
  useEffect(() => {
    if (selectedTemplateId) {
      setFormData(prev => ({
        ...prev,
        template_id: selectedTemplateId
      }));
    }
  }, [selectedTemplateId]);

  const fetchTemplates = async () => {
    try {
      setLoadingTemplates(true);
      const templatesData = await templateAPI.listTemplates();
      setTemplates(templatesData);
    } catch (err) {
      setError(`Failed to load templates: ${handleAPIError(err)}`);
    } finally {
      setLoadingTemplates(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'template_id' ? parseInt(value) || 0 : value
    }));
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload: StartGameFromTemplatePayload = {
        template_id: formData.template_id,
        end_time: formData.end_time,
        name: formData.name,
        draw_id: formData.draw_id
      };

      const newGame = await gameAPI.startGameFromTemplate(payload);
      
      // If there's a file selected, upload it
      if (selectedFile && newGame.id) {
        await gameAPI.uploadGameImage(newGame.id, selectedFile);
      }
      
      onGameStarted();
      onClose();
      
      // Reset form
      setFormData({
        template_id: selectedTemplateId || 0,
        end_time: '',
        name: '',
        draw_id: ''
      });
      setSelectedFile(null);
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setError('');
      setFormData({
        template_id: selectedTemplateId || 0,
        end_time: '',
        name: '',
        draw_id: ''
      });
      setSelectedFile(null);
      onClose();
    }
  };

  // Get current date and time for min value
  const getCurrentDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose}>
      <div className="p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Start New Game
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Start a new lottery game using the specified configuration
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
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
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="template_id" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Template <span className="text-red-500">*</span>
            </label>
            {loadingTemplates ? (
              <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400 mr-2"></div>
                <span className="text-gray-500 dark:text-gray-400">Loading templates...</span>
              </div>
            ) : (
              <select
                id="template_id"
                name="template_id"
                value={formData.template_id}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
              >
                <option value={0}>Select a template</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {/* {template.name} ({template.game_type}) - ₵{template.ticket_price} */}
                    {template.name} ({template.game_type})
                  </option>
                ))}
              </select>
            )}
            {formData.template_id > 0 && templates.length > 0 && (
              <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                {(() => {
                  const selectedTemplate = templates.find(t => t.id === formData.template_id);
                  if (!selectedTemplate) return null;
                  return (
                    <div className="text-sm">
                      <div className="font-medium text-blue-900 dark:text-blue-300 mb-1">
                        {selectedTemplate.name}
                      </div>
                      <div className="text-blue-700 dark:text-blue-400 text-xs mb-2">
                        {selectedTemplate.description}
                      </div>
                      <div className="flex gap-4 text-xs text-blue-600 dark:text-blue-300">
                        <span>Type: {selectedTemplate.game_type}</span>
                        <span>Price: ₵{selectedTemplate.ticket_price}</span>
                        <span>Numbers: {selectedTemplate.winning_numbers_count} from {selectedTemplate.number_range}</span>
                        <span>Payouts: {Object.keys(selectedTemplate.payout_structure).length} types</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Choose a template to use for the new game
            </p>
          </div>

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Game Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
              placeholder="Enter a name for this game"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Provide a unique name for this game instance
            </p>
          </div>

          <div>
            <label htmlFor="end_time" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              End Time <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              id="end_time"
              name="end_time"
              value={formData.end_time}
              onChange={handleInputChange}
              min={getCurrentDateTime()}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Select when the game should end
            </p>
          </div>

          <div>
            <label htmlFor="draw_id" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Draw ID <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="draw_id"
              name="draw_id"
              value={formData.draw_id}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
              placeholder="Enter unique draw ID"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              A unique identifier for this game draw
            </p>
          </div>

          <div>
            <label htmlFor="game_image" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Game Image (Optional)
            </label>
            <div className="space-y-2">
              <input
                type="file"
                id="game_image"
                name="game_image"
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
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Upload a custom image for this game (JPEG, PNG, WebP). Maximum size: 5MB.
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !formData.end_time || !formData.name || !formData.draw_id || formData.template_id === 0}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg font-medium transition-colors disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Starting Game...
                </>
              ) : (
                'Start Game'
              )}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default StartGameModal;
