'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  DepositsReport,
  DepositsReportItem,
  handleAPIError,
  User,
  searchAPI,
} from '@/lib/api';
import DatePicker from '@/components/form/date-picker';
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';
import { GHANA_REGIONS } from '@/constants/regions';

const MOMO_PROVIDERS = ['MTN', 'TELECEL', 'AIRTELTIGO'];
const STATUS_OPTIONS = ['pending', 'completed', 'failed', 'cancelled'];

export default function DepositsReportPage() {
  // Data states
  const [depositsReport, setDepositsReport] = useState<DepositsReport | null>(null);
  const [lmcSearchResults, setLmcSearchResults] = useState<User[]>([]);
  const [retailerSearchResults, setRetailerSearchResults] = useState<User[]>([]);

  // Loading states
  const [loading, setLoading] = useState(false);
  const [loadingLmcs, setLoadingLmcs] = useState(false);
  const [loadingRetailers, setLoadingRetailers] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Search states
  const [lmcSearchTerm, setLmcSearchTerm] = useState('');
  const [retailerSearchTerm, setRetailerSearchTerm] = useState('');
  const [showLmcDropdown, setShowLmcDropdown] = useState(false);
  const [showRetailerDropdown, setShowRetailerDropdown] = useState(false);
  const [showExportDropdown, setShowExportDropdown] = useState(false);

  // Error state
  const [errorMessage, setErrorMessage] = useState('');

  // Filter states
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [region, setRegion] = useState<string>('');
  const [lmcId, setLmcId] = useState<number | null>(null);
  const [retailerId, setRetailerId] = useState<number | null>(null);
  const [momoProvider, setMomoProvider] = useState<string>('');
  const [minAmount, setMinAmount] = useState<string>('');
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [status, setStatus] = useState<string>('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(100);

  // Search LMCs
  const searchLmcs = useCallback(async (searchTerm: string) => {
    try {
      setLoadingLmcs(true);
      const result = await searchAPI.searchLmcRetailers({
        search: searchTerm || null,
        skip: 0,
        limit: 50,
      });
      const lmcs = result.items.filter(user => user.lmc_profile !== null);
      setLmcSearchResults(lmcs);
    } catch (error) {
      console.error('Error searching LMCs:', error);
    } finally {
      setLoadingLmcs(false);
    }
  }, []);

  // Search Retailers
  const searchRetailers = useCallback(async (searchTerm: string) => {
    try {
      setLoadingRetailers(true);
      const result = await searchAPI.searchLmcRetailers({
        search: searchTerm || null,
        lmc_id: lmcId,
        skip: 0,
        limit: 50,
      });
      const retailers = result.items.filter(user => user.retailer_profile !== null);
      setRetailerSearchResults(retailers);
    } catch (error) {
      console.error('Error searching retailers:', error);
    } finally {
      setLoadingRetailers(false);
    }
  }, [lmcId]);

  // Handle LMC search with debouncing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (showLmcDropdown) {
        searchLmcs(lmcSearchTerm);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [lmcSearchTerm, showLmcDropdown, searchLmcs]);

  // Handle Retailer search with debouncing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (showRetailerDropdown) {
        searchRetailers(retailerSearchTerm);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [retailerSearchTerm, showRetailerDropdown, searchRetailers]);

  // Fetch Deposits Report
  const fetchDepositsReport = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        start_date: startDate || null,
        end_date: endDate || null,
        region: region || null,
        lmc_id: lmcId,
        retailer_id: retailerId,
        momo_provider: momoProvider || null,
        min_amount: minAmount ? parseFloat(minAmount) : null,
        max_amount: maxAmount ? parseFloat(maxAmount) : null,
        status: status || null,
      };

      const data = await reportsAPI.getDepositsReport(params);
      setDepositsReport(data);
    } catch (error) {
      console.error('Error fetching deposits report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, startDate, endDate, region, lmcId, retailerId, momoProvider, minAmount, maxAmount, status]);

  // Export handlers
  const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
    try {
      setExporting(true);
      setErrorMessage('');

      const params = {
        start_date: startDate || null,
        end_date: endDate || null,
        region: region || null,
        lmc_id: lmcId,
        retailer_id: retailerId,
        momo_provider: momoProvider || null,
        min_amount: minAmount ? parseFloat(minAmount) : null,
        max_amount: maxAmount ? parseFloat(maxAmount) : null,
        status: status || null,
      };

      if (format === 'csv') {
        await reportsAPI.exportDepositsReportCSV(params);
      } else if (format === 'xlsx') {
        await reportsAPI.exportDepositsReportXLSX(params);
      } else {
        await reportsAPI.exportDepositsReportPDF(params);
      }
    } catch (error) {
      console.error('Error exporting deposits report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setExporting(false);
    }
  };

  // Pagination
  const totalItems = depositsReport?.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Get current items
  const currentItems = depositsReport?.items || [];

  // Calculate summary from current items
  const summary = currentItems.reduce((acc, item) => {
    acc.total_amount += item.amount;
    if (item.status === 'completed') acc.total_completed += item.amount;
    if (item.status === 'pending') acc.total_pending += item.amount;
    if (item.status === 'failed') acc.total_failed += item.amount;
    return acc;
  }, { total_amount: 0, total_completed: 0, total_pending: 0, total_failed: 0 });

  // Sorting
  const { sortedData: sortedItems, sortConfig, requestSort } = useSortableData<DepositsReportItem>(currentItems);

  // Reset retailer when LMC changes
  useEffect(() => {
    setRetailerId(null);
    setRetailerSearchTerm('');
  }, [lmcId]);

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Deposits Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Comprehensive deposits report with filtering and export capabilities
          </p>
        </div>
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-red-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm text-red-800 dark:text-red-200">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="space-y-4">
          {/* Date Range and Region */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <DatePicker
                id="start-date"
                label="Start Date"
                defaultDate={startDate || undefined}
                onChange={(selectedDates: Date[]) => {
                  if (selectedDates && selectedDates.length > 0) {
                    const date = selectedDates[0];
                    const formattedDate = date.toISOString().split('T')[0];
                    setStartDate(formattedDate);
                  } else {
                    setStartDate('');
                  }
                }}
                placeholder="Select start date"
              />
            </div>

            <div>
              <DatePicker
                id="end-date"
                label="End Date"
                defaultDate={endDate || undefined}
                onChange={(selectedDates: Date[]) => {
                  if (selectedDates && selectedDates.length > 0) {
                    const date = selectedDates[0];
                    const formattedDate = date.toISOString().split('T')[0];
                    setEndDate(formattedDate);
                  } else {
                    setEndDate('');
                  }
                }}
                placeholder="Select end date"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Region
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="">All Regions</option>
                {GHANA_REGIONS.map((regionOption) => (
                  <option key={regionOption} value={regionOption}>
                    {regionOption}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* LMC and Retailer */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                LMC
              </label>
              <input
                type="text"
                value={lmcSearchTerm}
                onChange={(e) => setLmcSearchTerm(e.target.value)}
                onFocus={() => setShowLmcDropdown(true)}
                onBlur={() => setTimeout(() => setShowLmcDropdown(false), 200)}
                placeholder="Search LMC..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              {showLmcDropdown && lmcSearchResults.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-auto">
                  <button
                    onClick={() => {
                      setLmcId(null);
                      setLmcSearchTerm('');
                      setShowLmcDropdown(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300"
                  >
                    All LMCs
                  </button>
                  {lmcSearchResults.map((lmc) => (
                    <button
                      key={lmc.id}
                      onClick={() => {
                        setLmcId(lmc.lmc_profile?.id || null);
                        setLmcSearchTerm(lmc.lmc_profile?.business_name || lmc.email || '');
                        setShowLmcDropdown(false);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300"
                    >
                      {lmc.lmc_profile?.business_name || lmc.email}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Retailer
              </label>
              <input
                type="text"
                value={retailerSearchTerm}
                onChange={(e) => setRetailerSearchTerm(e.target.value)}
                onFocus={() => setShowRetailerDropdown(true)}
                onBlur={() => setTimeout(() => setShowRetailerDropdown(false), 200)}
                placeholder="Search retailer..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              {showRetailerDropdown && retailerSearchResults.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-auto">
                  <button
                    onClick={() => {
                      setRetailerId(null);
                      setRetailerSearchTerm('');
                      setShowRetailerDropdown(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300"
                  >
                    All Retailers
                  </button>
                  {retailerSearchResults.map((retailer) => (
                    <button
                      key={retailer.id}
                      onClick={() => {
                        setRetailerId(retailer.retailer_profile?.id || null);
                        setRetailerSearchTerm(retailer.retailer_profile?.full_name || retailer.email || '');
                        setShowRetailerDropdown(false);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300"
                    >
                      {retailer.retailer_profile?.full_name || retailer.email}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* MoMo Provider and Amount Range */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                MoMo Provider
              </label>
              <select
                value={momoProvider}
                onChange={(e) => setMomoProvider(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="">All Providers</option>
                {MOMO_PROVIDERS.map(provider => (
                  <option key={provider} value={provider}>{provider}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Min Amount
              </label>
              <input
                type="number"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                placeholder="0.00"
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Max Amount
              </label>
              <input
                type="number"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                placeholder="0.00"
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
          </div>

          {/* Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="">All Status</option>
                {STATUS_OPTIONS.map(statusOption => (
                  <option key={statusOption} value={statusOption}>
                    {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Load Report and Export Buttons */}
          <div className="flex justify-end gap-3">
            <div className="relative">
              <button
                onClick={() => setShowExportDropdown(!showExportDropdown)}
                onBlur={() => setTimeout(() => setShowExportDropdown(false), 200)}
                disabled={exporting}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 transition-colors flex items-center gap-2"
              >
                {exporting ? 'Exporting...' : 'Export'}
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {showExportDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg z-10">
                  <button
                    onClick={() => {
                      handleExport('csv');
                      setShowExportDropdown(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300 rounded-t-md"
                  >
                    Export as CSV
                  </button>
                  <button
                    onClick={() => {
                      handleExport('xlsx');
                      setShowExportDropdown(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300"
                  >
                    Export as XLSX
                  </button>
                  <button
                    onClick={() => {
                      handleExport('pdf');
                      setShowExportDropdown(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300 rounded-b-md"
                  >
                    Export as PDF
                  </button>
                </div>
              )}
            </div>
            <button
              onClick={fetchDepositsReport}
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Loading...' : 'Load Report'}
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      {depositsReport && currentItems.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Amount (Page)</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              GHS {Number(summary.total_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Completed (Page)</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              GHS {Number(summary.total_completed).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Pending (Page)</p>
            <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              GHS {Number(summary.total_pending).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Failed (Page)</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
              GHS {Number(summary.total_failed).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      )}

      {/* Report Data Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading report data...</p>
            </div>
          </div>
        ) : (
          <SortableTable>
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <SortableTableHeader
                  sortKey="reference_id"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Reference ID
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="user_role"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Role
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="lmc_business_name"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  LMC
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="retailer_full_name"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Retailer
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="retailer_region"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Region
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="amount"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Amount
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="payout_wallet_provider"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Provider
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="status"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Status
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="created_at"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Date/Time
                </SortableTableHeader>
              </tr>
            </thead>
            <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {sortedItems.map((item, index) => (
                <tr key={`${item.id}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-mono text-blue-600 dark:text-blue-400">{item.reference_id}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white capitalize">{item.user_role}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">{item.lmc_business_name || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">{item.retailer_full_name || '-'}</div>
                    {item.retailer_public_id && (
                      <div className="text-xs text-gray-500 dark:text-gray-400">{item.retailer_public_id}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">{item.retailer_region || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-green-600 dark:text-green-400">
                      GHS {Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">{item.payout_wallet_provider || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      item.status === 'completed'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                        : item.status === 'pending' || item.status === 'initiated'
                        ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                        : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                    }`}>
                      {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {new Date(item.created_at).toLocaleDateString()}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(item.created_at).toLocaleTimeString()}
                    </div>
                  </td>
                </tr>
              ))}
            </TableBody>
          </SortableTable>
        )}

        {(!currentItems || currentItems.length === 0) && !loading && (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No data</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Click &quot;Load Report&quot; to fetch deposits report data.
            </p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} results
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => {
                  setCurrentPage(Math.max(1, currentPage - 1));
                  fetchDepositsReport();
                }}
                disabled={currentPage === 1 || loading}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-sm text-gray-700 dark:text-gray-300">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => {
                  setCurrentPage(Math.min(totalPages, currentPage + 1));
                  fetchDepositsReport();
                }}
                disabled={currentPage === totalPages || loading}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
