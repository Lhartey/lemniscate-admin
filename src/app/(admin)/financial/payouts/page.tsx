'use client';

import React, { useState } from 'react';
import { financialAPI, reportsAPI, handleAPIError, CommissionPayoutResponse, LMCCommissionPayoutReport } from '@/lib/api';
import DatePicker from "@/components/form/date-picker";
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';

export default function CommissionPayoutsPage() {
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [lastPayout, setLastPayout] = useState<CommissionPayoutResponse | null>(null);
  
  // LMC Commission Report state
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<LMCCommissionPayoutReport | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(50);

  // Sorting hook
  const { sortedData: sortedReportItems, sortConfig, requestSort } = useSortableData(
    reportData?.items || [],
    'business_name',
    'asc'
  );

  const triggerPayout = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      setSuccessMessage('');

      const result = await financialAPI.triggerCommissionPayout();

      setLastPayout(result);
      const payoutsCount = result.payouts?.length || 0;
      setSuccessMessage(
        `LMC commission payout completed! Processed ${payoutsCount} payouts, ` +
        `paid to ${result.paid_to_retailer ? 'retailers' : 'LMCs'}.`
      );
    } catch (error) {
      console.error('Error triggering commission payout:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number | string | null | undefined) => {
    const numAmount = typeof amount === 'number' ? amount : parseFloat(String(amount || 0));
    return `₵${(isNaN(numAmount) ? 0 : numAmount).toFixed(2)}`;
  };

  const getTotalPaidOut = () => {
    if (!lastPayout || !lastPayout.payouts) return 0;
    return lastPayout.payouts.reduce((total, payout) => total + payout.amount_paid, 0);
  };

  const fetchLMCCommissionReport = async (page = 0) => {
    try {
      setReportLoading(true);
      setErrorMessage('');

      const params: Record<string, string | number> = {
        skip: page * pageSize,
        limit: pageSize,
      };

      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const result = await reportsAPI.getLMCCommissionPayouts(params);
      setReportData(result);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error fetching LMC commission report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setReportLoading(false);
    }
  };

  const exportReport = async (format: 'csv' | 'xlsx') => {
    try {
      setReportLoading(true);
      setErrorMessage('');

      const params: Record<string, string | number | boolean> = {
        skip: 0,
        limit: 1000, // Export more records
        [format === 'csv' ? 'export_csv' : 'export_xlsx']: true,
      };

      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      await reportsAPI.getLMCCommissionPayouts(params);
      setSuccessMessage(`Report exported as ${format.toUpperCase()} successfully!`);
    } catch (error) {
      console.error(`Error exporting ${format} report:`, error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setReportLoading(false);
    }
  };

  const resetFilters = () => {
    setStartDate('');
    setEndDate('');
    setCurrentPage(0);
    setReportData(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          LMC Commission Payouts & Reports
        </h1>
      </div>

      {/* Success/Error Messages */}
      {successMessage && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <svg className="h-5 w-5 text-green-500 dark:text-green-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium text-green-800 dark:text-green-200">{successMessage}</p>
            </div>
            <button
              onClick={() => setSuccessMessage('')}
              className="text-green-400 hover:text-green-600 dark:hover:text-green-300 transition-colors"
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <svg className="h-5 w-5 text-red-500 dark:text-red-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium text-red-800 dark:text-red-200">{errorMessage}</p>
            </div>
            <button
              onClick={() => setErrorMessage('')}
              className="text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors"
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 xl:grid-cols-3 lg:grid-cols-2 gap-6">
        {/* Payout Trigger Card */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Trigger LMC Commission Payout
            </h2>
          </div>

          <div className="p-6">
            <div className="text-center">
  
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                LMC Commission Payout Job
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Process all pending commissions for settled tickets and credit user wallets.
              </p>
            </div>


            <div className="mt-6">
              <button
                onClick={triggerPayout}
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Processing Payouts...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zM14 6a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h8zM6 8a2 2 0 012 2v2a2 2 0 01-2 2 2 2 0 01-2-2v-2a2 2 0 012-2z" />
                    </svg>
                    Trigger LMC Commission Payout
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Last Payout Results */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Last Payout Results
            </h2>
          </div>

          <div className="p-6">
            {lastPayout ? (
              <div className="space-y-4">
                {/* Summary */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Total Payouts
                      </p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {lastPayout.payouts?.length || 0}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Total Amount
                      </p>
                      <p className="text-2xl font-bold text-green-600">
                        {formatCurrency(getTotalPaidOut())}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      <span className="font-medium">Paid to:</span>{' '}
                      {lastPayout.paid_to_retailer ? 'Retailers' : 'LMCs'}
                    </p>
                  </div>
                </div>

                {/* Individual Payouts */}
                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                    Individual Payouts
                  </h3>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {lastPayout.payouts?.map((payout, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-md"
                      >
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            User ID: {payout.user_id}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-green-600">
                            {formatCurrency(payout.amount_paid)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No recent payouts</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Trigger an LMC commission payout to see results here.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* LMC Commission Report Card */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 rounded-xl xl:col-span-3 lg:col-span-2">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              LMC Commission Payout Report
            </h2>
          </div>

          <div className="p-6 overflow-visible">
            {/* Filters */}
            <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <DatePicker
                  id="payout-start-date"
                  label="Start Date"
                  placeholder="Select start date"
                  onChange={(selectedDates) => {
                    if (selectedDates.length > 0) {
                      const date = selectedDates[0];
                      const formattedDate = date.toISOString().split('T')[0];
                      setStartDate(formattedDate);
                    }
                  }}
                />
              </div>
              <div>
                <DatePicker
                  id="payout-end-date"
                  label="End Date"
                  placeholder="Select end date"
                  onChange={(selectedDates) => {
                    if (selectedDates.length > 0) {
                      const date = selectedDates[0];
                      const formattedDate = date.toISOString().split('T')[0];
                      setEndDate(formattedDate);
                    }
                  }}
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => fetchLMCCommissionReport(0)}
                  disabled={reportLoading}
                  className="w-full px-4 py-2.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  {reportLoading ? 'Loading...' : 'Generate Report'}
                </button>
              </div>
              <div className="flex items-end">
                <button
                  onClick={resetFilters}
                  className="w-full px-4 py-2.5 text-sm font-medium bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors shadow-sm"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Export Buttons */}
            {reportData && reportData.items.length > 0 && (
              <div className="mb-4 flex gap-2">
                <button
                  onClick={() => exportReport('csv')}
                  disabled={reportLoading}
                  className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  Export CSV
                </button>
                <button
                  onClick={() => exportReport('xlsx')}
                  disabled={reportLoading}
                  className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  Export XLSX
                </button>
              </div>
            )}

            {/* Report Results */}
            {reportData ? (
              <div className="space-y-4">
                {/* Summary */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Total LMCs
                      </p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {reportData.total}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Total Commission
                      </p>
                      <p className="text-2xl font-bold text-green-600">
                        {formatCurrency(reportData.total_commission_amount)}
                        {/* / {formatCurrency(reportData.items.reduce((sum, item) => sum + item.total_commission))}  */}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Report Table */}
                <SortableTable>
                  <thead className="bg-gray-50 dark:bg-gray-900/50">
                    <tr>
                      <SortableTableHeader
                        sortKey="business_name"
                        currentSortKey={sortConfig?.key || null}
                        sortDirection={sortConfig?.direction || null}
                        onSort={requestSort}
                        sortable={true}
                      >
                        LMC Details
                      </SortableTableHeader>
                      <SortableTableHeader
                        sortKey="momo_number"
                        currentSortKey={sortConfig?.key || null}
                        sortDirection={sortConfig?.direction || null}
                        onSort={requestSort}
                        sortable={true}
                      >
                        Contact Info
                      </SortableTableHeader>
                      <SortableTableHeader
                        sortKey="total_deposits"
                        currentSortKey={sortConfig?.key || null}
                        sortDirection={sortConfig?.direction || null}
                        onSort={requestSort}
                        sortable={true}
                      >
                        Total Deposits
                      </SortableTableHeader>
                      <SortableTableHeader
                        sortKey="total_commission"
                        currentSortKey={sortConfig?.key || null}
                        sortDirection={sortConfig?.direction || null}
                        onSort={requestSort}
                        sortable={true}
                      >
                        Commission
                      </SortableTableHeader>
                      <SortableTableHeader
                        sortKey="payout_status"
                        currentSortKey={sortConfig?.key || null}
                        sortDirection={sortConfig?.direction || null}
                        onSort={requestSort}
                        sortable={true}
                      >
                        Status
                      </SortableTableHeader>
                    </tr>
                  </thead>
                  <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {sortedReportItems.map((item) => (
                        <tr key={item.lmc_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {item.business_name}
                              </div>
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                ID: {item.lmc_public_id}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm text-gray-900 dark:text-white">
                                MoMo: {item.momo_number}
                              </div>
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                Bank: {item.bank_account_number}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-semibold text-gray-900 dark:text-white">
                              {formatCurrency(item.total_deposits)}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-semibold text-green-600">
                              {formatCurrency(item.total_commission)}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              item.payout_status === 'paid' 
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : item.payout_status === 'pending'
                                ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                            }`}>
                              {item.payout_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </TableBody>
                  </SortableTable>

                {/* Pagination */}
                {reportData.total > pageSize && (
                  <div className="flex items-center justify-between pt-4">
                    <div className="text-sm text-gray-700 dark:text-gray-300">
                      Showing {currentPage * pageSize + 1} to {Math.min((currentPage + 1) * pageSize, reportData.total)} of {reportData.total} results
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => fetchLMCCommissionReport(currentPage - 1)}
                        disabled={currentPage === 0 || reportLoading}
                        className="px-4 py-2 text-sm font-medium bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500 transition-colors"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => fetchLMCCommissionReport(currentPage + 1)}
                        disabled={(currentPage + 1) * pageSize >= reportData.total || reportLoading}
                        className="px-4 py-2 text-sm font-medium bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500 transition-colors"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No report generated</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Set date filters and click &quot;Generate Report&quot; to view LMC commission data.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>


    </div>
  );
}
