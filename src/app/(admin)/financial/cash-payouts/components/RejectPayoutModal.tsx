import React from 'react';
import { Modal } from '@/components/ui/modal';
import { CashPayout } from '@/lib/api';
import { CloseLineIcon, CloseIcon, AlertIcon } from '@/icons';

interface RejectPayoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  payout: CashPayout;
  rejectionReason: string;
  setRejectionReason: (value: string) => void;
  submitting: boolean;
  handleReject: () => void;
}

export const RejectPayoutModal: React.FC<RejectPayoutModalProps> = ({
  isOpen,
  onClose,
  payout,
  rejectionReason,
  setRejectionReason,
  submitting,
  handleReject,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
            <CloseLineIcon className="w-6 h-6 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Reject Payout
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Reject payout request for ticket #{payout.ticket_number}
            </p>
          </div>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border-l-4 border-red-500">
          <div className="flex items-start gap-2">
            <AlertIcon className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-800 dark:text-red-300">
              This action will reject the payout request. The ticket status will be reverted and the request can be recreated if needed.
            </p>
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Rejection Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500"
            placeholder="Explain why this payout is being rejected..."
            required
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
            onClick={handleReject}
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Rejecting...</span>
              </>
            ) : (
              <>
                <CloseLineIcon className="w-5 h-5" />
                <span>Reject Payout</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
