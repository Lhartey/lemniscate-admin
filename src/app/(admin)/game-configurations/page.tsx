"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { gameConfigurationAPI, GameConfiguration, handleAPIError } from '../../../lib/api';
import { PlusIcon, EyeIcon, TrashBinIcon } from '../../../icons';
import { Modal } from '../../../components/ui/modal';
import { useModal } from '../../../hooks/useModal';
import { getImageUrl } from '../../../utils/imageUtils';

const GameConfigurations: React.FC = () => {
  const router = useRouter();
  const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [launchingId, setLaunchingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedConfiguration, setSelectedConfiguration] = useState<GameConfiguration | null>(null);
  const [configurationToDelete, setConfigurationToDelete] = useState<GameConfiguration | null>(null);
  const launchModal = useModal();
  const deleteModal = useModal();

  const fetchConfigurations = React.useCallback(async () => {
    try {
      setLoading(true);
      const configurationsData = await gameConfigurationAPI.listConfigurations();
      console.log('Fetched configurations:', configurationsData);
      console.log('Configs with active games:', configurationsData.filter(c => c.has_active_game).map(c => ({ id: c.id, name: c.name, has_active_game: c.has_active_game })));
      setConfigurations(configurationsData);
      setError('');
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfigurations();
  }, [fetchConfigurations]);

  const handleLaunchGame = (configuration: GameConfiguration) => {
    setSelectedConfiguration(configuration);
    launchModal.openModal();
  };

  const handleLaunchSubmit = async (endTime: string, drawId: string) => {
    if (!selectedConfiguration) return;

    try {
      setLaunchingId(selectedConfiguration.id);
      await gameConfigurationAPI.launchGameFromConfiguration(selectedConfiguration.id, {
        end_time: endTime,
        draw_id: drawId
      });
      
      // Redirect to manage games
      router.push('/games/manage');
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLaunchingId(null);
      launchModal.closeModal();
      setSelectedConfiguration(null);
    }
  };

  const handleDeleteConfiguration = (configuration: GameConfiguration) => {
    setConfigurationToDelete(configuration);
    deleteModal.openModal();
  };

  const handleDeleteConfirm = async () => {
    if (!configurationToDelete) return;

    try {
      setDeletingId(configurationToDelete.id);
      await gameConfigurationAPI.deleteConfiguration(configurationToDelete.id);

      // Remove the deleted configuration from the list
      setConfigurations(prev => prev.filter(config => config.id !== configurationToDelete.id));
      setError('');
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setDeletingId(null);
      deleteModal.closeModal();
      setConfigurationToDelete(null);
    }
  };

  // Filter configurations based on search term
  const filteredConfigurations = configurations.filter(config =>
    config.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    config.template.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Game Configurations
              </h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Manage reusable game configurations and launch game instances
              </p>
            </div>
            <Link
              href="/game-configurations/create"
              className="inline-flex items-center px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg transition-colors duration-200"
            >
              <PlusIcon className="w-5 h-5 mr-2" />
              Create Configuration
            </Link>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search configurations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Configurations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredConfigurations.map((config) => (
            <div
              key={config.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
            >
              {/* Configuration Image */}
              <div className="aspect-w-16 aspect-h-9 bg-gray-100 dark:bg-gray-700">
                {config.image_url ? (
                  <Image
                    src={getImageUrl(config.image_url)}
                    alt={config.name}
                    width={400}
                    height={225}
                    className="w-full h-48 object-cover"
                  />
                ) : (
                  <div className="w-full h-48 flex items-center justify-center">
                    <span className="text-gray-400 dark:text-gray-500">No Image</span>
                  </div>
                )}
              </div>

              {/* Configuration Details */}
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {config.name}
                      </h3>
                      {config.has_active_game && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                          Active Game
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Template: {config.template.name}
                    </p>
                  </div>
                </div>

                {/* Template Details */}
                {/* <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Game Type:</span>
                    <span className="text-gray-900 dark:text-white capitalize">
                      {config.template.game_type}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Ticket Price:</span>
                    <span className="text-gray-900 dark:text-white">
                      GH₵{config.template.ticket_price}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Numbers to Draw:</span>
                    <span className="text-gray-900 dark:text-white">
                      {config.template.winning_numbers_count}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Number Range:</span>
                    <span className="text-gray-900 dark:text-white">
                      1-{config.template.number_range}
                    </span>
                  </div>
                </div> */}

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => !config.has_active_game && handleLaunchGame(config)}
                    disabled={launchingId === config.id || deletingId === config.id || config.has_active_game}
                    title={config.has_active_game ? "This configuration already has an active game - cannot launch another" : "Launch a new game instance"}
                    className={`flex-1 px-4 py-2 font-medium rounded-lg transition-colors duration-200 flex items-center justify-center ${
                      config.has_active_game
                        ? 'bg-gray-300 dark:bg-gray-600 text-gray-600 dark:text-gray-400 cursor-not-allowed opacity-60'
                        : 'bg-green-600 hover:bg-green-700 text-white cursor-pointer'
                    } ${(launchingId === config.id || deletingId === config.id) ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {launchingId === config.id ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    ) : config.has_active_game ? (
                      <>
                        <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z" clipRule="evenodd" />
                        </svg>
                        Game Active - Cannot Launch
                      </>
                    ) : (
                      <>
                        <EyeIcon className="w-4 h-4 mr-2" />
                        Launch Game
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleDeleteConfiguration(config)}
                    disabled={launchingId === config.id || deletingId === config.id}
                    className="px-3 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-medium rounded-lg transition-colors duration-200 flex items-center justify-center"
                  >
                    {deletingId === config.id ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    ) : (
                      <TrashBinIcon className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Created Date */}
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Created: {new Date(config.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredConfigurations.length === 0 && !loading && (
          <div className="text-center py-12">
            <div className="mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
              <PlusIcon className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No configurations found
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {searchTerm ? 'No configurations match your search.' : 'Get started by creating your first game configuration.'}
            </p>
            <Link
              href="/game-configurations/create"
              className="inline-flex items-center px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg transition-colors duration-200"
            >
              <PlusIcon className="w-5 h-5 mr-2" />
              Create Configuration
            </Link>
          </div>
        )}
      </div>

      {/* Launch Game Modal */}
      <Modal isOpen={launchModal.isOpen} onClose={launchModal.closeModal}>
        <LaunchGameModal
          configuration={selectedConfiguration}
          onSubmit={handleLaunchSubmit}
          onCancel={launchModal.closeModal}
          isSubmitting={launchingId !== null}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={deleteModal.isOpen} onClose={deleteModal.closeModal}>
        <DeleteConfirmationModal
          configuration={configurationToDelete}
          onConfirm={handleDeleteConfirm}
          onCancel={deleteModal.closeModal}
          isDeleting={deletingId !== null}
        />
      </Modal>
    </div>
  );
};

// Launch Game Modal Component
interface LaunchGameModalProps {
  configuration: GameConfiguration | null;
  onSubmit: (endTime: string, drawId: string) => void;
  onCancel: () => void;
  isSubmitting: boolean;
}

const LaunchGameModal: React.FC<LaunchGameModalProps> = ({
  configuration,
  onSubmit,
  onCancel,
  isSubmitting
}) => {
  const [endTime, setEndTime] = useState('');
  const [drawId, setDrawId] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (configuration) {
      // Generate a default draw ID
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
      const timeStr = now.toTimeString().slice(0, 5).replace(':', '');
      setDrawId(`${configuration.name.replace(/\s+/g, '').toUpperCase()}_${dateStr}_${timeStr}`);
      
      // Set default end time to 1 hour from now
      const defaultEndTime = new Date(now.getTime() + 60 * 60 * 1000);
      setEndTime(defaultEndTime.toISOString().slice(0, 16));
    }
  }, [configuration]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors: { [key: string]: string } = {};
    
    if (!endTime) {
      newErrors.endTime = 'End time is required';
    } else {
      const endDateTime = new Date(endTime);
      if (endDateTime <= new Date()) {
        newErrors.endTime = 'End time must be in the future';
      }
    }
    
    if (!drawId.trim()) {
      newErrors.drawId = 'Draw ID is required';
    }
    
    setErrors(newErrors);
    
    if (Object.keys(newErrors).length === 0) {
      onSubmit(endTime, drawId.trim());
    }
  };

  if (!configuration) return null;

  return (
    <div className="p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Launch Game: {configuration.name}
      </h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            End Time
          </label>
          <input
            type="datetime-local"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
          {errors.endTime && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.endTime}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Draw ID
          </label>
          <input
            type="text"
            value={drawId}
            onChange={(e) => setDrawId(e.target.value)}
            placeholder="Enter unique draw identifier"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
          {errors.drawId && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.drawId}</p>
          )}
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg transition-colors duration-200 flex items-center justify-center"
          >
            {isSubmitting ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              'Launch Game'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

// Delete Confirmation Modal Component
interface DeleteConfirmationModalProps {
  configuration: GameConfiguration | null;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting: boolean;
}

const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  configuration,
  onConfirm,
  onCancel,
  isDeleting
}) => {
  if (!configuration) return null;

  return (
    <div className="p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Delete Configuration
      </h3>

      <div className="mb-6">
        <p className="text-gray-600 dark:text-gray-400 mb-2">
          Are you sure you want to delete the configuration <strong>&quot;{configuration.name}&quot;</strong>?
        </p>
        <p className="text-sm text-red-600 dark:text-red-400">
          This action cannot be undone.
        </p>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isDeleting}
          className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isDeleting}
          className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg transition-colors duration-200 flex items-center justify-center"
        >
          {isDeleting ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          ) : (
            'Delete'
          )}
        </button>
      </div>
    </div>
  );
};

export default GameConfigurations;
