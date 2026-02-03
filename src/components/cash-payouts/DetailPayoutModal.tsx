import React from 'react';
import { Modal } from '@/components/ui/modal';
import { CashPayout, CashPayoutStatus } from '@/lib/api';

interface DetailPayoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  payout: CashPayout;
  getRemainingBalance: (payout: CashPayout) => number;
  formatDate: (dateString: string | null) => string;
  STATUS_COLORS: Record<CashPayoutStatus, string>;
  STATUS_LABELS: Record<CashPayoutStatus, string>;
}

export const DetailPayoutModal: React.FC<DetailPayoutModalProps> = ({
  isOpen,
  onClose,
  payout,
  getRemainingBalance,
  formatDate,
  STATUS_COLORS,
  STATUS_LABELS,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-5xl"
    >
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between pb-5 border-b-2 border-gray-100 dark:border-gray-700/50">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Payout Details
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Ticket #{payout.ticket_number}
            </p>
          </div>
          <span className={`px-3 py-1.5 inline-flex text-sm font-semibold rounded-full ${STATUS_COLORS[payout.status]}`}>
            {STATUS_LABELS[payout.status]}
          </span>
        </div>

        {/* Ticket & Amount Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Ticket Number</span>
            <p className="text-lg font-semibold text-gray-900 dark:text-white">{payout.ticket_number}</p>
          </div>
          <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Amount</span>
            <p className="text-lg font-semibold text-gray-900 dark:text-white">₵{payout.amount.toLocaleString()}</p>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4 border border-green-200 dark:border-green-800/40">
            <span className="text-sm font-medium text-green-600 dark:text-green-400">Amount Paid</span>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">₵{payout.amount_paid.toLocaleString()}</p>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800/40">
            <span className="text-sm font-medium text-blue-600 dark:text-blue-400">Remaining Balance</span>
            <p className="text-lg font-semibold text-blue-600 dark:text-blue-400">₵{getRemainingBalance(payout).toLocaleString()}</p>
          </div>
        </div>

        {/* Beneficiary */}
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
          <h3 className="text-base font-medium text-gray-900 dark:text-white mb-3">Beneficiary Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-gray-500 dark:text-gray-400">Name:</span>
              <span className="ml-2 font-medium text-gray-900 dark:text-white">{payout.beneficiary.name}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">Phone:</span>
              <span className="ml-2 font-medium text-gray-900 dark:text-white">{payout.beneficiary.phone}</span>
            </div>
            {payout.beneficiary.address && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">Address:</span>
                <span className="ml-2 font-medium text-gray-900 dark:text-white">{payout.beneficiary.address}</span>
              </div>
            )}
            {payout.beneficiary.id_number && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">ID Number:</span>
                <span className="ml-2 font-medium text-gray-900 dark:text-white">{payout.beneficiary.id_number}</span>
              </div>
            )}
          </div>
        </div>

        {/* Audit Trail */}
        <div>
          <h3 className="text-base font-medium text-gray-900 dark:text-white mb-3">Audit Trail</h3>
          <div className="space-y-3">
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    Created by {payout.requested_by_user.full_name || payout.requested_by_user.email}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatDate(payout.created_at)}</p>
                </div>
              </div>
            </div>

            {payout.first_approver && (
              <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4 border border-green-200 dark:border-green-800/40">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      First Approved by {payout.first_approver.full_name || payout.first_approver.email}
                    </p>
                    {payout.first_approval_comment && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {payout.first_approval_comment}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatDate(payout.approved_at)}</p>
                  </div>
                </div>
              </div>
            )}

            {payout.final_approver && (
              <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4 border border-green-200 dark:border-green-800/40">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      Final Approved by {payout.final_approver.full_name || payout.final_approver.email}
                    </p>
                    {payout.final_approval_comment && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {payout.final_approval_comment}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatDate(payout.approved_at_final)}</p>
                  </div>
                </div>
              </div>
            )}

            {payout.rejected_by_user && (
              <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800/40">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      Rejected by {payout.rejected_by_user.full_name || payout.rejected_by_user.email}
                    </p>
                    {payout.rejection_reason && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {payout.rejection_reason}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatDate(payout.rejected_at)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Partial Payments History */}
        {payout.partial_payments && payout.partial_payments.length > 0 && (
          <div>
            <h3 className="text-base font-medium text-gray-900 dark:text-white mb-3">Payment History</h3>
            <div className="space-y-2">
              {payout.partial_payments.map((payment) => (
                <div key={payment.id} className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800/40">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                        ₵{payment.amount.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        Recorded by: {payment.recorded_by.full_name || payment.recorded_by.email}
                      </p>
                      {payment.notes && (
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          {payment.notes}
                        </p>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(payment.payment_date).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
