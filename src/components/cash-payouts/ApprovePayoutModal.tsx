import React from 'react';
import { Modal } from '@/components/ui/modal';
import { CashPayout } from '@/lib/api';

interface ApprovePayoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  payout: CashPayout;
  approvalComment: string;
  setApprovalComment: (value: string) => void;
  submitting: boolean;
  handleApproval: () => void;
}

export const ApprovePayoutModal: React.FC<ApprovePayoutModalProps> = ({
  isOpen,
  onClose,
  payout,
  approvalComment,
  setApprovalComment,
  submitting,
  handleApproval,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-2xl">
      <div className="p-6 space-y-6">
        <div className="pb-5 border-b-2 border-gray-100 dark:border-gray-700/50">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {payout.status === 'pending' ? 'First' : 'Final'} Approval
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Approve payout request for ticket #{payout.ticket_number}
          </p>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800/40">
          <span className="text-sm font-semibold text-blue-900 dark:text-blue-300">Payout Amount</span>
          <p className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400">
            ₵{payout.amount.toLocaleString()}
          </p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Comment <span className="text-gray-500">(Optional)</span>
          </label>
          <textarea
            value={approvalComment}
            onChange={(e) => setApprovalComment(e.target.value)}
            rows={3}
            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-blue-500"
            placeholder="Add any comments or notes..."
          />
        </div>

        <div className="flex justify-end gap-3 pt-5 border-t-2 border-gray-100 dark:border-gray-700/50">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-2 px-6 py-3 border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-semibold"
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            onClick={handleApproval}
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors font-semibold"
          >
            {submitting ? (
              <span>Approving...</span>
            ) : (
              <span>Approve Payout</span>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
