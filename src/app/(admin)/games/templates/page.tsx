"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { templateAPI, GameTemplate, gameAPI, StartGameFromTemplatePayload, handleAPIError } from '../../../../lib/api';
import { PencilIcon, TrashBinIcon, PlusIcon, EyeIcon } from '../../../../icons';
import { Modal } from '../../../../components/ui/modal';

const ManageTemplates: React.FC = () => {
  const router = useRouter();
  const [templates, setTemplates] = useState<GameTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGameType, setFilterGameType] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  
  // Start Game Modal state
  const [showStartGameModal, setShowStartGameModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<GameTemplate | null>(null);
  const [startingGame, setStartingGame] = useState(false);
  const [startGameData, setStartGameData] = useState({
    end_time: '',
    name: '',
    draw_id: ''
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const fetchTemplates = React.useCallback(async () => {
    try {
      setLoading(true);
      const templatesData = await templateAPI.listTemplates();
      setTemplates(templatesData);
      setError('');
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const handleDeleteTemplate = async (templateId: number, templateName: string) => {
    if (!confirm(`Are you sure you want to delete the template "${templateName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setDeletingId(templateId);
      await templateAPI.deleteTemplate(templateId);
      setTemplates(prev => prev.filter(template => template.id !== templateId));
      
      // Show success message
      setError('');
      alert(`Template "${templateName}" deleted successfully`);
    } catch (err) {
      setError(`Failed to delete template: ${handleAPIError(err)}`);
    } finally {
      setDeletingId(null);
    }
  };

  const handleStartGameClick = (template: GameTemplate) => {
    setSelectedTemplate(template);
    setShowStartGameModal(true);
    // Reset form data
    setStartGameData({
      end_time: '',
      name: '',
      draw_id: ''
    });
    setSelectedFile(null);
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

  const handleStartGameSubmit = async () => {
    if (!selectedTemplate) return;
    
    if (!startGameData.end_time || !startGameData.name) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setStartingGame(true);
      setError('');
      
      const payload: StartGameFromTemplatePayload = {
        template_id: selectedTemplate.id,
        end_time: startGameData.end_time,
        name: startGameData.name,
        draw_id: startGameData.draw_id
      };

      const newGame = await gameAPI.startGameFromTemplate(payload);
      
      // If there's a file selected, upload it
      if (selectedFile && newGame.id) {
        await gameAPI.uploadGameImage(newGame.id, selectedFile);
      }
      
      // Close modal and show success
      setShowStartGameModal(false);
      setSelectedTemplate(null);
      alert(`Game "${newGame.name}" started successfully from template "${selectedTemplate.name}"`);
      
      // Optionally redirect to manage games
      router.push('/games/manage');
    } catch (err) {
      setError(`Failed to start game: ${handleAPIError(err)}`);
    } finally {
      setStartingGame(false);
    }
  };

  const closeStartGameModal = () => {
    setShowStartGameModal(false);
    setSelectedTemplate(null);
    setStartGameData({
      end_time: '',
      name: '',
      draw_id: ''
    });
    setSelectedFile(null);
    setError('');
  };

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGameType = filterGameType === 'all' || template.game_type === filterGameType;
    
    return matchesSearch && matchesGameType;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getGameTypeBadgeColor = (gameType: string) => {
    switch (gameType) {
      case 'daily':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'weekly':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'monthly':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
      case 'special':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  if (loading && templates.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Game Templates</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Create and manage game templates for quick game setup
          </p>
        </div>
        <Link
          href="/games/templates/create"
          className="mt-4 sm:mt-0 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium"
        >
          <PlusIcon className="h-4 w-4" />
          Create Template
        </Link>
      </div>

      {/* Summary Stats */}
      {templates.length > 0 && (
        <div className="mb-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100 dark:bg-blue-900/20">
                <PlusIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{templates.length}</div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Templates</div>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100 dark:bg-green-900/20">
                <EyeIcon className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">{templates.filter(t => t.game_type === 'daily').length}</div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Daily Templates</div>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-purple-100 dark:bg-purple-900/20">
                <EyeIcon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{templates.filter(t => t.game_type === 'weekly').length}</div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Weekly Templates</div>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-orange-100 dark:bg-orange-900/20">
                <EyeIcon className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="ml-4">
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{templates.filter(t => t.game_type === 'special').length}</div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Special Templates</div>
              </div>
            </div>
          </div>
        </div>
      )}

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

      {/* Filters and Search */}
      <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
        <div className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="search" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Search Templates
              </label>
              <input
                type="text"
                id="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                placeholder="Search by name or description..."
              />
            </div>

            <div>
              <label htmlFor="filterGameType" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Game Type Filter
              </label>
              <select
                id="filterGameType"
                value={filterGameType}
                onChange={(e) => setFilterGameType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
              >
                <option value="all">All Types</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="special">Special</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={fetchTemplates}
                disabled={loading}
                className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                    Loading...
                  </span>
                ) : (
                  'Refresh'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Templates Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 overflow-hidden">
        {filteredTemplates.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
              <PlusIcon className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              {searchTerm || filterGameType !== 'all' ? 'No templates found' : 'No templates yet'}
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              {searchTerm || filterGameType !== 'all'
                ? 'No templates match your current search and filter criteria.' 
                : 'Get started by creating your first game template.'
              }
            </p>
            {!searchTerm && filterGameType === 'all' && (
              <Link
                href="/games/templates/create"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                <PlusIcon className="h-4 w-4" />
                Create Your First Template
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Template Details
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Image
                  </th>
                  {/* <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Game Configuration
                  </th> */}
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Payouts
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredTemplates.map((template) => (
                  <tr key={template.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-6 py-4">
                      <div className="max-w-xs">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="text-sm font-semibold text-gray-900 dark:text-white">
                            {template.name}
                          </div>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getGameTypeBadgeColor(template.game_type)}`}>
                            {template.game_type}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 overflow-hidden">
                          <div className="line-clamp-2" style={{
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}>
                            {template.description}
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-500 mt-2 space-x-4">
                          <span>ID: {template.id}</span>
                          <span>Price: ₵{template.ticket_price}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600">
                        {template.image_url ? (
                          <img
                            src={`${process.env.NEXT_PUBLIC_API_URL}${template.image_url}`}
                            alt={template.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                              target.parentElement!.innerHTML = `
                                <div class="w-full h-full flex items-center justify-center">
                                  <svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                  </svg>
                                </div>
                              `;
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </td>
                    {/* <td className="px-6 py-4">
                      <div className="text-sm space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Winning Numbers:</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {template.winning_numbers_count}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Range:</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            1-{template.number_range}
                          </span>
                        </div>
                      </div>
                    </td> */}
                    <td className="px-6 py-4">
                      <div className="text-sm space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Payout Types:</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {Object.keys(template.payout_structure).length}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-500">
                          {Object.entries(template.payout_structure).slice(0, 3).map(([type, config]) => (
                            <div key={type}>
                              {type}: {config.payout_multiplier}x
                            </div>
                          ))}
                          {Object.keys(template.payout_structure).length > 3 && (
                            <span className="text-gray-500 dark:text-gray-400">
                              {' '}
                              +{Object.keys(template.payout_structure).length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {formatDate(template.created_at)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {/* Edit Button */}
                        <div className="group relative">
                          <button
                            onClick={() => router.push(`/games/templates/edit/${template.id}`)}
                            className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                          >
                            <PencilIcon className="h-5 w-5" />
                          </button>
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                            Edit Template
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </div>

                        {/* Delete Button */}
                        <div className="group relative">
                          <button
                            onClick={() => handleDeleteTemplate(template.id, template.name)}
                            disabled={deletingId === template.id}
                            className={`p-2 rounded-lg transition-colors ${
                              deletingId === template.id
                                ? 'text-gray-400 cursor-not-allowed'
                                : 'text-red-600 hover:text-red-800 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20'
                            }`}
                          >
                            {deletingId === template.id ? (
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400"></div>
                            ) : (
                              <TrashBinIcon className="h-5 w-5" />
                            )}
                          </button>
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                            {deletingId === template.id ? 'Deleting...' : 'Delete Template'}
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </div>

                        {/* Start Game Button */}
                        <div className="group relative">
                          <button
                            onClick={() => handleStartGameClick(template)}
                            className="p-2 text-green-600 hover:text-green-800 hover:bg-green-50 dark:text-green-400 dark:hover:text-green-300 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                          >
                            <PlusIcon className="h-5 w-5" />
                          </button>
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                            Start Game
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Start Game Modal */}
      <Modal 
        isOpen={showStartGameModal && selectedTemplate !== null} 
        onClose={closeStartGameModal}
        className="max-w-md"
      >
        <div className="p-6">
          {/* Modal Header */}
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Start Game from Template
            </h3>
          </div>

          {/* Template Info */}
          {selectedTemplate && (
            <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                Template: {selectedTemplate.name}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                {selectedTemplate.description}
              </div>
              {/* <div className="flex gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                <span>Type: {selectedTemplate.game_type}</span>
                <span>Price: ₵{selectedTemplate.ticket_price}</span>
                <span>Numbers: {selectedTemplate.winning_numbers_count}</span>
              </div> */}
            </div>
          )}

          {/* Form */}
          <div className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Game Name *
              </label>
              <input
                type="text"
                id="name"
                value={startGameData.name}
                onChange={(e) => setStartGameData(prev => ({ ...prev, name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                placeholder="Enter a name for this game"
                required
              />
            </div>

            <div>
              <label htmlFor="draw_id" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Draw ID (Optional)
              </label>
              <input
                type="text"
                id="draw_id"
                value={startGameData.draw_id}
                onChange={(e) => setStartGameData(prev => ({ ...prev, draw_id: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                placeholder="Enter draw identifier (optional)"
              />
            </div>

            <div>
              <label htmlFor="end_time" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                End Time *
              </label>
              <input
                type="datetime-local"
                id="end_time"
                value={startGameData.end_time}
                onChange={(e) => setStartGameData(prev => ({ ...prev, end_time: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                required
              />
            </div>

            <div>
              <label htmlFor="game_image" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Game Image (Optional)
              </label>
              <div className="space-y-2">
                <input
                  type="file"
                  id="game_image"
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
          </div>

          {/* Error Display */}
          {error && (
            <div className="mt-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
              <div className="text-sm text-red-700 dark:text-red-400">{error}</div>
            </div>
          )}

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 mt-6">
            <button
              onClick={closeStartGameModal}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleStartGameSubmit}
              disabled={startingGame}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg font-medium transition-colors disabled:cursor-not-allowed"
            >
              {startingGame && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              )}
              {startingGame ? 'Starting...' : 'Start Game'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ManageTemplates;
