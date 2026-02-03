import React from 'react';
import { Modal } from '@/components/ui/modal';
import { CashPayout } from '@/lib/api';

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
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-2xl">
      <div className="p-6 space-y-6">
        <div className="pb-5 border-b-2 border-gray-100 dark:border-gray-700/50">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Reject Payout
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Reject payout request for ticket #{payout.ticket_number}
          </p>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800/40">
          <p className="text-sm text-red-800 dark:text-red-300 leading-relaxed">
            This action will reject the payout request. The ticket status will be reverted and the request can be recreated if needed.
          </p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Rejection Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            rows={5}
            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:focus:border-red-500 transition-all resize-none"
            placeholder="Explain why this payout is being rejected..."
            required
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
            onClick={handleReject}
            disabled={submitting || !rejectionReason.trim()}
            className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors font-semibold"
          >
            {submitting ? (
              <span>Rejecting...</span>
            ) : (
              <span>Reject Payout</span>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
