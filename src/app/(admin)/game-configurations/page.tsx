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
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Game Configurations</h1>
          <Link
            href="/game-configurations/create"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create Configuration
          </Link>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
            <div className="flex justify-between items-start">
              <div className="flex gap-3">
                <div className="flex-shrink-0">
                  <svg className="w-5 h-5 text-red-500 dark:text-red-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-red-800 dark:text-red-200">Error</h3>
                  <div className="mt-1 text-sm text-red-700 dark:text-red-300">{error}</div>
                </div>
              </div>
              <button
                onClick={() => setError('')}
                className="text-red-400 hover:text-red-600 dark:hover:text-red-300 focus:outline-none transition-colors"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5">
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Search Configurations
            </label>
            <input
              type="text"
              id="search"
              placeholder="Search by name or template..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-all text-sm"
            />
          </div>
        </div>

        {/* Configurations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredConfigurations.map((config) => (
          <div
            key={config.id}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow"
          >
            {/* Configuration Image */}
            <div className="relative aspect-w-16 aspect-h-9 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800">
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
                  <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              )}
              {config.has_active_game && (
                <div className="absolute top-3 right-3">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-green-500 text-white shadow-sm">
                    Active
                  </span>
                </div>
              )}
            </div>

            {/* Configuration Details */}
            <div className="p-5">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                  {config.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {config.template.name}
                </p>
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
                  title={config.has_active_game ? "This configuration already has an active game" : "Launch a new game instance"}
                  className={`flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2 ${
                    config.has_active_game
                      ? 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                      : 'bg-green-600 hover:bg-green-700 text-white shadow-sm'
                  } ${(launchingId === config.id || deletingId === config.id) ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {launchingId === config.id ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : config.has_active_game ? (
                    <>
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z" clipRule="evenodd" />
                      </svg>
                      Cannot Launch
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Launch Game
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleDeleteConfiguration(config)}
                  disabled={launchingId === config.id || deletingId === config.id}
                  className="px-3 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-medium rounded-lg transition-all flex items-center justify-center shadow-sm"
                  title="Delete configuration"
                >
                  {deletingId === config.id ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Created Date */}
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Created {new Date(config.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        ))}
        </div>

        {/* Empty State */}
        {filteredConfigurations.length === 0 && !loading && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="mx-auto w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              No configurations found
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              {searchTerm ? 'No configurations match your search.' : 'Get started by creating your first game configuration.'}
            </p>
            {!searchTerm && (
              <Link
                href="/game-configurations/create"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Create Configuration
              </Link>
            )}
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
    </>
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
      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
        Launch Game
      </h3>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
        {configuration.name}
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            End Time
          </label>
          <input
            type="datetime-local"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-all text-sm [&::-webkit-calendar-picker-indicator]:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:block"
            style={{ colorScheme: 'light dark' }}
          />
          {errors.endTime && (
            <p className="mt-1.5 text-sm text-red-600 dark:text-red-400">{errors.endTime}</p>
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
            className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-all text-sm"
          />
          {errors.drawId && (
            <p className="mt-1.5 text-sm text-red-600 dark:text-red-400">{errors.drawId}</p>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="flex-1 px-4 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium text-sm disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 px-4 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg transition-colors flex items-center justify-center font-medium text-sm shadow-sm"
          >
            {isSubmitting ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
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
      <div className="flex items-start gap-4 mb-6">
        <div className="flex-shrink-0">
          <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
            <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
        </div>
        <div className="flex-1">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            Delete Configuration
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            Are you sure you want to delete <strong className="text-gray-900 dark:text-white">&quot;{configuration.name}&quot;</strong>?
          </p>
          <p className="text-sm text-red-600 dark:text-red-400 font-medium">
            This action cannot be undone.
          </p>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isDeleting}
          className="flex-1 px-4 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium text-sm disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isDeleting}
          className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg transition-colors flex items-center justify-center font-medium text-sm shadow-sm"
        >
          {isDeleting ? (
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
          ) : (
            'Delete'
          )}
        </button>
      </div>
    </div>
  );
};

export default GameConfigurations;
