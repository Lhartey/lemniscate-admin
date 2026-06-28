'use client';

import React from 'react';
import Link from 'next/link';

export default function FinancialManagementPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Financial Management
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage user wallets, LMC commission payouts, retailer commission payouts, and cash disbursements
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {/* Top-Up Wallet Card */}
        <Link href="/financial/topup" className="group">
          <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg border border-transparent group-hover:border-green-200 dark:group-hover:border-green-700 transition-colors duration-200">
            <div className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center group-hover:bg-green-200 dark:group-hover:bg-green-800 transition-colors duration-200">
                    <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zM14 6a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h8zM6 8a2 2 0 012 2v2a2 2 0 01-2 2 2 2 0 01-2-2v-2a2 2 0 012-2z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors duration-200">
                    Top-Up Wallet
                  </h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Credit user wallets with promotional bonuses and adjustments
                  </p>
                </div>
                <div className="ml-4">
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </Link>

        {/* LMC Commission Payouts Card */}
        <Link href="/financial/payouts" className="group">
          <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg border border-transparent group-hover:border-blue-200 dark:group-hover:border-blue-700 transition-colors duration-200">
            <div className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center group-hover:bg-blue-200 dark:group-hover:bg-blue-800 transition-colors duration-200">
                    <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-200">
                    LMC Commission Payouts
                  </h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Process pending LMC commission payouts
                  </p>
                </div>
                <div className="ml-4">
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">

                            {/* Cash Payouts Card */}
                            <Link href="/financial/cash-payouts" className="group">
                              <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg border border-transparent group-hover:border-purple-200 dark:group-hover:border-purple-700 transition-colors duration-200">
                                <div className="p-6">
                                  <div className="flex items-center">
                                    <div className="flex-shrink-0">
                                      <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center group-hover:bg-purple-200 dark:group-hover:bg-purple-800 transition-colors duration-200">
                                        <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                        </svg>
                                      </div>
                                    </div>
                                    <div className="ml-4 flex-1">
                                      <h3 className="text-lg font-medium text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors duration-200">
                                        Cash Payouts
                                      </h3>
                                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                        Request and manage cash disbursements with two-level approval
                                      </p>
                                    </div>
                                    <div className="ml-4">
                                      <svg className="w-5 h-5 text-gray-400 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                      </svg>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </Link>

                            {/* Pending Approvals Card */}
                            <Link href="/financial/approvals" className="group">
                              <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg border border-transparent group-hover:border-orange-200 dark:group-hover:border-orange-700 transition-colors duration-200">
                                <div className="p-6">
                                  <div className="flex items-center">
                                    <div className="flex-shrink-0">
                                      <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900 rounded-lg flex items-center justify-center group-hover:bg-orange-200 dark:group-hover:bg-orange-800 transition-colors duration-200">
                                        <svg className="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                      </div>
                                    </div>
                                    <div className="ml-4 flex-1">
                                      <h3 className="text-lg font-medium text-gray-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors duration-200">
                                        Pending Approvals
                                      </h3>
                                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                        Review and approve pending cash payout requests
                                      </p>
                                    </div>
                                    <div className="ml-4">
                                      <svg className="w-5 h-5 text-gray-400 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                      </svg>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </Link>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </Link>

        {/* Retailer Commission Payouts Card */}
        <Link href="/financial/bonus" className="group">
          <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg border border-transparent group-hover:border-teal-200 dark:group-hover:border-teal-700 transition-colors duration-200">
            <div className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-teal-100 dark:bg-teal-900 rounded-lg flex items-center justify-center group-hover:bg-teal-200 dark:group-hover:bg-teal-800 transition-colors duration-200">
                    <svg className="w-6 h-6 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors duration-200">
                    Retailer Commission Payouts
                  </h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Manage and trigger retailer commission payouts
                  </p>
                </div>
                <div className="ml-4">
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </Link>
      </div>

      {/* Information Panel */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-md p-6">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-6 w-6 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-base font-medium text-blue-800 dark:text-blue-300">
              Financial Management Overview
            </h3>
            <div className="mt-2 text-sm text-blue-700 dark:text-blue-400 space-y-2">
              <p>
                The Financial Management system provides tools for managing user wallets, processing LMC and retailer commission payouts, and handling cash disbursements:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 mt-4">
                <div>
                  <h4 className="font-medium text-blue-800 dark:text-blue-300">Top-Up Wallet Features:</h4>
                  <ul className="list-disc list-inside mt-1 space-y-1">
                    <li>Search and select users easily</li>
                    <li>Add promotional bonuses and adjustments</li>
                    <li>Maintain audit trails with descriptions</li>
                    <li>View recent top-up history</li>
                    <li>Prevent top-ups for inactive/banned users</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-blue-800 dark:text-blue-300">LMC Commission Payout Features:</h4>
                  <ul className="list-disc list-inside mt-1 space-y-1">
                    <li>Process all pending commissions at once</li>
                    <li>Support LMC commission payouts</li>
                    <li>Automatic aggregation per user</li>
                    <li>Complete audit trail of all transactions</li>
                    <li>Real-time payout results and summaries</li>
                                  <div>
                                    <h4 className="font-medium text-blue-800 dark:text-blue-300">Cash Payout Features:</h4>
                                    <ul className="list-disc list-inside mt-1 space-y-1">
                                      <li>Create cash disbursement requests</li>
                                      <li>Two-level approval workflow (segregation of duties)</li>
                                      <li>Partial and full payment processing</li>
                                      <li>Complete approval chain tracking</li>
                                      <li>Minimum amount enforcement (1000 GHS)</li>
                                    </ul>
                                  </div>
                                  <div>
                                    <h4 className="font-medium text-blue-800 dark:text-blue-300">Approval Dashboard Features:</h4>
                                    <ul className="list-disc list-inside mt-1 space-y-1">
                                      <li>View all pending approval requests</li>
                                      <li>Filter by approval level (L1/L2)</li>
                                      <li>Quick approve or reject actions</li>
                                      <li>View request details and history</li>
                                      <li>Two-person rule enforcement</li>
                                    </ul>
                                  </div>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Security Notice */}
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-md p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
              Security & Compliance
            </h3>
            <div className="mt-2 text-sm text-yellow-700 dark:text-yellow-400">
              <p>
                All financial operations are logged and audited. Ensure you have proper authorization before performing wallet top-ups, triggering commission payouts, or approving cash disbursements. Cash payouts require two different approvers for compliance. These actions affect balances and cannot be easily reversed.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
