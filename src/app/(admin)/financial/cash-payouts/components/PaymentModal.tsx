import React from 'react';
import { Modal } from '@/components/ui/modal';
import { CashPayout } from '@/lib/api';
import { CheckCircleIcon, CloseIcon, CedisLineIcon } from '@/icons';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  payout: CashPayout;
  paymentType: 'full' | 'partial';
  setPaymentType: (value: 'full' | 'partial') => void;
  partialAmount: number;
  setPartialAmount: (value: number) => void;
  paymentNotes: string;
  setPaymentNotes: (value: string) => void;
  submitting: boolean;
  getRemainingBalance: (payout: CashPayout) => number;
  handleRecordPayment: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  payout,
  paymentType,
  setPaymentType,
  partialAmount,
  setPartialAmount,
  paymentNotes,
  setPaymentNotes,
  submitting,
  getRemainingBalance,
  handleRecordPayment,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
            <CedisLineIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Record Payment
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Record payment for ticket #{payout.ticket_number}
            </p>
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600 dark:text-gray-400">Total Amount:</span>
            <span className="text-sm font-medium text-gray-900 dark:text-white">₵{payout.amount.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600 dark:text-gray-400">Already Paid:</span>
            <span className="text-sm font-medium text-green-600 dark:text-green-400">₵{payout.amount_paid.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-gray-200 dark:border-gray-700">
            <span className="text-sm font-semibold text-gray-900 dark:text-white">Remaining Balance:</span>
            <span className="text-lg font-bold text-blue-600 dark:text-blue-400">₵{getRemainingBalance(payout).toLocaleString()}</span>
          </div>
        </div>

        <div className="space-y-3">
          <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg border-2 border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-500 transition-colors">
            <input
              type="radio"
              checked={paymentType === 'full'}
              onChange={() => setPaymentType('full')}
              className="mt-1 w-4 h-4 text-blue-600 focus:ring-blue-500"
            />
            <div className="flex-1">
              <span className="block font-medium text-gray-900 dark:text-white">
                Pay Full Balance
              </span>
              <span className="block text-sm text-gray-500 dark:text-gray-400">
                ₦{getRemainingBalance(payout).toLocaleString()}
              </span>
            </div>
          </label>
          <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg border-2 border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-500 transition-colors">
            <input
              type="radio"
              checked={paymentType === 'partial'}
              onChange={() => setPaymentType('partial')}
              className="mt-1 w-4 h-4 text-blue-600 focus:ring-blue-500"
            />
            <div className="flex-1">
              <span className="block font-medium text-gray-900 dark:text-white">Partial Payment</span>
              <span className="block text-sm text-gray-500 dark:text-gray-400 mb-2">
                Pay a portion of the remaining balance
              </span>
              {paymentType === 'partial' && (
                <input
                  type="number"
                  value={partialAmount}
                  onChange={(e) => setPartialAmount(Number(e.target.value))}
                  placeholder="Enter amount"
                  max={getRemainingBalance(payout)}
                  min={1}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              )}
            </div>
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Notes <span className="text-gray-500">(Optional)</span>
          </label>
          <textarea
            value={paymentNotes}
            onChange={(e) => setPaymentNotes(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            placeholder="Add any notes about this payment..."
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
            onClick={handleRecordPayment}
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Recording...</span>
              </>
            ) : (
              <>
                <CheckCircleIcon className="w-5 h-5" />
                <span>Record Payment</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
