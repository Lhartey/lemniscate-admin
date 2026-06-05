'use client';

import React, { useState } from 'react';
import { bonusAPI, reportsAPI, handleAPIError, BonusPayoutResult, RetailerBonusesSummary } from '@/lib/api';
import DatePicker from "@/components/form/date-picker";
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';
import { Modal } from '@/components/ui/modal';
import { BonusTier } from '@/lib/api';
import { useEffect } from 'react';

export default function BonusPayoutsPage() {
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Bonus Report state
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<RetailerBonusesSummary | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(50);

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
      setSuccessMessage(`Bonus payout completed! Processed ${processed} records, failed ${result.failed_count || 0}.`);
    } catch (error) {
      console.error('Error triggering bonus payout:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  };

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

  // Bonus Tiers state
  const [tiers, setTiers] = useState<BonusTier[]>([]);
  const [tiersLoading, setTiersLoading] = useState(false);
  const [selectedTier, setSelectedTier] = useState<BonusTier | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const fetchTiers = async () => {
    try {
      setTiersLoading(true);
      const data = await bonusAPI.listBonusTiers();
      setTiers(data || []);
    } catch (error) {
      console.error('Error fetching bonus tiers:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setTiersLoading(false);
    }
  };

  useEffect(() => {
    fetchTiers();
  }, []);

  const openEdit = (tier: BonusTier) => {
    setSelectedTier(tier);
    setIsEditOpen(true);
  };


  const handleUpdateTier = async (updates: Partial<BonusTier>) => {
    if (!selectedTier) return;
    try {
      setLoading(true);
      const updated = await bonusAPI.updateBonusTier(selectedTier.id, updates);
      setTiers((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSuccessMessage('Bonus tier updated successfully');
      setIsEditOpen(false);
      setSelectedTier(null);
    } catch (error) {
      console.error('Error updating bonus tier:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  };

  // Edit form state
  const [editName, setEditName] = useState('');
  const [editMinDeposit, setEditMinDeposit] = useState('');
  const [editMaxDeposit, setEditMaxDeposit] = useState('');
  const [editPercentage, setEditPercentage] = useState<number | ''>('');
  const [editIsActive, setEditIsActive] = useState(true);

  useEffect(() => {
    if (selectedTier) {
      setEditName(selectedTier.name || '');
      setEditMinDeposit(selectedTier.min_deposit || '');
      setEditMaxDeposit(selectedTier.max_deposit || '');
      setEditPercentage(selectedTier.bonus_percentage ?? '');
      setEditIsActive(Boolean(selectedTier.is_active));
    } else {
      setEditName('');
      setEditMinDeposit('');
      setEditMaxDeposit('');
      setEditPercentage('');
      setEditIsActive(true);
    }
  }, [selectedTier]);

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTier) return;
    const payload: Partial<BonusTier> = {
      name: editName,
      min_deposit: String(editMinDeposit),
      max_deposit: editMaxDeposit === '' ? null : String(editMaxDeposit),
      bonus_percentage: typeof editPercentage === 'number' ? editPercentage : parseFloat(String(editPercentage || 0)),
      is_active: Boolean(editIsActive),
    };
    await handleUpdateTier(payload);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Bonus Payouts & Reports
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
              Trigger Bonus Payout
            </h2>
          </div>

          <div className="p-6">
            <div className="text-center">
  
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                Bonus Payout Job
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Process eligible pending MoMo bonus records and disburse payments.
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
                    Trigger Bonus Payout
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
              Retailer Bonus Summary Report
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
                        Total Bonuses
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
                    {sortedReportItems.map((item: any) => (
                        <tr key={item.retailer_user_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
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
                  Set date filters and click "Generate Report" to view bonus data.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>


        {/* Bonus Tiers Management */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Deposit Bonus Tiers</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={fetchTiers}
                disabled={tiersLoading}
                className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-700 rounded-lg"
              >
                {tiersLoading ? 'Loading...' : 'Refresh'}
              </button>
            </div>
          </div>

          {tiers.length === 0 ? (
            <div className="text-sm text-gray-500">No bonus tiers configured.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Min Deposit</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Max Deposit</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bonus %</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Active</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {tiers.map((tier) => (
                    <tr key={tier.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{tier.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{tier.min_deposit}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{tier.max_deposit ?? '—'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600">{tier.bonus_percentage}%</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">{tier.is_active ? <span className="text-sm text-green-600">Yes</span> : <span className="text-sm text-red-600">No</span>}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        <button
                          onClick={() => openEdit(tier)}
                          className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Edit Tier Modal */}
        <Modal isOpen={isEditOpen} onClose={() => { setIsEditOpen(false); setSelectedTier(null); }} className="max-w-lg">
          <form onSubmit={submitEdit} className="p-6 space-y-4">
            <h3 className="text-lg font-bold">Edit Bonus Tier</h3>

            <div>
              <label className="block text-sm font-medium text-gray-700">Name</label>
              <input value={editName} onChange={(e) => setEditName(e.target.value)} className="mt-1 w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-800" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Min Deposit</label>
                <input value={editMinDeposit} onChange={(e) => setEditMinDeposit(e.target.value)} className="mt-1 w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-800" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Max Deposit</label>
                <input value={editMaxDeposit} onChange={(e) => setEditMaxDeposit(e.target.value)} className="mt-1 w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-800" placeholder="Leave blank for no max" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Bonus Percentage</label>
                <input type="number" value={editPercentage as any} onChange={(e) => setEditPercentage(e.target.value === '' ? '' : Number(e.target.value))} className="mt-1 w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-800" />
              </div>
              <div className="flex items-center gap-3">
                <input id="active" type="checkbox" checked={editIsActive} onChange={(e) => setEditIsActive(e.target.checked)} />
                <label htmlFor="active" className="text-sm">Active</label>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setIsEditOpen(false); setSelectedTier(null); }} className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg">Cancel</button>
              <button type="submit" disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded-lg">{loading ? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        </Modal>

      </div>
  );
}
