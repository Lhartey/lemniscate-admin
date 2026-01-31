'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CashPayout,
  CashPayoutApproveRequest,
  CashPayoutRejectRequest,
  CashPayoutStatus,
  financialAPI,
  handleAPIError,
} from '@/lib/api';
import { Modal } from '@/components/ui/modal';
import Pagination from '@/components/user-management/Pagination';
import toast from 'react-hot-toast';

const formatCurrency = (amount: number) => `₵${Number(amount || 0).toFixed(2)}`;
const formatDate = (value?: string | null) => (value ? new Date(value).toLocaleString() : 'N/A');

export default function PendingApprovalsPage() {
  const [queue, setQueue] = useState<'level1' | 'level2'>('level1');
  const [payouts, setPayouts] = useState<CashPayout[]>([]);
  const [totalPayouts, setTotalPayouts] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);

  const [selectedPayout, setSelectedPayout] = useState<CashPayout | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [approveComment, setApproveComment] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const statusFilter: CashPayoutStatus = queue === 'level1' ? 'pending' : 'approved_level_1';
  const approvalLevel = queue === 'level1' ? 1 : 2;

  const totalPages = useMemo(() => Math.ceil(totalPayouts / pageSize), [totalPayouts, pageSize]);

  const fetchPayouts = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }
      const response = await financialAPI.getCashPayouts({
        status: statusFilter,
        skip: (currentPage - 1) * pageSize,
        limit: pageSize,
      });
      setPayouts(response.items);
      setTotalPayouts(response.total);
    } catch (error) {
      const errorMessage = handleAPIError(error);
      toast.error(`Failed to load approvals: ${errorMessage}`);
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, [currentPage, pageSize, statusFilter]);

  useEffect(() => {
    fetchPayouts();
  }, [fetchPayouts]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchPayouts(false);
    }, 20000);

    return () => clearInterval(interval);
  }, [fetchPayouts]);

  const openApproveModal = (payout: CashPayout) => {
    setSelectedPayout(payout);
    setApproveComment('');
    setShowApproveModal(true);
  };

  const openRejectModal = (payout: CashPayout) => {
    setSelectedPayout(payout);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const handleApprove = async () => {
    if (!selectedPayout) return;

    const payload: CashPayoutApproveRequest = approveComment.trim() ? { comment: approveComment.trim() } : {};

    try {
      setSubmitting(true);
      if (approvalLevel === 1) {
        await financialAPI.approveCashPayoutLevel1(selectedPayout.id, payload);
        toast.success('Approved at level 1');
      } else {
        await financialAPI.approveCashPayoutLevel2(selectedPayout.id, payload);
        toast.success('Approved at level 2');
      }
      setShowApproveModal(false);
      setSelectedPayout(null);
      fetchPayouts(false);
    } catch (error) {
      const errorMessage = handleAPIError(error);
      toast.error(`Approval failed: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!selectedPayout) return;

    const reason = rejectReason.trim();
    if (reason.length < 10) {
      toast.error('Rejection reason must be at least 10 characters');
      return;
    }

    try {
      setSubmitting(true);
      const payload: CashPayoutRejectRequest = { reason };
      await financialAPI.rejectCashPayout(selectedPayout.id, payload);
      toast.success('Payout rejected');
      setShowRejectModal(false);
      setSelectedPayout(null);
      fetchPayouts(false);
    } catch (error) {
      const errorMessage = handleAPIError(error);
      toast.error(`Rejection failed: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Pending Approvals</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Review and approve cash payout requests. Level 2 approvals must be performed by a different user.
          </p>
        </div>
        <button
          onClick={() => fetchPayouts()}
          className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
        >
          Refresh
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => {
              setQueue('level1');
              setCurrentPage(1);
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg ${queue === 'level1' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}
          >
            Pending Level 1
          </button>
          <button
            onClick={() => {
              setQueue('level2');
              setCurrentPage(1);
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg ${queue === 'level2' ? 'bg-purple-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}
          >
            Pending Level 2
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
              <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">Loading approvals...</p>
            </div>
          ) : payouts.length === 0 ? (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No pending approvals</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">You are all caught up.</p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Requested By</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Created</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Reason</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {payouts.map((payout) => (
                  <tr key={payout.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">#{payout.id}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-200">{formatCurrency(payout.amount)}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-200">
                      {payout.requested_by_user.full_name || payout.requested_by_user.email}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{formatDate(payout.created_at)}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-200 max-w-xs truncate">{payout.reason}</td>
                    <td className="px-6 py-4 text-sm text-right">
                      <div className="inline-flex gap-2">
                        <button
                          onClick={() => openApproveModal(payout)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg text-white bg-green-600 hover:bg-green-700"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => openRejectModal(payout)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg text-white bg-red-600 hover:bg-red-700"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={totalPayouts}
          pageSize={pageSize}
        />
      )}

      <Modal isOpen={showApproveModal} onClose={() => setShowApproveModal(false)} className="max-w-md">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Approve Payout (Level {approvalLevel})
          </h3>
          {approvalLevel === 2 && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Ensure you are not the Level 1 approver.
            </p>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Comment (Optional)</label>
            <textarea
              rows={3}
              value={approveComment}
              onChange={(e) => setApproveComment(e.target.value)}
              className="mt-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
            />
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setShowApproveModal(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={handleApprove}
              disabled={submitting}
              className="px-6 py-2 text-sm font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"
            >
              {submitting ? 'Approving...' : 'Approve'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showRejectModal} onClose={() => setShowRejectModal(false)} className="max-w-md">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Reject Payout</h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Reason</label>
            <textarea
              rows={4}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              maxLength={500}
              className="mt-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{rejectReason.length}/500 characters</p>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setShowRejectModal(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={handleReject}
              disabled={submitting || rejectReason.length < 10}
              className="px-6 py-2 text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
            >
              {submitting ? 'Rejecting...' : 'Reject'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
