import React from 'react';
import { Modal } from '@/components/ui/modal';
import { CashPayout } from '@/lib/api';
import { CheckCircleIcon, CloseIcon, CedisLineIcon } from '@/icons';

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
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
            <CheckCircleIcon className="w-6 h-6 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              {payout.status === 'pending' ? 'First' : 'Final'} Approval
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Approve payout request for ticket #{payout.ticket_number}
            </p>
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <CedisLineIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span className="text-sm font-medium text-blue-900 dark:text-blue-300">Payout Amount</span>
          </div>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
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
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            placeholder="Add any comments or notes..."
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-2 px-5 py-2.5 border-2 border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 hover:border-red-400 dark:hover:border-red-600 transition-colors font-medium"
            disabled={submitting}
          >
            <CloseIcon className="w-4 h-4" />
            Cancel
          </button>
          <button
            onClick={handleApproval}
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Approving...</span>
              </>
            ) : (
              <>
                <CheckCircleIcon className="w-5 h-5" />
                <span>Approve Payout</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
