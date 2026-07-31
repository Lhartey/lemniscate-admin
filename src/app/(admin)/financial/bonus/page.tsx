'use client';

import React, { useState } from 'react';
import { bonusAPI, reportsAPI, systemSettingsAPI, handleAPIError, RetailerBonusesSummary, RetailerBonusesDrilldown, RetailerBonusesSummaryItem, BonusRecord } from '@/lib/api';
import DatePicker from "@/components/form/date-picker";
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';
import { Modal } from '@/components/ui/modal';
import { useEffect } from 'react';

export default function BonusPayoutsPage() {
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Bonus Report state
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<RetailerBonusesSummary | null>(null);
  // Drilldown (per-retailer) state
  const [drilldownLoading, setDrilldownLoading] = useState(false);
  const [drilldownData, setDrilldownData] = useState<RetailerBonusesDrilldown | null>(null);
  const [isDrilldownOpen, setIsDrilldownOpen] = useState(false);
  const [selectedRetailerId, setSelectedRetailerId] = useState<number | null>(null);
  const [drilldownPage, setDrilldownPage] = useState(0);
  const [drilldownPageSize] = useState(50);
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [overrideTargetId, setOverrideTargetId] = useState<number | null>(null);
  const [overrideNote, setOverrideNote] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(50);
  // Trigger button eligibility
  const [triggerEnabled, setTriggerEnabled] = useState(false);
  const [triggerTooltip, setTriggerTooltip] = useState<string | null>(null);

  // Sorting hook
  const { sortedData: sortedReportItems, sortConfig, requestSort } = useSortableData(
    reportData?.items || [],
    'retailer_name',
    'asc'
  );

  const triggerPayout = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      setSuccessMessage('');

      const result = await bonusAPI.triggerPayoutJob();
      const processed = result.processed_count || 0;
      setSuccessMessage(`Retailer commission payout completed! Processed ${processed} records, failed ${result.failed_count || 0}.`);
    } catch (error) {
      console.error('Error triggering bonus payout:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  };

  // Evaluate whether trigger button should be enabled based on system settings and report data
  const evaluateTriggerEligibility = async () => {
    try {
      // default to disabled until checks complete
      setTriggerEnabled(false);
      setTriggerTooltip(null);

      // Step 1: get system settings
      const settings = await systemSettingsAPI.getSystemSettings();
      // expecting settings.bonus_payout_interval_days to be either null or a number
      const intervalDays = ((settings as unknown as Record<string, unknown>)['bonus_payout_interval_days'] as number | null) ?? null;

      // Step 2: get pending bonus summary
      // Use a reasonable limit and include current date filters if they exist
      const params: Record<string, string | number> = { skip: 0, limit: 500 };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const summary = await reportsAPI.getRetailerBonusesSummary(params);
      const retailersWithPending = (summary.items || []).filter((it: RetailerBonusesSummaryItem) => parseFloat(it.total_pending || '0') > 0);

      if (!retailersWithPending.length) {
        setTriggerEnabled(false);
        setTriggerTooltip('No pending bonuses found');
        return;
      }

      if (intervalDays === null || intervalDays === undefined) {
        // simple rule: show when any pending > 0
        setTriggerEnabled(true);
        setTriggerTooltip(null);
        return;
      }

      // With an interval N, find if any pending record is older than N days
      const now = new Date();
      const threshold = new Date(now.getTime() - (intervalDays as number) * 24 * 60 * 60 * 1000);

      // For each retailer with pending, fetch drilldown and check oldest pending earned_at
      for (const r of retailersWithPending) {
        try {
          const drill = await reportsAPI.getRetailerBonusesDrilldown(r.retailer_user_id, { skip: 0, limit: 1000 });
          const pendingRecords = (drill.items || []).filter((x: BonusRecord) => x.payout_status === 'pending');
          if (pendingRecords.length) {
            const oldest = pendingRecords.reduce((acc: string, cur: BonusRecord) => acc && new Date(acc) < new Date(cur.earned_at) ? acc : cur.earned_at, pendingRecords[0].earned_at);
            if (new Date(oldest) <= threshold) {
              setTriggerEnabled(true);
              setTriggerTooltip(null);
              return;
            }
          }
        } catch (_e) {
          console.warn('Failed to fetch drilldown for eligibility check', r.retailer_user_id, _e);
        }
      }

      // No eligible records yet; compute next payout date from the oldest pending record across retailers
      let oldestAcross: string | null = null;
      for (const r of retailersWithPending) {
        try {
          const drill = await reportsAPI.getRetailerBonusesDrilldown(r.retailer_user_id, { skip: 0, limit: 1000 });
          const pendingRecords = (drill.items || []).filter((x: BonusRecord) => x.payout_status === 'pending');
          for (const p of pendingRecords) {
            if (!oldestAcross || new Date(p.earned_at) < new Date(oldestAcross)) oldestAcross = p.earned_at;
          }
        } catch {
          // ignore
        }
      }
      if (oldestAcross) {
        const nextDate = new Date(new Date(oldestAcross).getTime() + (intervalDays as number) * 24 * 60 * 60 * 1000);
        setTriggerTooltip(`No bonuses are due yet — next payout available ${nextDate.toLocaleDateString()}`);
      } else {
        setTriggerTooltip('No bonuses eligible for payout yet');
      }
      setTriggerEnabled(false);
    } catch (err) {
      console.error('Failed to evaluate trigger eligibility', err);
      setTriggerEnabled(false);
      setTriggerTooltip('Unable to determine payout eligibility');
    }
  };

  // Re-evaluate whenever date filters change or on mount
  useEffect(() => {
    evaluateTriggerEligibility();
    // evaluateTriggerEligibility is intentionally excluded from deps to avoid infinite loop
  }, [startDate, endDate]);

  const formatCurrency = (amount: number | string | null | undefined) => {
    const numAmount = typeof amount === 'number' ? amount : parseFloat(String(amount || 0));
    return `₵${(isNaN(numAmount) ? 0 : numAmount).toFixed(2)}`;
  };

  const fetchRetailerBonuses = async (page = 0) => {
    try {
      setReportLoading(true);
      setErrorMessage('');

      const params: Record<string, string | number> = {
        skip: page * pageSize,
        limit: pageSize,
      };

      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const result = await reportsAPI.getRetailerBonusesSummary(params);
      setReportData(result);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error fetching retailer bonuses report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setReportLoading(false);
    }
  };

  // Drilldown functions
  const openDrilldown = async (retailerUserId: number, page = 0) => {
    setSelectedRetailerId(retailerUserId);
    setIsDrilldownOpen(true);
    setDrilldownPage(page);
    await fetchDrilldown(retailerUserId, page);
  };

  const fetchDrilldown = async (retailerUserId: number, page = 0) => {
    try {
      setDrilldownLoading(true);
      setErrorMessage('');

      const params: Record<string, string | number> = {
        skip: page * drilldownPageSize,
        limit: drilldownPageSize,
      };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const result = await reportsAPI.getRetailerBonusesDrilldown(retailerUserId, params);
      setDrilldownData(result);
      setDrilldownPage(page);
    } catch (error) {
      console.error('Error fetching drilldown:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setDrilldownLoading(false);
    }
  };

  const handleRetry = async (bonusId: number) => {
    try {
      setLoading(true);
      await bonusAPI.retryBonus(bonusId);
      // refresh drilldown list
      if (selectedRetailerId) await fetchDrilldown(selectedRetailerId, drilldownPage);
      setSuccessMessage('Retry requested successfully');
    } catch (err) {
      setErrorMessage(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  };

  const openOverride = (bonusId: number) => {
    setOverrideTargetId(bonusId);
    setOverrideNote('');
    setOverrideModalOpen(true);
  };

  const submitOverride = async () => {
    if (!overrideTargetId) return;
    try {
      setLoading(true);
      await bonusAPI.overrideBonus(overrideTargetId, overrideNote || 'Overridden by admin');
      setOverrideModalOpen(false);
      if (selectedRetailerId) await fetchDrilldown(selectedRetailerId, drilldownPage);
      setSuccessMessage('Record overridden');
    } catch (err) {
      setErrorMessage(handleAPIError(err));
    } finally {
      setLoading(false);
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

      await reportsAPI.getRetailerBonusesSummary(params);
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

  // Deposit bonus tiers management removed per admin UX changes

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Retailer Commission Payouts & Reports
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
              Trigger Retailer Commission Payout
            </h2>
          </div>

          <div className="p-6">
            <div className="text-center">
  
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                Retailer Commission Payout Job
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Process eligible pending retailer commission records and disburse payments.
              </p>
            </div>


            <div className="mt-6">
              <button
                onClick={triggerPayout}
                disabled={loading || !triggerEnabled}
                title={triggerTooltip ?? undefined}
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
                    Trigger Retailer Commission Payout
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* LMC Commission Report Card (repurposed for Bonus) */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 rounded-xl xl:col-span-3 lg:col-span-2">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Retailer Commission Summary Report
            </h2>
          </div>

          <div className="p-6 overflow-visible">
            {/* Filters */}
            <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <DatePicker
                  id="bonus-start-date"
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
                  id="bonus-end-date"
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
                  onClick={() => fetchRetailerBonuses(0)}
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
                        Total Retailers
                      </p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {reportData.total}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Total Retailer Commissions
                      </p>
                      <p className="text-2xl font-bold text-green-600">
                        {formatCurrency(reportData.items.reduce((sum, item) => sum + parseFloat(item.total_earned || '0'), 0))}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Report Table */}
                <SortableTable>
                  <thead className="bg-gray-50 dark:bg-gray-900/50">
                    <tr>
                      <SortableTableHeader
                        sortKey="retailer_name"
                        currentSortKey={sortConfig?.key || null}
                        sortDirection={sortConfig?.direction || null}
                        onSort={requestSort}
                        sortable={true}
                      >
                        Retailer
                      </SortableTableHeader>
                      <SortableTableHeader
                        sortKey="momo_number"
                        currentSortKey={sortConfig?.key || null}
                        sortDirection={sortConfig?.direction || null}
                        onSort={requestSort}
                        sortable={true}
                      >
                        Contact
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
                        sortKey="total_earned"
                        currentSortKey={sortConfig?.key || null}
                        sortDirection={sortConfig?.direction || null}
                        onSort={requestSort}
                        sortable={true}
                      >
                        Total Earned
                      </SortableTableHeader>
                      <SortableTableHeader
                        sortKey="total_paid"
                        currentSortKey={sortConfig?.key || null}
                        sortDirection={sortConfig?.direction || null}
                        onSort={requestSort}
                        sortable={true}
                      >
                        Total Paid
                      </SortableTableHeader>
                    </tr>
                  </thead>
                  <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
        {sortedReportItems.map((item: RetailerBonusesSummaryItem) => (
          <tr key={item.retailer_user_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer" onClick={() => openDrilldown(item.retailer_user_id)}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {item.retailer_name}
                              </div>
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                ID: {item.retailer_public_id}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm text-gray-900 dark:text-white">
                                MoMo: {item.momo_number}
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
                              {formatCurrency(item.total_earned)}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-semibold text-green-600">
                              {formatCurrency(item.total_paid)}
                            </div>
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
                        onClick={() => fetchRetailerBonuses(currentPage - 1)}
                        disabled={currentPage === 0 || reportLoading}
                        className="px-4 py-2 text-sm font-medium bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500 transition-colors"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => fetchRetailerBonuses(currentPage + 1)}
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
                  Set date filters and click &quot;Generate Report&quot; to view retailer commission data.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>


        {/* Deposit bonus tiers management removed */}

      {/* Drilldown Modal */}
      <Modal isOpen={isDrilldownOpen} onClose={() => { setIsDrilldownOpen(false); setDrilldownData(null); setSelectedRetailerId(null); }} className="max-w-4xl">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold">Retailer Records {selectedRetailerId ? `- ${selectedRetailerId}` : ''}</h3>
            <div className="flex items-center gap-2">
              <button onClick={() => setIsDrilldownOpen(false)} className="px-3 py-1 bg-gray-200 rounded">Close</button>
            </div>
          </div>

          {drilldownLoading ? (
            <div className="py-8 text-center">Loading...</div>
          ) : drilldownData && drilldownData.items.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900/50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">ID</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Earned At</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Amount</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Contributing Deposit</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Status</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Paid At</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">MoMo</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {drilldownData.items.map((rec: BonusRecord) => (
                    <tr key={rec.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-4 py-2 text-sm text-gray-900">{rec.id}</td>
                      <td className="px-4 py-2 text-sm text-gray-700">{new Date(rec.earned_at).toLocaleString()}</td>
                      <td className="px-4 py-2 text-sm text-right font-semibold text-green-600">{formatCurrency(rec.amount)}</td>
                      <td className="px-4 py-2 text-sm text-gray-700">
                        {rec.deposit_amount != null ? (
                          <div>
                            <div className="font-semibold text-gray-900 dark:text-white">{formatCurrency(rec.deposit_amount)}</div>
                            <div className="text-xs text-gray-500">{rec.deposit_reference || '—'}{rec.deposit_date ? ` · ${new Date(rec.deposit_date).toLocaleDateString()}` : ''}</div>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-2 text-sm">
                        {rec.payout_status === 'pending' && <span className="px-2 py-1 rounded text-yellow-800 bg-yellow-100">Pending</span>}
                        {rec.payout_status === 'paid' && <span className="px-2 py-1 rounded text-green-800 bg-green-100">Paid</span>}
                        {rec.payout_status === 'failed' && <span className="px-2 py-1 rounded text-red-800 bg-red-100">Failed</span>}
                        {rec.payout_status === 'overridden' && <span className="px-2 py-1 rounded text-gray-800 bg-gray-100">Overridden</span>}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-700">{rec.paid_at ? new Date(rec.paid_at).toLocaleString() : '—'}</td>
                      <td className="px-4 py-2 text-sm text-gray-700">{rec.momo_number || '—'}</td>
                      <td className="px-4 py-2 text-sm text-right">
                        {rec.payout_status === 'failed' ? (
                          <div className="flex justify-end gap-2">
                            <button onClick={() => handleRetry(rec.id)} className="px-3 py-1 bg-blue-600 text-white rounded">Retry</button>
                            <button onClick={() => openOverride(rec.id)} className="px-3 py-1 bg-gray-200 rounded">Override</button>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Drilldown pagination */}
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-gray-700">Showing {drilldownPage * drilldownPageSize + 1} to {Math.min((drilldownPage + 1) * drilldownPageSize, drilldownData.total)} of {drilldownData.total} records</div>
                <div className="flex gap-2">
                  <button onClick={() => fetchDrilldown(selectedRetailerId as number, drilldownPage - 1)} disabled={drilldownPage === 0 || drilldownLoading} className="px-3 py-1 bg-gray-200 rounded">Previous</button>
                  <button onClick={() => fetchDrilldown(selectedRetailerId as number, drilldownPage + 1)} disabled={(drilldownPage + 1) * drilldownPageSize >= (drilldownData.total || 0) || drilldownLoading} className="px-3 py-1 bg-gray-200 rounded">Next</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">No records found for this retailer in the selected range.</div>
          )}
        </div>
      </Modal>

      {/* Override Modal */}
      <Modal isOpen={overrideModalOpen} onClose={() => setOverrideModalOpen(false)} className="max-w-lg">
        <div className="p-6">
          <h3 className="text-lg font-bold mb-2">Override Bonus Record</h3>
          <p className="text-sm text-gray-600 mb-4">Provide a note explaining why this record is being overridden (optional).</p>
          <textarea value={overrideNote} onChange={(e) => setOverrideNote(e.target.value)} className="w-full p-3 border rounded mb-4" rows={4} />
          <div className="flex justify-end gap-2">
            <button onClick={() => setOverrideModalOpen(false)} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
            <button onClick={submitOverride} className="px-4 py-2 bg-blue-600 text-white rounded">Submit Override</button>
          </div>
        </div>
      </Modal>

      </div>
  );
}
