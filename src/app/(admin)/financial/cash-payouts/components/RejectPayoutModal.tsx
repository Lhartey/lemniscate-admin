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
      <div className="w-full max-w-md mx-auto space-y-4 p-4">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg flex-shrink-0">
            <CloseLineIcon className="w-6 h-6 text-red-600 dark:text-red-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
              Reject Payout
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
              Reject payout request for ticket #{payout.ticket_number}
            </p>
          </div>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 border-l-4 border-red-500">
          <div className="flex items-start gap-2">
            <AlertIcon className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-red-800 dark:text-red-300 leading-relaxed">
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
            rows={5}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:focus:border-red-500 transition-all resize-none"
            placeholder="Explain why this payout is being rejected..."
            required
          />
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium text-sm"
            disabled={submitting}
          >
            <CloseIcon className="w-4 h-4" />
            Cancel
          </button>
          <button
            onClick={handleReject}
            disabled={submitting || !rejectionReason.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors font-medium text-sm"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Rejecting...</span>
              </>
            ) : (
              <>
                <CloseLineIcon className="w-4 h-4" />
                <span>Reject Payout</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
