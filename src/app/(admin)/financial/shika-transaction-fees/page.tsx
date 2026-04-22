'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  ShikaTransactionFeesReport,
  ShikaTransactionFeeItem,
  ShikaTransactionFeesSummary,
  ShikaTransactionFeesParams,
  ShikaTransactionFeesSummaryParams,
  handleAPIError,
} from '@/lib/api';
import { exportToExcel, exportToPDF } from '@/utils/exportUtils';
import { ExportButtons } from '@/components/common/ExportButtons';
import DatePicker from '@/components/form/date-picker';
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';
import { Modal } from '@/components/ui/modal';

export default function TransactionFeesPage() {
  const [report, setReport] = useState<ShikaTransactionFeesReport | null>(null);
  const [summary, setSummary] = useState<ShikaTransactionFeesSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(50);

  // Modal state
  const [selectedItem, setSelectedItem] = useState<ShikaTransactionFeeItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filter states
  const [feeTypeFilter, setFeeTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');

  const fetchTransactionFees = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params: ShikaTransactionFeesParams = {
        page: currentPage,
        page_size: pageSize,
      };

      if (feeTypeFilter) params.fee_type = feeTypeFilter as 'deposit' | 'withdrawal' | 'reload_service_fee' | 'inter_wallet_transfer' | 'vat';
      if (statusFilter) params.status = statusFilter as 'pending' | 'charged' | 'failed' | 'skipped';
      if (startDateFilter) params.start_date = startDateFilter;
      if (endDateFilter) params.end_date = endDateFilter;

      const data = await reportsAPI.getShikaTransactionFees(params);
      setReport(data);
    } catch (error) {
      console.error('Error fetching transaction fees:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, feeTypeFilter, statusFilter, startDateFilter, endDateFilter]);

  const fetchSummary = useCallback(async () => {
    try {
      setSummaryLoading(true);

      const params: ShikaTransactionFeesSummaryParams = {};

      if (startDateFilter) params.start_date = startDateFilter;
      if (endDateFilter) params.end_date = endDateFilter;
      if (feeTypeFilter) params.fee_type = feeTypeFilter as 'deposit' | 'withdrawal' | 'reload_service_fee' | 'inter_wallet_transfer' | 'vat';

      const data = await reportsAPI.getShikaTransactionFeesSummary(params);
      setSummary(data);
    } catch (error) {
      console.error('Error fetching transaction fees summary:', error);
    } finally {
      setSummaryLoading(false);
    }
  }, [startDateFilter, endDateFilter, feeTypeFilter]);

  useEffect(() => {
    fetchTransactionFees();
  }, [fetchTransactionFees]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const items = report?.items || [];

  // Sorting
  const { sortedData: sortedItems, sortConfig, requestSort } = useSortableData<ShikaTransactionFeeItem>(items);

  const handleClearFilters = () => {
    setFeeTypeFilter('');
    setStatusFilter('');
    setStartDateFilter('');
    setEndDateFilter('');
    setCurrentPage(1);
  };

  const handleApplyFilters = () => {
    setCurrentPage(1);
    fetchTransactionFees();
    fetchSummary();
  };

  const handleViewDetails = (item: ShikaTransactionFeeItem) => {
    setSelectedItem(item);
    setIsModalOpen(true);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (value: string | null | undefined) => {
    if (!value) return 'GHS 0.00';
    return `GHS ${parseFloat(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Special formatter for VAT fees that preserves all decimal places
  const formatVATCurrency = (value: string | null | undefined) => {
    if (!value) return 'GHS 0.00';
    const numValue = parseFloat(value);
    // Keep up to 6 decimal places for VAT fees, removing trailing zeros
    return `GHS ${numValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`;
  };

  const formatPercentage = (value: string | null | undefined) => {
    if (!value) return '0%';
    return `${parseFloat(value)}%`;
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';
    switch (status) {
      case 'charged':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'failed':
        return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
      case 'skipped':
        return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400`;
      case 'pending':
        return `${baseClasses} bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
    }
  };

  const getFeeTypeBadge = (feeType: string) => {
    const baseClasses = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';
    switch (feeType) {
      case 'deposit':
        return `${baseClasses} bg-indigo-100 text-indigo-800 dark:bg-indigo-900/20 dark:text-indigo-400`;
      case 'withdrawal':
        return `${baseClasses} bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400`;
      case 'reload_service_fee':
        return `${baseClasses} bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400`;
      case 'inter_wallet_transfer':
        return `${baseClasses} bg-teal-100 text-teal-800 dark:bg-teal-900/20 dark:text-teal-400`;
      case 'vat':
        return `${baseClasses} bg-rose-100 text-rose-800 dark:bg-rose-900/20 dark:text-rose-400`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
    }
  };

  const handleExport = async (type: 'excel' | 'pdf') => {
    if (!items.length) return;

    setIsExporting(true);
    try {
      const title = 'Shika Transaction Fees Report';
      const filterInfo = [
        feeTypeFilter && `Fee Type: ${feeTypeFilter}`,
        statusFilter && `Status: ${statusFilter}`,
        startDateFilter && `From: ${startDateFilter}`,
        endDateFilter && `To: ${endDateFilter}`,
      ]
        .filter(Boolean)
        .join(', ');

      const subtitle = `Generated on ${new Date().toLocaleString()}${filterInfo ? `\nFilters: ${filterInfo}` : ''}`;

      const columns = [
        { header: 'ID', key: 'id', width: 8 },
        { header: 'Fee Type', key: 'fee_type', width: 12 },
        { header: 'Original Amount', key: 'original_amount_formatted', width: 18 },
        { header: 'Fee %', key: 'fee_percentage', width: 10 },
        { header: 'Fee Amount', key: 'fee_amount_formatted', width: 15 },
        { header: 'Net Amount', key: 'net_amount_formatted', width: 15 },
        { header: 'Status', key: 'status', width: 12 },
        { header: 'Attempts', key: 'attempts', width: 10 },
        { header: 'Charged At', key: 'charged_at_formatted', width: 20 },
        { header: 'Created At', key: 'created_at_formatted', width: 20 },
      ];

      const data = items.map((item: ShikaTransactionFeeItem) => ({
        ...item,
        original_amount_formatted: formatCurrency(item.original_amount),
        fee_amount_formatted: formatCurrency(item.fee_amount),
        net_amount_formatted: formatCurrency(item.net_amount),
        charged_at_formatted: formatDate(item.charged_at),
        created_at_formatted: formatDate(item.created_at),
      }));

      if (type === 'excel') {
        exportToExcel({
          filename: `transaction-fees-report-${Date.now()}`,
          columns,
          data: data as unknown as Record<string, unknown>[],
          title,
          subtitle,
        });
      } else {
        exportToPDF({
          filename: `transaction-fees-report-${Date.now()}`,
          columns,
          data: data as unknown as Record<string, unknown>[],
          title,
          subtitle,
        });
      }
    } catch (error) {
      console.error('Export error:', error);
      setErrorMessage('Failed to export report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const totalPages = Math.ceil((report?.total || 0) / pageSize);

  const hasActiveFilters = feeTypeFilter || statusFilter || startDateFilter || endDateFilter;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Transaction Fees Report</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Ledger of Shika Creators transaction fee attempts for deposits, withdrawals, and VAT
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <ExportButtons onExport={handleExport} isExporting={isExporting} />
        </div>
      </div>

      {/* Summary Cards */}
      {summaryLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-3"></div>
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : summary ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Grand Total Fees Charged</div>
              <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
                {formatCurrency(summary.grand_total_fees_charged)}
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Records</div>
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                {report?.total?.toLocaleString() || 0}
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Current Deposit Fee</div>
              <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                {formatPercentage(summary.current_deposit_fee_percentage)}
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Current Withdrawal Fee</div>
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
                {formatPercentage(summary.current_withdrawal_fee_percentage)}
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Current VAT Rate</div>
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
                {formatPercentage(summary.current_vat_percentage)}
              </div>
            </div>
          </div>

          {/* Breakdown Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Deposit Breakdown */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Deposit Fees</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Total Count</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {summary.deposit_fees.count.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Original Volume</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {formatCurrency(summary.deposit_fees.total_original_amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Fees Collected</span>
                  <span className="text-sm font-medium text-green-600 dark:text-green-400">
                    {formatCurrency(summary.deposit_fees.total_fee_charged)}
                  </span>
                </div>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-3 grid grid-cols-4 gap-2 text-center">
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Charged</div>
                    <div className="text-sm font-medium text-green-600">{summary.deposit_fees.charged_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Failed</div>
                    <div className="text-sm font-medium text-red-600">{summary.deposit_fees.failed_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Skipped</div>
                    <div className="text-sm font-medium text-yellow-600">{summary.deposit_fees.skipped_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Pending</div>
                    <div className="text-sm font-medium text-blue-600">{summary.deposit_fees.pending_count}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Withdrawal Breakdown */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Withdrawal Fees</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Total Count</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {summary.withdrawal_fees.count.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Original Volume</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {formatCurrency(summary.withdrawal_fees.total_original_amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Fees Collected</span>
                  <span className="text-sm font-medium text-green-600 dark:text-green-400">
                    {formatCurrency(summary.withdrawal_fees.total_fee_charged)}
                  </span>
                </div>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-3 grid grid-cols-4 gap-2 text-center">
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Charged</div>
                    <div className="text-sm font-medium text-green-600">{summary.withdrawal_fees.charged_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Failed</div>
                    <div className="text-sm font-medium text-red-600">{summary.withdrawal_fees.failed_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Skipped</div>
                    <div className="text-sm font-medium text-yellow-600">{summary.withdrawal_fees.skipped_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Pending</div>
                    <div className="text-sm font-medium text-blue-600">{summary.withdrawal_fees.pending_count}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* VAT Breakdown */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">VAT Fees</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Total Count</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {summary.vat_fees.count.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Original Volume</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {formatVATCurrency(summary.vat_fees.total_original_amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Net Amount</span>
                  <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                    {formatVATCurrency(summary.vat_fees.total_net_amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Fees Collected</span>
                  <span className="text-sm font-medium text-green-600 dark:text-green-400">
                    {formatVATCurrency(summary.vat_fees.total_fee_charged)}
                  </span>
                </div>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-3 grid grid-cols-4 gap-2 text-center">
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Charged</div>
                    <div className="text-sm font-medium text-green-600">{summary.vat_fees.charged_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Failed</div>
                    <div className="text-sm font-medium text-red-600">{summary.vat_fees.failed_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Skipped</div>
                    <div className="text-sm font-medium text-yellow-600">{summary.vat_fees.skipped_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Pending</div>
                    <div className="text-sm font-medium text-blue-600">{summary.vat_fees.pending_count}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Search Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fee Type</label>
            <select
              value={feeTypeFilter}
              onChange={(e) => setFeeTypeFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">All</option>
              <option value="deposit">Deposit</option>
              <option value="withdrawal">Withdrawal</option>
              <option value="reload_service_fee">Reload Service Fee</option>
              <option value="inter_wallet_transfer">Inter Wallet Transfer</option>
              <option value="vat">VAT</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="charged">Charged</option>
              <option value="failed">Failed</option>
              <option value="skipped">Skipped</option>
            </select>
          </div>
          <div>
            <DatePicker
              id="txn-fees-start-date"
              label="Start Date"
              defaultDate={startDateFilter || undefined}
              onChange={(selectedDates: Date[]) => {
                if (selectedDates && selectedDates.length > 0) {
                  const date = selectedDates[0];
                  const formattedDate = date.toISOString().split('T')[0];
                  setStartDateFilter(formattedDate);
                } else {
                  setStartDateFilter('');
                }
              }}
              placeholder="Select start date"
            />
          </div>
          <div>
            <DatePicker
              id="txn-fees-end-date"
              label="End Date"
              defaultDate={endDateFilter || undefined}
              onChange={(selectedDates: Date[]) => {
                if (selectedDates && selectedDates.length > 0) {
                  const date = selectedDates[0];
                  const formattedDate = date.toISOString().split('T')[0];
                  setEndDateFilter(formattedDate);
                } else {
                  setEndDateFilter('');
                }
              }}
              placeholder="Select end date"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={handleApplyFilters}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? 'Searching...' : 'Apply Filters'}
            </button>
          </div>
        </div>
        {hasActiveFilters && (
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <span className="text-sm text-gray-600 dark:text-gray-400">Active filters:</span>
            {feeTypeFilter && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                Type: {feeTypeFilter}
              </span>
            )}
            {statusFilter && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                Status: {statusFilter}
              </span>
            )}
            {startDateFilter && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                From: {startDateFilter}
              </span>
            )}
            {endDateFilter && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                To: {endDateFilter}
              </span>
            )}
            <button
              onClick={handleClearFilters}
              className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-red-800">{errorMessage}</p>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Fees Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Transaction Fee Records</h2>
          {totalPages > 1 && (
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Page {currentPage} of {totalPages}
              </span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading transaction fees...</p>
            </div>
          </div>
        ) : (
          <SortableTable>
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <SortableTableHeader
                  sortKey="fee_type"
                  currentSortKey={sortConfig?.key as string || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Fee Type
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="original_amount"
                  currentSortKey={sortConfig?.key as string || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Original Amount
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="fee_amount"
                  currentSortKey={sortConfig?.key as string || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Fee Amount
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="status"
                  currentSortKey={sortConfig?.key as string || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Status
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="created_at"
                  currentSortKey={sortConfig?.key as string || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Date
                </SortableTableHeader>
                <SortableTableHeader>
                  Actions
                </SortableTableHeader>
              </tr>
            </thead>
            <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {sortedItems.map((item: ShikaTransactionFeeItem) => (
                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={getFeeTypeBadge(item.fee_type)}>{item.fee_type}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {item.fee_type === 'vat' ? formatVATCurrency(item.original_amount) : formatCurrency(item.original_amount)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {item.fee_type === 'vat' ? formatVATCurrency(item.fee_amount) : formatCurrency(item.fee_amount)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={getStatusBadge(item.status)}>{item.status}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500 dark:text-gray-400">{formatDate(item.created_at)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleViewDetails(item)}
                      className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </TableBody>
          </SortableTable>
        )}

        {items.length === 0 && !loading && (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No transaction fees found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {hasActiveFilters ? 'Try adjusting your search filters.' : 'No transaction fee records available.'}
            </p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, report?.total || 0)} of{' '}
              {report?.total || 0} results
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1 || loading}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-sm text-gray-700 dark:text-gray-300">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages || loading}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        className="max-w-2xl"
      >
        {selectedItem && (
          <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-gray-200 dark:border-gray-700">
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">
                  Transaction Fee Details
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  Record #{selectedItem.id}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={getFeeTypeBadge(selectedItem.fee_type)}>{selectedItem.fee_type}</span>
                <span className={getStatusBadge(selectedItem.status)}>{selectedItem.status}</span>
              </div>
            </div>

            {/* Amount Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/60 p-4 border border-gray-200 dark:border-gray-700">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Original Amount</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                  {selectedItem.fee_type === 'vat' ? formatVATCurrency(selectedItem.original_amount) : formatCurrency(selectedItem.original_amount)}
                </p>
              </div>
              <div className="rounded-xl bg-green-50 dark:bg-green-900/20 p-4 border border-green-200 dark:border-green-800/40">
                <p className="text-xs font-medium text-green-600 dark:text-green-400 uppercase tracking-wide">Fee Charged</p>
                <p className="text-lg font-bold text-green-700 dark:text-green-300 mt-1">
                  {selectedItem.fee_type === 'vat' ? formatVATCurrency(selectedItem.fee_amount) : formatCurrency(selectedItem.fee_amount)}
                </p>
              </div>
              <div className="rounded-xl bg-blue-50 dark:bg-blue-900/20 p-4 border border-blue-200 dark:border-blue-800/40">
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wide">Net Amount</p>
                <p className="text-lg font-bold text-blue-700 dark:text-blue-300 mt-1">
                  {selectedItem.fee_type === 'vat' ? formatVATCurrency(selectedItem.net_amount) : formatCurrency(selectedItem.net_amount)}
                </p>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/60 p-4 border border-gray-200 dark:border-gray-700 col-span-2 sm:col-span-1">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Fee Rate</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white mt-1">{formatPercentage(selectedItem.fee_percentage)}</p>
              </div>
            </div>

            {/* Details List */}
            <div className="mt-6 space-y-5">
              {/* Transaction Info */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide mb-3">Transaction Info</h3>
                <dl className="divide-y divide-gray-100 dark:divide-gray-700/50 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 bg-gray-50/50 dark:bg-gray-800/30">
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Correlation ID</dt>
                    <dd className="text-sm font-medium text-gray-900 dark:text-white break-all mt-1 sm:mt-0 sm:text-right sm:max-w-[60%]">{selectedItem.correlation_id}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3">
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Original Transaction ID</dt>
                    <dd className="text-sm font-medium text-gray-900 dark:text-white break-all mt-1 sm:mt-0 sm:text-right sm:max-w-[60%]">{selectedItem.original_transaction_id}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 bg-gray-50/50 dark:bg-gray-800/30">
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Retailer User ID</dt>
                    <dd className="text-sm font-medium text-gray-900 dark:text-white mt-1 sm:mt-0">{selectedItem.retailer_user_id}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3">
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Wallet Transaction ID</dt>
                    <dd className="text-sm font-medium text-gray-900 dark:text-white mt-1 sm:mt-0">{selectedItem.wallet_transaction_id}</dd>
                  </div>
                  {selectedItem.ticket_id && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 bg-gray-50/50 dark:bg-gray-800/30">
                      <dt className="text-sm text-gray-500 dark:text-gray-400">Ticket ID</dt>
                      <dd className="text-sm font-medium text-gray-900 dark:text-white mt-1 sm:mt-0">{selectedItem.ticket_id}</dd>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3">
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Attempts</dt>
                    <dd className="text-sm font-medium text-gray-900 dark:text-white mt-1 sm:mt-0">{selectedItem.attempts}</dd>
                  </div>
                </dl>
              </div>

              {/* Shika Info */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide mb-3">Shika Details</h3>
                <dl className="divide-y divide-gray-100 dark:divide-gray-700/50 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                  {selectedItem.shika_charge_id && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 bg-gray-50/50 dark:bg-gray-800/30">
                      <dt className="text-sm text-gray-500 dark:text-gray-400">Charge ID</dt>
                      <dd className="text-sm font-medium text-gray-900 dark:text-white break-all mt-1 sm:mt-0 sm:text-right sm:max-w-[60%]">{selectedItem.shika_charge_id}</dd>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3">
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Balance After</dt>
                    <dd className="text-sm font-medium text-gray-900 dark:text-white mt-1 sm:mt-0">
                      {selectedItem.shika_balance_after ? formatCurrency(selectedItem.shika_balance_after) : '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Error */}
              {selectedItem.last_error && (
                <div>
                  <h3 className="text-sm font-semibold text-red-700 dark:text-red-400 uppercase tracking-wide mb-3">Last Error</h3>
                  <div className="rounded-xl bg-red-50 dark:bg-red-900/20 p-4 border border-red-200 dark:border-red-800/40">
                    <p className="text-sm text-red-700 dark:text-red-300 break-all leading-relaxed">{selectedItem.last_error}</p>
                  </div>
                </div>
              )}

              {/* Timestamps */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide mb-3">Timestamps</h3>
                <dl className="divide-y divide-gray-100 dark:divide-gray-700/50 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 bg-gray-50/50 dark:bg-gray-800/30">
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Created</dt>
                    <dd className="text-sm font-medium text-gray-900 dark:text-white mt-1 sm:mt-0">{formatDate(selectedItem.created_at)}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3">
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Charged</dt>
                    <dd className="text-sm font-medium text-gray-900 dark:text-white mt-1 sm:mt-0">{formatDate(selectedItem.charged_at)}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 bg-gray-50/50 dark:bg-gray-800/30">
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Updated</dt>
                    <dd className="text-sm font-medium text-gray-900 dark:text-white mt-1 sm:mt-0">{formatDate(selectedItem.updated_at)}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
