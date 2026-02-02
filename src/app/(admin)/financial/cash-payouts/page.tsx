'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { financialAPI, handleAPIError, CashPayout, CashPayoutStatus, CashPayoutCreateRequest, TicketDetails, Beneficiary } from '@/lib/api';
import Pagination from '@/components/user-management/Pagination';
import { Table, TableHeader, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { 
  PlusIcon, 
  EyeIcon,
  CedisLineIcon,
  UserIcon,
  CalenderIcon,
  FileIcon,
  CheckLineIcon,
  CloseLineIcon,
  CheckCircleIcon,
} from '@/icons';
import toast from 'react-hot-toast';
import axios from 'axios';
import { CreatePayoutModal } from './components/CreatePayoutModal';
import { DetailPayoutModal } from './components/DetailPayoutModal';
import { ApprovePayoutModal } from './components/ApprovePayoutModal';
import { RejectPayoutModal } from './components/RejectPayoutModal';
import { PaymentModal } from './components/PaymentModal';

const STATUS_COLORS: Record<CashPayoutStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  approved: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  approved_final: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  partial: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  paid: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
  closed: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
};

const STATUS_LABELS: Record<CashPayoutStatus, string> = {
  pending: 'Pending Approval',
  approved: 'First Approval',
  approved_final: 'Final Approval',
  partial: 'Partial Payment',
  paid: 'Paid',
  closed: 'Completed',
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
  
  // Ticket lookup
  const [ticketNumber, setTicketNumber] = useState('');
  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);
  
  // Create form
  const [paymentType, setPaymentType] = useState<'full' | 'partial'>('full');
  const [payoutAmount, setPayoutAmount] = useState(0);
  const [beneficiary, setBeneficiary] = useState<Beneficiary>({
    name: '',
    phone: '',
    address: '',
    id_number: '',
  });
  
  // Approval/Reject forms
  const [approvalComment, setApprovalComment] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  
  // Payment form
  const [partialAmount, setPartialAmount] = useState(0);
  const [paymentNotes, setPaymentNotes] = useState('');

  // Fetch payouts
  const fetchPayouts = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        skip: (currentPage - 1) * pageSize,
        limit: pageSize,
        ...(statusFilter !== 'all' && { status: statusFilter }),
      };

      const data = await financialAPI.getCashPayouts(params);
      setPayouts(data.items);
      setTotalPayouts(data.total);
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, statusFilter]);

  useEffect(() => {
    fetchPayouts();
  }, [fetchPayouts]);

  // Ticket lookup
  const lookupTicket = async () => {
    if (!ticketNumber.trim()) {
      setTicketError('Please enter a ticket number');
      return;
    }

    try {
      setTicketLoading(true);
      setTicketError(null);
      const url = `${process.env.NEXT_PUBLIC_API_URL}/public/tickets/check/${ticketNumber.trim()}`;
      console.log('Calling ticket lookup with URL:', url);
      const response = await axios.get(url);
      
      const ticket = response.data;
      
      // Get the winning amount (backend returns winning_amount, not amount_won)
      const winningAmount = ticket.winning_amount || ticket.amount_won;
      
      // Validate ticket is eligible for payout
      if (!ticket.status || ticket.status !== 'won') {
        setTicketError('This ticket has not won or is ineligible for payout');
        setTicketDetails(null);
        return;
      }
      
      if (!winningAmount || winningAmount <= 0) {
        setTicketError('This ticket has no winnings to pay out');
        setTicketDetails(null);
        return;
      }
      
      if (ticket.payout_status === 'completed') {
        setTicketError('This ticket has already been fully paid out');
        setTicketDetails(null);
        return;
      }
      
      // Normalize the ticket object for display
      const normalizedTicket = {
        ...ticket,
        amount_won: winningAmount,
        public_id: ticket.public_id || ticketNumber.trim(),
        game_name: ticket.game?.name || 'Unknown Game',
      };
      
      setTicketDetails(normalizedTicket as TicketDetails);
      setPayoutAmount(winningAmount);
      
      // Pre-fill player info if available
      if (ticket.player_email || ticket.player_phone) {
        setBeneficiary(prev => ({
          ...prev,
          phone: ticket.player_phone || prev.phone,
        }));
      }
      
      toast.success('Ticket found and validated');
    } catch (error: any) {
      console.error('Ticket lookup error:', error);
      setTicketError(error.response?.data?.detail || 'Ticket not found or invalid');
      setTicketDetails(null);
    } finally {
      setTicketLoading(false);
    }
  };

  // Reset create form
  const resetCreateForm = () => {
    setTicketNumber('');
    setTicketDetails(null);
    setTicketError(null);
    setPaymentType('full');
    setPayoutAmount(0);
    setBeneficiary({
      name: '',
      phone: '',
      address: '',
      id_number: '',
    });
  };

  // Create payout
  const handleCreate = async () => {
    if (!ticketDetails) {
      toast.error('Please lookup a valid ticket first');
      return;
    }

    if (!ticketDetails) {
      toast.error('Ticket details not loaded');
      return;
    }

    if (!beneficiary.name.trim() || !beneficiary.phone.trim()) {
      toast.error('Beneficiary name and phone are required');
      return;
    }

    if (paymentType === 'partial' && (payoutAmount <= 0 || payoutAmount > ticketDetails.amount_won)) {
      toast.error('Invalid partial payment amount');
      return;
    }

    try {
      setSubmitting(true);
      const payload: CashPayoutCreateRequest = {
        ticket_number: ticketNumber.trim(),
        amount: paymentType === 'full' ? ticketDetails.amount_won : payoutAmount,
        payment_type: paymentType,
        beneficiary: {
          name: beneficiary.name.trim(),
          phone: beneficiary.phone.trim(),
          ...(beneficiary.address?.trim() && { address: beneficiary.address.trim() }),
          ...(beneficiary.id_number?.trim() && { id_number: beneficiary.id_number.trim() }),
        },
      };

      await financialAPI.createCashPayout(payload);
      toast.success('Cash payout request created successfully');
      setShowCreateModal(false);
      resetCreateForm();
      fetchPayouts();
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setSubmitting(false);
    }
  };

  // First approval
  const handleFirstApproval = async () => {
    if (!selectedPayout) return;

    try {
      setSubmitting(true);
      await financialAPI.approveCashPayoutLevel1(selectedPayout.id, {
        comment: approvalComment.trim() || undefined,
      });
      toast.success('First approval granted');
      setShowApproveModal(false);
      setApprovalComment('');
      fetchPayouts();
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setSubmitting(false);
    }
  };

  // Final approval
  const handleFinalApproval = async () => {
    if (!selectedPayout) return;

    try {
      setSubmitting(true);
      await financialAPI.approveCashPayoutLevel2(selectedPayout.id, {
        comment: approvalComment.trim() || undefined,
      });
      toast.success('Final approval granted - ready for payment');
      setShowApproveModal(false);
      setApprovalComment('');
      fetchPayouts();
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setSubmitting(false);
    }
  };

  // Reject payout
  const handleReject = async () => {
    if (!selectedPayout) return;

    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    try {
      setSubmitting(true);
      await financialAPI.rejectCashPayout(selectedPayout.id, {
        reason: rejectionReason.trim(),
      });
      toast.success('Payout rejected');
      setShowRejectModal(false);
      setRejectionReason('');
      fetchPayouts();
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setSubmitting(false);
    }
  };

  // Record payment (full or partial)
  const handleRecordPayment = async () => {
    if (!selectedPayout) return;

    if (paymentType === 'partial' && (partialAmount <= 0 || partialAmount > getRemainingBalance(selectedPayout))) {
      toast.error('Invalid payment amount');
      return;
    }

    try {
      setSubmitting(true);
      const amount = paymentType === 'full' 
        ? getRemainingBalance(selectedPayout) 
        : partialAmount;

      await financialAPI.processCashPayoutPayment(selectedPayout.id, {
        amount,
        notes: paymentNotes.trim() || undefined,
      });
      
      toast.success(`Payment of ₵${amount.toLocaleString()} recorded successfully`);
      setShowPaymentModal(false);
      setPartialAmount(0);
      setPaymentNotes('');
      fetchPayouts();
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setSubmitting(false);
    }
  };

  // Helper functions
  const getRemainingBalance = (payout: CashPayout): number => {
    return payout.amount - payout.amount_paid;
  };

  const canFirstApprove = (payout: CashPayout, userId: number): boolean => {
    return payout.status === 'pending' && payout.requested_by_user.id !== userId;
  };

  const canFinalApprove = (payout: CashPayout): boolean => {
    return payout.status === 'approved';
  };

  const canReject = (payout: CashPayout): boolean => {
    return payout.status === 'pending' || payout.status === 'approved';
  };

  const canRecordPayment = (payout: CashPayout): boolean => {
    return payout.status === 'approved_final' || payout.status === 'partial';
  };

  // Get current user ID (you'll need to implement this based on your auth)
  const getCurrentUserId = (): number => {
    // TODO: Replace with actual user ID from auth context
    const authUser = localStorage.getItem('auth_user');
    if (authUser) {
      try {
        return JSON.parse(authUser).id;
      } catch {
        return 0;
      }
    }
    return 0;
  };

  const currentUserId = getCurrentUserId();

  // Format date
  const formatDate = (dateString: string | null): string => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  const totalPages = Math.max(1, Math.ceil(totalPayouts / pageSize));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Cash Payouts</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage cash payouts for winning lottery tickets
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900 transition-colors"
        >
          <PlusIcon className="w-5 h-5" />
          <span>New Payout Request</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Filter by Status:
          </label>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as CashPayoutStatus | 'all');
              setCurrentPage(1);
            }}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">First Approval</option>
            <option value="approved_final">Final Approval</option>
            <option value="partial">Partial Payment</option>
            <option value="paid">Paid</option>
            <option value="closed">Closed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Payouts Table */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Loading payouts...</p>
        </div>
      ) : payouts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <FileIcon className="w-12 h-12 text-gray-400 mb-2" />
          <p className="text-gray-500 dark:text-gray-400">No payouts found</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
          <div className="max-w-full overflow-x-auto">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-xs dark:text-gray-400 uppercase tracking-wider">
                    Ticket #
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-xs dark:text-gray-400 uppercase tracking-wider">
                    Beneficiary
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-xs dark:text-gray-400 uppercase tracking-wider">
                    Amount
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-xs dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-xs dark:text-gray-400 uppercase tracking-wider">
                    Requested By
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-xs dark:text-gray-400 uppercase tracking-wider">
                    Created
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-end text-xs dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {payouts.map((payout) => (
                  <TableRow key={payout.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                    <TableCell className="px-5 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {payout.ticket_number}
                      </span>
                    </TableCell>
                    <TableCell className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <UserIcon className="w-4 h-4 text-gray-400" />
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">{payout.beneficiary.name}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">{payout.beneficiary.phone}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-4 whitespace-nowrap">
                      <div>
                        <div className="flex items-center gap-1 text-sm font-medium text-gray-900 dark:text-white">
                          <CedisLineIcon className="w-4 h-4" />
                          {payout.amount.toLocaleString()}
                        </div>
                        {payout.amount_paid > 0 && (
                          <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                            <span>Paid: ₵{payout.amount_paid.toLocaleString()}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${STATUS_COLORS[payout.status]}`}>
                        {STATUS_LABELS[payout.status]}
                      </span>
                    </TableCell>
                    <TableCell className="px-5 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {payout.requested_by_user.full_name || payout.requested_by_user.email}
                    </TableCell>
                    <TableCell className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                        <CalenderIcon className="w-4 h-4" />
                        {new Date(payout.created_at).toLocaleDateString()}
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-4 whitespace-nowrap text-end">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedPayout(payout);
                            setShowDetailModal(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-blue-900/20 rounded-md transition-colors"
                        >
                          <EyeIcon className="w-4 h-4" />
                          View
                        </button>
                        
                        {canFirstApprove(payout, currentUserId) && (
                          <button
                            onClick={() => {
                              setSelectedPayout(payout);
                              setShowApproveModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-green-600 hover:text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:text-green-300 dark:hover:bg-green-900/20 rounded-md transition-colors"
                          >
                            <CheckLineIcon className="w-4 h-4" />
                            Approve
                          </button>
                        )}
                        
                        {canFinalApprove(payout) && (
                          <button
                            onClick={() => {
                              setSelectedPayout(payout);
                              setShowApproveModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-green-600 hover:text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:text-green-300 dark:hover:bg-green-900/20 rounded-md transition-colors"
                          >
                            <CheckCircleIcon className="w-4 h-4" />
                            Final Approve
                          </button>
                        )}
                        
                        {canReject(payout) && (
                          <button
                            onClick={() => {
                              setSelectedPayout(payout);
                              setShowRejectModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20 rounded-md transition-colors"
                          >
                            <CloseLineIcon className="w-4 h-4" />
                            Reject
                          </button>
                        )}
                        
                        {canRecordPayment(payout) && (
                          <button
                            onClick={() => {
                              setSelectedPayout(payout);
                              setPaymentType(getRemainingBalance(payout) === payout.amount ? 'full' : 'partial');
                              setShowPaymentModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-blue-900/20 rounded-md transition-colors"
                          >
                            <CedisLineIcon className="w-4 h-4" />
                            Record Payment
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPayouts > pageSize && (
            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={totalPayouts}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CreatePayoutModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          resetCreateForm();
        }}
        ticketNumber={ticketNumber}
        setTicketNumber={setTicketNumber}
        ticketDetails={ticketDetails}
        ticketLoading={ticketLoading}
        ticketError={ticketError}
        paymentType={paymentType}
        setPaymentType={setPaymentType}
        payoutAmount={payoutAmount}
        setPayoutAmount={setPayoutAmount}
        beneficiary={beneficiary}
        setBeneficiary={setBeneficiary}
        submitting={submitting}
        lookupTicket={lookupTicket}
        resetCreateForm={resetCreateForm}
        handleCreate={handleCreate}
      />

      {selectedPayout && (
        <>
          <DetailPayoutModal
            isOpen={showDetailModal}
            onClose={() => {
              setShowDetailModal(false);
              setSelectedPayout(null);
            }}
            payout={selectedPayout}
            getRemainingBalance={getRemainingBalance}
            formatDate={formatDate}
            STATUS_COLORS={STATUS_COLORS}
            STATUS_LABELS={STATUS_LABELS}
          />

          <ApprovePayoutModal
            isOpen={showApproveModal}
            onClose={() => {
              setShowApproveModal(false);
              setApprovalComment('');
            }}
            payout={selectedPayout}
            approvalComment={approvalComment}
            setApprovalComment={setApprovalComment}
            submitting={submitting}
            handleApproval={selectedPayout.status === 'pending' ? handleFirstApproval : handleFinalApproval}
          />

          <RejectPayoutModal
            isOpen={showRejectModal}
            onClose={() => {
              setShowRejectModal(false);
              setRejectionReason('');
            }}
            payout={selectedPayout}
            rejectionReason={rejectionReason}
            setRejectionReason={setRejectionReason}
            submitting={submitting}
            handleReject={handleReject}
          />

          <PaymentModal
            isOpen={showPaymentModal}
            onClose={() => {
              setShowPaymentModal(false);
              setPartialAmount(0);
              setPaymentNotes('');
            }}
            payout={selectedPayout}
            paymentType={paymentType}
            setPaymentType={setPaymentType}
            partialAmount={partialAmount}
            setPartialAmount={setPartialAmount}
            paymentNotes={paymentNotes}
            setPaymentNotes={setPaymentNotes}
            submitting={submitting}
            getRemainingBalance={getRemainingBalance}
            handleRecordPayment={handleRecordPayment}
          />
        </>
      )}
    </div>
  );
}
