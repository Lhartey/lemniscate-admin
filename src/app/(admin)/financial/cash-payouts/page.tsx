'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { financialAPI, handleAPIError, CashPayout, CashPayoutStatus, CashPayoutCreateRequest, CashPayoutApproveRequest, CashPayoutRejectRequest, CashPayoutPaymentRequest } from '@/lib/api';
import { Modal } from '@/components/ui/modal';
import Pagination from '@/components/user-management/Pagination';
import toast from 'react-hot-toast';

const STATUS_COLORS: Record<CashPayoutStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  approved_level_1: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  approved_level_2: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  partial_paid: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  fully_paid: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
};

const STATUS_LABELS: Record<CashPayoutStatus, string> = {
  pending: 'Pending',
  approved_level_1: 'Approved (Level 1)',
  approved_level_2: 'Approved (Level 2)',
  partial_paid: 'Partial Paid',
  fully_paid: 'Fully Paid',
  rejected: 'Rejected',
};

export default function CashPayoutsPage() {
  const [payouts, setPayouts] = useState<CashPayout[]>([]);
  const [totalPayouts, setTotalPayouts] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<CashPayoutStatus | 'all'>('all');
  
  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  
  // Selected payout
  const [selectedPayout, setSelectedPayout] = useState<CashPayout | null>(null);
  const [approvalLevel, setApprovalLevel] = useState<1 | 2>(1);
  
  // Form states
  const [createForm, setCreateForm] = useState<CashPayoutCreateRequest>({
    amount: 0,
    reason: '',
  });
  const [approveComment, setApproveComment] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [paymentAmount, setPaymentAmount] = useState(0);

  const fetchPayouts = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }
      const response = await financialAPI.getCashPayouts({
        status: statusFilter === 'all' ? undefined : statusFilter,
        skip: (currentPage - 1) * pageSize,
        limit: pageSize,
      });
      setPayouts(response.items);
      setTotalPayouts(response.total);
    } catch (error) {
      const errorMessage = handleAPIError(error);
      toast.error(`Failed to load payouts: ${errorMessage}`);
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

  const handleCreatePayout = async () => {
    if (!createForm.amount || createForm.amount < 1000) {
      toast.error('Amount must be at least ₵1000.00');
      return;
    }
    if (!createForm.reason || createForm.reason.length < 10) {
      toast.error('Reason must be at least 10 characters');
      return;
    }

    try {
      setSubmitting(true);
      await financialAPI.createCashPayout(createForm);
      toast.success('Cash payout request created successfully!');
      setShowCreateModal(false);
      setCreateForm({ amount: 0, reason: '' });
      fetchPayouts();
    } catch (error) {
      const errorMessage = handleAPIError(error);
      toast.error(`Failed to create payout: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  const openDetailModal = async (payout: CashPayout) => {
    try {
      // Fetch fresh data
      const freshPayout = await financialAPI.getCashPayoutById(payout.id);
      setSelectedPayout(freshPayout);
      setShowDetailModal(true);
    } catch (error) {
      const errorMessage = handleAPIError(error);
      toast.error(`Failed to load payout details: ${errorMessage}`);
    }
  };

  const handleApprove = async () => {
    if (!selectedPayout) return;

    const payload: CashPayoutApproveRequest = approveComment ? { comment: approveComment } : {};

    try {
      setSubmitting(true);
      if (approvalLevel === 1) {
        await financialAPI.approveCashPayoutLevel1(selectedPayout.id, payload);
        toast.success('Payout approved at Level 1!');
      } else {
        await financialAPI.approveCashPayoutLevel2(selectedPayout.id, payload);
        toast.success('Payout approved at Level 2 - Ready for payment!');
      }
      setShowApproveModal(false);
      setShowDetailModal(false);
      setApproveComment('');
      fetchPayouts();
    } catch (error) {
      const errorMessage = handleAPIError(error);
      toast.error(`Approval failed: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!selectedPayout || !rejectReason || rejectReason.length < 10) {
      toast.error('Rejection reason must be at least 10 characters');
      return;
    }

    try {
      setSubmitting(true);
      await financialAPI.rejectCashPayout(selectedPayout.id, { reason: rejectReason });
      toast.success('Payout rejected');
      setShowRejectModal(false);
      setShowDetailModal(false);
      setRejectReason('');
      fetchPayouts();
    } catch (error) {
      const errorMessage = handleAPIError(error);
      toast.error(`Rejection failed: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleProcessPayment = async () => {
    if (!selectedPayout || !paymentAmount || paymentAmount <= 0) {
      toast.error('Payment amount must be greater than 0');
      return;
    }

    const remaining = selectedPayout.amount - selectedPayout.amount_paid;
    if (paymentAmount > remaining) {
      toast.error(`Payment amount exceeds remaining balance (₵${remaining.toFixed(2)})`);
      return;
    }

    try {
      setSubmitting(true);
      await financialAPI.processCashPayoutPayment(selectedPayout.id, { amount: paymentAmount });
      const isFinalPayment = paymentAmount === remaining;
      toast.success(isFinalPayment ? 'Payment processed - Payout completed!' : 'Partial payment processed successfully');
      setShowPaymentModal(false);
      setShowDetailModal(false);
      setPaymentAmount(0);
      fetchPayouts();
    } catch (error) {
      const errorMessage = handleAPIError(error);
      toast.error(`Payment failed: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  const formatCurrency = (amount: number) => {
    return `₵${amount.toFixed(2)}`;
  };

  const totalPages = Math.ceil(totalPayouts / pageSize);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Cash Payouts
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Request and manage cash disbursements with two-level approval
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 transition-colors shadow-sm"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          Create Payout Request
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 rounded-xl p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label htmlFor="status-filter" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Filter by Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as CashPayoutStatus | 'all');
                setCurrentPage(1);
              }}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved_level_1">Approved (Level 1)</option>
              <option value="approved_level_2">Approved (Level 2)</option>
              <option value="partial_paid">Partial Paid</option>
              <option value="fully_paid">Fully Paid</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => fetchPayouts()}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </div>
      </div>

      {/* Payouts List */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
              <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">Loading payouts...</p>
            </div>
          ) : payouts.length === 0 ? (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No payouts found</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {statusFilter === 'all' ? 'Get started by creating a new payout request.' : 'Try changing the filter.'}
              </p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    ID & Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Requested By
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {payouts.map((payout) => (
                  <tr key={payout.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        #{payout.id}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(payout.created_at)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-gray-900 dark:text-white">
                        {formatCurrency(payout.amount)}
                      </div>
                      {payout.amount_paid > 0 && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Paid: {formatCurrency(payout.amount_paid)}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {payout.requested_by_user.full_name || payout.requested_by_user.email}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {payout.requested_by_user.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[payout.status]}`}>
                        {STATUS_LABELS[payout.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white max-w-xs truncate">
                        {payout.reason}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => openDetailModal(payout)}
                        className="text-purple-600 hover:text-purple-900 dark:text-purple-400 dark:hover:text-purple-300"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={totalPayouts}
          pageSize={pageSize}
        />
      )}

      {/* Create Payout Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} className="max-w-lg">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
            Create Cash Payout Request
          </h3>

          <div className="space-y-4">
            <div>
              <label htmlFor="amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Amount (₵) <span className="text-red-500">*</span>
              </label>
              <div className="mt-2">
                <input
                  id="amount"
                  type="number"
                  min="1000"
                  step="0.01"
                  value={createForm.amount || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
                  placeholder="Minimum: 1000.00"
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                />
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Minimum amount: ₵1000.00
              </p>
            </div>

            <div>
              <label htmlFor="reason" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Reason <span className="text-red-500">*</span>
              </label>
              <div className="mt-2">
                <textarea
                  id="reason"
                  rows={4}
                  value={createForm.reason}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, reason: e.target.value }))}
                  placeholder="Provide a detailed reason for this payout request (10-500 characters)"
                  maxLength={500}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                />
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {createForm.reason.length}/500 characters (minimum 10)
              </p>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setShowCreateModal(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreatePayout}
              disabled={submitting || createForm.amount < 1000 || createForm.reason.length < 10}
              className="px-6 py-2 text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {submitting ? 'Creating...' : 'Create Request'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      {selectedPayout && (
        <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} className="max-w-3xl">
          <div className="p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Cash Payout Details #{selectedPayout.id}
                </h3>
                <span className={`inline-flex mt-2 px-3 py-1 text-sm font-semibold rounded-full ${STATUS_COLORS[selectedPayout.status]}`}>
                  {STATUS_LABELS[selectedPayout.status]}
                </span>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-6">
              {/* Basic Info */}
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Basic Information</h4>
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-gray-500 dark:text-gray-400">Total Amount</dt>
                    <dd className="mt-1 font-semibold text-gray-900 dark:text-white">{formatCurrency(selectedPayout.amount)}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500 dark:text-gray-400">Amount Paid</dt>
                    <dd className="mt-1 font-semibold text-green-600 dark:text-green-400">{formatCurrency(selectedPayout.amount_paid)}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500 dark:text-gray-400">Remaining</dt>
                    <dd className="mt-1 font-semibold text-purple-600 dark:text-purple-400">
                      {formatCurrency(selectedPayout.amount - selectedPayout.amount_paid)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-500 dark:text-gray-400">Created</dt>
                    <dd className="mt-1 text-gray-900 dark:text-white">{formatDate(selectedPayout.created_at)}</dd>
                  </div>
                </dl>
              </div>

              {/* Reason */}
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Reason</h4>
                <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                  {selectedPayout.reason}
                </p>
              </div>

              {/* Requested By */}
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Requested By</h4>
                <div className="text-sm bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                  <p className="font-medium text-gray-900 dark:text-white">
                    {selectedPayout.requested_by_user.full_name || 'N/A'}
                  </p>
                  <p className="text-gray-500 dark:text-gray-400">{selectedPayout.requested_by_user.email}</p>
                </div>
              </div>

              {/* Approval Chain */}
              {(selectedPayout.first_approver || selectedPayout.second_approver) && (
                <div>
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Approval Chain</h4>
                  <div className="space-y-3">
                    {selectedPayout.first_approver && (
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-blue-900 dark:text-blue-300">Level 1 Approval</p>
                            <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">
                              {selectedPayout.first_approver.full_name || selectedPayout.first_approver.email}
                            </p>
                            {selectedPayout.first_approval_comment && (
                              <p className="text-xs text-blue-600 dark:text-blue-500 mt-1 italic">
                                &quot;{selectedPayout.first_approval_comment}&quot;
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-blue-600 dark:text-blue-400">
                              {formatDate(selectedPayout.approved_at_level_1)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {selectedPayout.second_approver && (
                      <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 border border-green-200 dark:border-green-800">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-green-900 dark:text-green-300">Level 2 Approval</p>
                            <p className="text-sm text-green-700 dark:text-green-400 mt-1">
                              {selectedPayout.second_approver.full_name || selectedPayout.second_approver.email}
                            </p>
                            {selectedPayout.second_approval_comment && (
                              <p className="text-xs text-green-600 dark:text-green-500 mt-1 italic">
                                &quot;{selectedPayout.second_approval_comment}&quot;
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-green-600 dark:text-green-400">
                              {formatDate(selectedPayout.approved_at_level_2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Rejection Info */}
              {selectedPayout.status === 'rejected' && selectedPayout.rejected_by_user && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
                  <h4 className="text-sm font-medium text-red-900 dark:text-red-300 mb-2">Rejection Details</h4>
                  <p className="text-sm text-red-700 dark:text-red-400 mb-2">
                    Rejected by: {selectedPayout.rejected_by_user.full_name || selectedPayout.rejected_by_user.email}
                  </p>
                  <p className="text-xs text-red-600 dark:text-red-500 mb-2">
                    {formatDate(selectedPayout.rejected_at)}
                  </p>
                  <p className="text-sm text-red-800 dark:text-red-300 bg-red-100 dark:bg-red-900/30 rounded p-2">
                    {selectedPayout.rejection_reason}
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                {selectedPayout.status === 'pending' && (
                  <>
                    <button
                      onClick={() => {
                        setApprovalLevel(1);
                        setShowApproveModal(true);
                      }}
                      className="flex-1 px-4 py-2 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm"
                    >
                      Approve (Level 1)
                    </button>
                    <button
                      onClick={() => setShowRejectModal(true)}
                      className="flex-1 px-4 py-2 text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 transition-colors shadow-sm"
                    >
                      Reject
                    </button>
                  </>
                )}

                {selectedPayout.status === 'approved_level_1' && (
                  <>
                    <button
                      onClick={() => {
                        setApprovalLevel(2);
                        setShowApproveModal(true);
                      }}
                      className="flex-1 px-4 py-2 text-sm font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 transition-colors shadow-sm"
                    >
                      Approve (Level 2)
                    </button>
                    <button
                      onClick={() => setShowRejectModal(true)}
                      className="flex-1 px-4 py-2 text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 transition-colors shadow-sm"
                    >
                      Reject
                    </button>
                  </>
                )}

                {(selectedPayout.status === 'approved_level_2' || selectedPayout.status === 'partial_paid') && (
                  <button
                    onClick={() => {
                      setPaymentAmount(selectedPayout.amount - selectedPayout.amount_paid);
                      setShowPaymentModal(true);
                    }}
                    className="flex-1 px-4 py-2 text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 transition-colors shadow-sm"
                  >
                    Process Payment
                  </button>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Approve Modal */}
      <Modal isOpen={showApproveModal} onClose={() => setShowApproveModal(false)} className="max-w-md">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Approve Payout (Level {approvalLevel})
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            {approvalLevel === 2 && 'Note: You must be a different user from the Level 1 approver.'}
          </p>
          <div>
            <label htmlFor="approve-comment" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Comment (Optional)
            </label>
            <textarea
              id="approve-comment"
              rows={3}
              value={approveComment}
              onChange={(e) => setApproveComment(e.target.value)}
              placeholder="Add any review notes..."
              className="mt-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
            />
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setShowApproveModal(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleApprove}
              disabled={submitting}
              className="px-6 py-2 text-sm font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {submitting ? 'Approving...' : 'Approve'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal isOpen={showRejectModal} onClose={() => setShowRejectModal(false)} className="max-w-md">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Reject Payout Request
          </h3>
          <div>
            <label htmlFor="reject-reason" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Rejection Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              id="reject-reason"
              rows={4}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Provide a clear reason for rejection (10-500 characters)"
              maxLength={500}
              className="mt-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {rejectReason.length}/500 characters (minimum 10)
            </p>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setShowRejectModal(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleReject}
              disabled={submitting || rejectReason.length < 10}
              className="px-6 py-2 text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {submitting ? 'Rejecting...' : 'Reject'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Payment Modal */}
      <Modal isOpen={showPaymentModal} onClose={() => setShowPaymentModal(false)} className="max-w-md">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Process Payment
          </h3>
          {selectedPayout && (
            <>
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4">
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-gray-500 dark:text-gray-400">Total Amount:</dt>
                    <dd className="font-semibold text-gray-900 dark:text-white">{formatCurrency(selectedPayout.amount)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500 dark:text-gray-400">Already Paid:</dt>
                    <dd className="font-semibold text-gray-900 dark:text-white">{formatCurrency(selectedPayout.amount_paid)}</dd>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-200 dark:border-gray-600">
                    <dt className="text-gray-700 dark:text-gray-300 font-medium">Remaining:</dt>
                    <dd className="font-bold text-purple-600 dark:text-purple-400">
                      {formatCurrency(selectedPayout.amount - selectedPayout.amount_paid)}
                    </dd>
                  </div>
                </dl>
              </div>
              <div>
                <label htmlFor="payment-amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Payment Amount (₵) <span className="text-red-500">*</span>
                </label>
                <input
                  id="payment-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={selectedPayout.amount - selectedPayout.amount_paid}
                  value={paymentAmount || ''}
                  onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                  className="mt-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Enter full or partial payment amount
                </p>
              </div>
            </>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setShowPaymentModal(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleProcessPayment}
              disabled={submitting || paymentAmount <= 0}
              className="px-6 py-2 text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {submitting ? 'Processing...' : 'Process Payment'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
