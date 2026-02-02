import React from 'react';
import { Modal } from '@/components/ui/modal';
import { TicketDetails, Beneficiary } from '@/lib/api';
import { 
  PlusIcon, 
  CheckCircleIcon, 
  CloseIcon,
  CedisLineIcon,
  UserIcon,
  CalenderIcon,
  FileIcon,
  AlertIcon
} from '@/icons';

interface CreatePayoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketNumber: string;
  setTicketNumber: (value: string) => void;
  ticketDetails: TicketDetails | null;
  ticketLoading: boolean;
  ticketError: string | null;
  paymentType: 'full' | 'partial';
  setPaymentType: (value: 'full' | 'partial') => void;
  payoutAmount: number;
  setPayoutAmount: (value: number) => void;
  beneficiary: Beneficiary;
  setBeneficiary: (value: Beneficiary) => void;
  submitting: boolean;
  lookupTicket: () => void;
  resetCreateForm: () => void;
  handleCreate: () => void;
}

export const CreatePayoutModal: React.FC<CreatePayoutModalProps> = ({
  isOpen,
  onClose,
  ticketNumber,
  setTicketNumber,
  ticketDetails,
  ticketLoading,
  ticketError,
  paymentType,
  setPaymentType,
  payoutAmount,
  setPayoutAmount,
  beneficiary,
  setBeneficiary,
  submitting,
  lookupTicket,
  resetCreateForm,
  handleCreate,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-3xl"
    >
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="pb-5 border-b-2 border-gray-100 dark:border-gray-700/50">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Create Cash Payout Request
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Lookup winning ticket and create a new payout request
          </p>
        </div>

        {/* Ticket Lookup */}
        <div className="bg-gray-50 dark:bg-gray-900/30 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <FileIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wide">Ticket Lookup</h3>
          </div>
          <div className="flex gap-2.5">
            <div className="flex-1 relative">
              <input
                type="text"
                value={ticketNumber}
                onChange={(e) => setTicketNumber(e.target.value)}
                placeholder="Enter ticket number (e.g., TKT-123456)"
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:focus:border-blue-500 transition-all disabled:bg-gray-100 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed"
                disabled={ticketLoading || !!ticketDetails}
                onKeyPress={(e) => e.key === 'Enter' && !ticketLoading && !ticketDetails && lookupTicket()}
              />
              <FileIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
            <button
              onClick={lookupTicket}
              disabled={ticketLoading || !!ticketDetails || !ticketNumber.trim()}
              className="inline-flex items-center gap-2 px-7 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-all font-bold shadow-lg shadow-blue-500/40 disabled:shadow-none hover:shadow-xl"
            >
              {ticketLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  <span>Checking...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <span>Lookup</span>
                </>
              )}
            </button>
            {ticketDetails && (
              <button
                onClick={resetCreateForm}
                className="inline-flex items-center gap-1.5 px-5 py-3 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl hover:from-orange-600 hover:to-red-700 transition-all font-semibold shadow-lg shadow-orange-500/40 hover:shadow-xl border-2 border-orange-600/50"
                title="Reset and lookup another ticket"
              >
                <CloseIcon className="w-5 h-5" />
                <span>Reset</span>
              </button>
            )}
          </div>
          {ticketError && (
            <div className="mt-3 flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 rounded-lg shadow-sm">
              <AlertIcon className="w-5 h-5 flex-shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900 dark:text-red-200">Ticket Lookup Failed</p>
                <p className="text-sm text-red-700 dark:text-red-300 mt-0.5">{ticketError}</p>
              </div>
            </div>
          )}
        </div>

        {/* Ticket Details */}
        {ticketDetails && (
          <>
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-2 border-green-300 dark:border-green-700 rounded-xl p-5 shadow-lg shadow-green-500/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-green-600 rounded-lg shadow-md">
                  <CheckCircleIcon className="w-5 h-5 text-white" />
                </div>
                <h4 className="text-base font-bold text-green-900 dark:text-green-200">Ticket Validated Successfully</h4>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-white/60 dark:bg-gray-800/40 rounded-lg p-3 border border-green-200 dark:border-green-700/50">
                  <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Game</span>
                  <span className="font-semibold text-gray-900 dark:text-white block">{ticketDetails.game_name}</span>
                </div>
                <div className="bg-white/60 dark:bg-gray-800/40 rounded-lg p-3 border border-green-200 dark:border-green-700/50">
                  <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1 flex items-center gap-1">
                    <CalenderIcon className="w-3 h-3" />
                    Draw Date
                  </span>
                  <span className="font-semibold text-gray-900 dark:text-white block">{new Date(ticketDetails.draw_date || ticketDetails.created_at || new Date().toISOString()).toLocaleDateString()}</span>
                </div>
                <div className="col-span-2 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl p-4 shadow-lg shadow-green-500/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-green-100 block mb-1 flex items-center gap-1">
                        <CedisLineIcon className="w-3.5 h-3.5" />
                        Amount Won
                      </span>
                      <span className="text-2xl font-bold text-white">₵{(ticketDetails?.amount_won ?? 0).toLocaleString()}</span>
                    </div>
                    <div className="p-3 bg-white/20 rounded-lg">
                      <CedisLineIcon className="w-8 h-8 text-white" />
                    </div>
                  </div>
                </div>
                {ticketDetails.player_email && (
                  <div className="col-span-2 bg-white/60 dark:bg-gray-800/40 rounded-lg p-3 border border-green-200 dark:border-green-700/50">
                    <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1 flex items-center gap-1">
                      <UserIcon className="w-3 h-3" />
                      Player Email
                    </span>
                    <span className="font-semibold text-gray-900 dark:text-white">{ticketDetails.player_email}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Type */}
            <div className="bg-gray-50 dark:bg-gray-900/30 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-1.5 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                  <CedisLineIcon className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                </div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wide">Payment Type</h3>
              </div>
              <div className="space-y-3">
                <label className={`flex items-center gap-4 cursor-pointer p-4 rounded-xl border-2 transition-all shadow-sm hover:shadow-md ${
                  paymentType === 'full' 
                    ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 shadow-blue-500/20' 
                    : 'border-gray-300 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-600 bg-white dark:bg-gray-800'
                }`}>
                  <div className="relative">
                    <input
                      type="radio"
                      checked={paymentType === 'full'}
                      onChange={() => {
                        setPaymentType('full');
                        setPayoutAmount(ticketDetails?.amount_won ?? 0);
                      }}
                      className="w-5 h-5 text-blue-600 focus:ring-blue-500 focus:ring-2"
                    />
                  </div>
                  <div className="flex-1 flex items-center justify-between">
                    <div>
                      <span className="block font-bold text-gray-900 dark:text-white">
                        Full Payment
                      </span>
                      <span className="block text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                        Pay entire winning amount
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-lg font-bold text-blue-600 dark:text-blue-400">
                        ₵{(ticketDetails?.amount_won ?? 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </label>
                <label className={`flex items-start gap-4 cursor-pointer p-4 rounded-xl border-2 transition-all shadow-sm hover:shadow-md ${
                  paymentType === 'partial' 
                    ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 shadow-blue-500/20' 
                    : 'border-gray-300 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-600 bg-white dark:bg-gray-800'
                }`}>
                  <div className="relative mt-1">
                    <input
                      type="radio"
                      checked={paymentType === 'partial'}
                      onChange={() => setPaymentType('partial')}
                      className="w-5 h-5 text-blue-600 focus:ring-blue-500 focus:ring-2"
                    />
                  </div>
                  <div className="flex-1">
                    <div className="mb-3">
                      <span className="block font-bold text-gray-900 dark:text-white">Partial Payment</span>
                      <span className="block text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                        Pay a portion of the winning amount
                      </span>
                    </div>
                    {paymentType === 'partial' && (
                      <div className="relative">
                        <CedisLineIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="number"
                          value={payoutAmount}
                          onChange={(e) => setPayoutAmount(Number(e.target.value))}
                          placeholder="Enter partial amount"
                          max={ticketDetails?.amount_won ?? 0}
                          min={1}
                          className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all placeholder:text-gray-400"
                        />
                      </div>
                    )}
                  </div>
                </label>
              </div>
            </div>

            {/* Beneficiary Details */}
            <div className="bg-gray-50 dark:bg-gray-900/30 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-1.5 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                  <UserIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wide">Beneficiary Details</h3>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={beneficiary.name}
                    onChange={(e) => setBeneficiary({ ...beneficiary, name: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all placeholder:text-gray-400"
                    placeholder="Enter beneficiary name"
                    required
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={beneficiary.phone}
                    onChange={(e) => setBeneficiary({ ...beneficiary, phone: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all placeholder:text-gray-400"
                    placeholder="Enter phone number"
                    required
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Address <span className="text-gray-500 text-xs font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={beneficiary.address}
                    onChange={(e) => setBeneficiary({ ...beneficiary, address: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all placeholder:text-gray-400"
                    placeholder="Enter address"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    ID Number <span className="text-gray-500 text-xs font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={beneficiary.id_number}
                    onChange={(e) => setBeneficiary({ ...beneficiary, id_number: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all placeholder:text-gray-400"
                    placeholder="Enter ID number"
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-6 border-t-2 border-gray-100 dark:border-gray-700/50">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-2 px-6 py-3 border-2 border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/40 hover:border-red-400 dark:hover:border-red-600 transition-all font-semibold shadow-sm hover:shadow-md hover:shadow-red-200 dark:hover:shadow-red-900/30 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={submitting}
          >
            <CloseIcon className="w-4 h-4" />
            <span>Cancel</span>
          </button>
          <button
            onClick={handleCreate}
            disabled={!ticketDetails || submitting || !beneficiary.name.trim() || !beneficiary.phone.trim()}
            className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-all font-bold shadow-lg shadow-blue-500/30 disabled:shadow-none"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                <span>Creating...</span>
              </>
            ) : (
              <>
                <CheckCircleIcon className="w-5 h-5" />
                <span>Create Payout Request</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
