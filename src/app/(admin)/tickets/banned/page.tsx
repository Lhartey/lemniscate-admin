'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ticketAPI, BannedTicketListItem, BannedTicketListResponse, handleAPIError } from '@/lib/api';
import { Modal } from '@/components/ui/modal';
import toast from 'react-hot-toast';

export default function BannedTicketsPage() {
  const [data, setData] = useState<BannedTicketListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchPublicId, setSearchPublicId] = useState('');
  const [page, setPage] = useState(0);
  const [limit] = useState(50);

  // Ban modal state
  const [showBanModal, setShowBanModal] = useState(false);
  const [banPublicId, setBanPublicId] = useState('');
  const [banReason, setBanReason] = useState('');
  const [banLoading, setBanLoading] = useState(false);

  // Unban modal state
  const [showUnbanModal, setShowUnbanModal] = useState(false);
  const [unbanTicket, setUnbanTicket] = useState<BannedTicketListItem | null>(null);
  const [unbanLoading, setUnbanLoading] = useState(false);

  // Detail modal state
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<BannedTicketListItem | null>(null);

  const fetchBannedTickets = useCallback(async () => {
    try {
      setLoading(true);
      const params: { skip: number; limit: number; public_id?: string } = {
        skip: page * limit,
        limit,
      };
      if (searchPublicId.trim()) {
        params.public_id = searchPublicId.trim();
      }
      const response = await ticketAPI.getBannedTickets(params);
      setData(response);
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchPublicId]);

  useEffect(() => {
    fetchBannedTickets();
  }, [fetchBannedTickets]);

  const handleBanTicket = async () => {
    if (!banPublicId.trim()) {
      toast.error('Please enter a ticket public ID');
      return;
    }
    if (!banReason.trim() || banReason.trim().length < 10) {
      toast.error('Please enter a reason (at least 10 characters)');
      return;
    }

    try {
      setBanLoading(true);
      const result = await ticketAPI.banTicket(banPublicId.trim(), { reason: banReason.trim() });
      toast.success(result.message || 'Ticket banned successfully');
      setShowBanModal(false);
      setBanPublicId('');
      setBanReason('');
      fetchBannedTickets();
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setBanLoading(false);
    }
  };

  const handleUnbanTicket = async () => {
    if (!unbanTicket) return;

    try {
      setUnbanLoading(true);
      const result = await ticketAPI.unbanTicket(unbanTicket.public_id);
      toast.success(result.message || 'Ticket unbanned successfully');
      setShowUnbanModal(false);
      setUnbanTicket(null);
      fetchBannedTickets();
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setUnbanLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchBannedTickets();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const totalPages = data ? Math.ceil(data.total / limit) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Ticket Ban Management
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Ban and unban tickets for investigation
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            onClick={() => setShowBanModal(true)}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors duration-200"
          >
            Ban a Ticket
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Search by Ticket Public ID
            </label>
            <input
              type="text"
              value={searchPublicId}
              onChange={(e) => setSearchPublicId(e.target.value)}
              placeholder="Enter ticket public ID..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
            >
              Search
            </button>
            {searchPublicId && (
              <button
                type="button"
                onClick={() => {
                  setSearchPublicId('');
                  setPage(0);
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 transition-colors duration-200"
              >
                Clear
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Summary */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Banned Tickets</div>
        <div className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
          {data?.total?.toLocaleString() || 0}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Banned Tickets</h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading banned tickets...</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Public ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Game
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Stake Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Ban Reason
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Date Banned
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {data?.items.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => {
                          setSelectedTicket(ticket);
                          setShowDetailModal(true);
                        }}
                        className="text-sm font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        {ticket.public_id}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {ticket.game?.name || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {ticket.total_stake_amount}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white max-w-xs truncate" title={ticket.ban_reason}>
                        {ticket.ban_reason}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400">
                        {ticket.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {formatDateTime(ticket.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => {
                          setUnbanTicket(ticket);
                          setShowUnbanModal(true);
                        }}
                        className="px-3 py-1 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors duration-200"
                      >
                        Unban
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {(!data?.items || data.items.length === 0) && !loading && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No banned tickets</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  No banned tickets found.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Showing {page * limit + 1} - {Math.min((page + 1) * limit, data?.total || 0)} of {data?.total || 0}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page >= totalPages - 1}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Ban Modal */}
      <Modal isOpen={showBanModal} onClose={() => setShowBanModal(false)} showCloseButton>
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Ban a Ticket</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            Place a temporary, reversible ban on a ticket for investigation. This prevents it from being processed in a draw or claimed.
          </p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Ticket Public ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={banPublicId}
                onChange={(e) => setBanPublicId(e.target.value)}
                placeholder="Enter ticket public ID"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Enter reason for banning (min 10 characters)"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setShowBanModal(false)}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleBanTicket}
              disabled={banLoading}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 transition-colors duration-200"
            >
              {banLoading ? 'Banning...' : 'Ban Ticket'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Unban Confirmation Modal */}
      <Modal isOpen={showUnbanModal} onClose={() => setShowUnbanModal(false)} showCloseButton>
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Unban Ticket</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            Are you sure you want to unban this ticket? It will be returned to an active state.
          </p>
          {unbanTicket && (
            <div className="bg-gray-50 dark:bg-gray-700 rounded-md p-4 mb-6">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-gray-500 dark:text-gray-400">Public ID:</div>
                <div className="text-gray-900 dark:text-white font-medium">{unbanTicket.public_id}</div>
                <div className="text-gray-500 dark:text-gray-400">Ban Reason:</div>
                <div className="text-gray-900 dark:text-white">{unbanTicket.ban_reason}</div>
                <div className="text-gray-500 dark:text-gray-400">Stake Amount:</div>
                <div className="text-gray-900 dark:text-white">{unbanTicket.total_stake_amount}</div>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowUnbanModal(false)}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleUnbanTicket}
              disabled={unbanLoading}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 transition-colors duration-200"
            >
              {unbanLoading ? 'Unbanning...' : 'Confirm Unban'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Ticket Detail Modal */}
      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} showCloseButton>
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Ticket Details</h2>
          {selectedTicket && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="text-gray-500 dark:text-gray-400">Public ID:</div>
                <div className="text-gray-900 dark:text-white font-medium">{selectedTicket.public_id}</div>
                <div className="text-gray-500 dark:text-gray-400">Status:</div>
                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400">
                    {selectedTicket.status}
                  </span>
                </div>
                <div className="text-gray-500 dark:text-gray-400">Ban Reason:</div>
                <div className="text-gray-900 dark:text-white">{selectedTicket.ban_reason}</div>
                <div className="text-gray-500 dark:text-gray-400">Game:</div>
                <div className="text-gray-900 dark:text-white">{selectedTicket.game?.name || '-'}</div>
                <div className="text-gray-500 dark:text-gray-400">Game Type:</div>
                <div className="text-gray-900 dark:text-white">{selectedTicket.game?.template?.game_type || '-'}</div>
                <div className="text-gray-500 dark:text-gray-400">Total Stake:</div>
                <div className="text-gray-900 dark:text-white">{selectedTicket.total_stake_amount}</div>
                <div className="text-gray-500 dark:text-gray-400">Winning Amount:</div>
                <div className="text-gray-900 dark:text-white">{selectedTicket.winning_amount}</div>
                <div className="text-gray-500 dark:text-gray-400">Draw ID:</div>
                <div className="text-gray-900 dark:text-white">{selectedTicket.draw_id || '-'}</div>
                <div className="text-gray-500 dark:text-gray-400">Stake Date:</div>
                <div className="text-gray-900 dark:text-white">{formatDateTime(selectedTicket.stake_date)}</div>
                <div className="text-gray-500 dark:text-gray-400">Created:</div>
                <div className="text-gray-900 dark:text-white">{formatDateTime(selectedTicket.created_at)}</div>
                <div className="text-gray-500 dark:text-gray-400">Expires:</div>
                <div className="text-gray-900 dark:text-white">{formatDateTime(selectedTicket.expires_at)}</div>
              </div>

              {/* Bet Lines */}
              {selectedTicket.bet_lines && selectedTicket.bet_lines.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Bet Lines</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Numbers</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Stake/Line</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Line Cost</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Winning</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Matched</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {selectedTicket.bet_lines.map((line) => (
                          <tr key={line.id}>
                            <td className="px-3 py-2 text-gray-900 dark:text-white">{line.bet_type}</td>
                            <td className="px-3 py-2 text-gray-900 dark:text-white">{line.numbers_staked}</td>
                            <td className="px-3 py-2 text-gray-900 dark:text-white">{line.stake_per_line}</td>
                            <td className="px-3 py-2 text-gray-900 dark:text-white">{line.line_cost}</td>
                            <td className="px-3 py-2 text-gray-900 dark:text-white">{line.winning_amount}</td>
                            <td className="px-3 py-2 text-gray-900 dark:text-white">{line.matched_numbers || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 transition-colors duration-200"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setUnbanTicket(selectedTicket);
                    setShowUnbanModal(true);
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors duration-200"
                >
                  Unban Ticket
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
