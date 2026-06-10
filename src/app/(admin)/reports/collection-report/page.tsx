'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  LmcWiseCollectionReport,
  BankWiseCollectionReport,
  DetailedCollectionReport,
  LmcWiseCollectionItem,
  BankWiseCollectionItem,
  DetailedCollectionItem,
  handleAPIError,
  User,
  searchAPI,
} from '@/lib/api';
import DatePicker from '@/components/form/date-picker';
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';

type ReportView = 'lmc-wise' | 'bank-wise' | 'detailed';

export default function CollectionReportPage() {
  // View state
  const [activeView, setActiveView] = useState<ReportView>('bank-wise');

  // Data states
  const [lmcWiseReport, setLmcWiseReport] = useState<LmcWiseCollectionReport | null>(null);
  const [bankWiseReport, setBankWiseReport] = useState<BankWiseCollectionReport | null>(null);
  const [detailedReport, setDetailedReport] = useState<DetailedCollectionReport | null>(null);
  const [lmcSearchResults, setLmcSearchResults] = useState<User[]>([]);

  // Loading states
  const [loading, setLoading] = useState(false);
  const [_loadingLmcs, setLoadingLmcs] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Search states
  const [lmcSearchTerm, setLmcSearchTerm] = useState('');
  const [showLmcDropdown, setShowLmcDropdown] = useState(false);
  const [showExportDropdown, setShowExportDropdown] = useState(false);

  // Error state
  const [errorMessage, setErrorMessage] = useState('');

  // Filter states - LMC-wise Collection
  const [lmcWiseStartDate, setLmcWiseStartDate] = useState<string>('');
  const [lmcWiseEndDate, setLmcWiseEndDate] = useState<string>('');
  const [lmcWiseLmcId, setLmcWiseLmcId] = useState<number | null>(null);

  // Filter states - Bank-wise Collection
  const [bankName, setBankName] = useState<string>('');
  const [bankBranch, setBankBranch] = useState<string>('');

  // Filter states - Detailed Collection
  const [detailedStartDate, setDetailedStartDate] = useState<string>('');
  const [detailedEndDate, setDetailedEndDate] = useState<string>('');
  const [detailedLmcId, setDetailedLmcId] = useState<number | null>(null);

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

  // Handle LMC search with debouncing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (showLmcDropdown) {
        searchLmcs(lmcSearchTerm);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [lmcSearchTerm, showLmcDropdown, searchLmcs]);

  // Fetch LMC-wise Collection report
  const fetchLmcWiseCollection = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        lmc_id: lmcWiseLmcId,
        start_date: lmcWiseStartDate || null,
        end_date: lmcWiseEndDate || null,
      };

      const data = await reportsAPI.getLmcWiseCollection(params);
      setLmcWiseReport(data);
    } catch (error) {
      console.error('Error fetching LMC-wise collection report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, lmcWiseLmcId, lmcWiseStartDate, lmcWiseEndDate]);

  // Fetch Bank-wise Collection report
  const fetchBankWiseCollection = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        bank_name: bankName || null,
        bank_branch: bankBranch || null,
      };

      const data = await reportsAPI.getBankWiseCollection(params);
      setBankWiseReport(data);
    } catch (error) {
      console.error('Error fetching Bank-wise collection report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, bankName, bankBranch]);

  // Fetch Detailed Collection report
  const fetchDetailedCollection = useCallback(async () => {
    if (!detailedStartDate || !detailedEndDate) {
      setErrorMessage('Start Date and End Date are required');
      return;
    }

    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        start_date: detailedStartDate,
        end_date: detailedEndDate,
        lmc_id: detailedLmcId,
      };

      const data = await reportsAPI.getDetailedCollection(params);
      setDetailedReport(data);
    } catch (error) {
      console.error('Error fetching detailed collection report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, detailedStartDate, detailedEndDate, detailedLmcId]);

  // Export handlers for LMC-wise Collection
  const handleExportLmcWise = async (format: 'csv' | 'xlsx' | 'pdf') => {
    try {
      setExporting(true);
      setErrorMessage('');

      const params = {
        lmc_id: lmcWiseLmcId,
        start_date: lmcWiseStartDate || null,
        end_date: lmcWiseEndDate || null,
      };

      if (format === 'csv') {
        await reportsAPI.exportLmcWiseCollectionCSV(params);
      } else if (format === 'xlsx') {
        await reportsAPI.exportLmcWiseCollectionXLSX(params);
      } else {
        await reportsAPI.exportLmcWiseCollectionPDF(params);
      }
    } catch (error) {
      console.error('Error exporting LMC-wise collection report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setExporting(false);
    }
  };

  // Export handlers for Bank-wise Collection
  const handleExportBankWise = async (format: 'csv' | 'xlsx' | 'pdf') => {
    try {
      setExporting(true);
      setErrorMessage('');

      const params = {
        bank_name: bankName || null,
        bank_branch: bankBranch || null,
      };

      if (format === 'csv') {
        await reportsAPI.exportBankWiseCollectionCSV(params);
      } else if (format === 'xlsx') {
        await reportsAPI.exportBankWiseCollectionXLSX(params);
      } else {
        await reportsAPI.exportBankWiseCollectionPDF(params);
      }
    } catch (error) {
      console.error('Error exporting Bank-wise collection report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setExporting(false);
    }
  };

  // Export handlers for Detailed Collection
  const handleExportDetailed = async (format: 'csv' | 'xlsx' | 'pdf') => {
    if (!detailedStartDate || !detailedEndDate) {
      setErrorMessage('Start Date and End Date are required');
      return;
    }

    try {
      setExporting(true);
      setErrorMessage('');

      const params = {
        start_date: detailedStartDate,
        end_date: detailedEndDate,
        lmc_id: detailedLmcId,
      };

      if (format === 'csv') {
        await reportsAPI.exportDetailedCollectionCSV(params);
      } else if (format === 'xlsx') {
        await reportsAPI.exportDetailedCollectionXLSX(params);
      } else {
        await reportsAPI.exportDetailedCollectionPDF(params);
      }
    } catch (error) {
      console.error('Error exporting detailed collection report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setExporting(false);
    }
  };

  // Handle view change
  const handleViewChange = (view: ReportView) => {
    setActiveView(view);
    setCurrentPage(1);
    setErrorMessage('');
    setLmcWiseReport(null);
    setBankWiseReport(null);
    setDetailedReport(null);
    setShowExportDropdown(false);
  };

  // Pagination
  const currentReport = activeView === 'lmc-wise' ? lmcWiseReport : activeView === 'bank-wise' ? bankWiseReport : detailedReport;
  const totalItems = currentReport?.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Get current items
  const currentItems = currentReport?.results || [];

  // Sorting
  const { sortedData: sortedItems, sortConfig, requestSort } = useSortableData<LmcWiseCollectionItem | BankWiseCollectionItem | DetailedCollectionItem>(currentItems);

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
               Bank Intake Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            View bank intake reports by LMC, Bank, or Detailed breakdown
          </p>
        </div>
      </div>

      {/* View Toggle */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-1 inline-flex">
        {/* <button
          onClick={() => handleViewChange('lmc-wise')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeView === 'lmc-wise'
              ? 'bg-blue-600 text-white'
              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
          }`}
        >
          LMC-wise Collection
        </button> */}
        <button
          onClick={() => handleViewChange('bank-wise')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeView === 'bank-wise'
              ? 'bg-blue-600 text-white'
              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
          }`}
        >
          Bank-wise Collection
        </button>
        <button
          onClick={() => handleViewChange('detailed')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeView === 'detailed'
              ? 'bg-blue-600 text-white'
              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
          }`}
        >
          Detailed Collection
        </button>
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
        {activeView === 'lmc-wise' ? (
          // LMC-wise Collection Filters
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Start Date */}
              <div>
                <DatePicker
                  id="lmc-wise-start-date"
                  label="Start Date"
                  defaultDate={lmcWiseStartDate || undefined}
                  onChange={(selectedDates: Date[]) => {
                    if (selectedDates && selectedDates.length > 0) {
                      const date = selectedDates[0];
                      const formattedDate = date.toISOString().split('T')[0];
                      setLmcWiseStartDate(formattedDate);
                    } else {
                      setLmcWiseStartDate('');
                    }
                  }}
                  placeholder="Select start date"
                />
              </div>

              {/* End Date */}
              <div>
                <DatePicker
                  id="lmc-wise-end-date"
                  label="End Date"
                  defaultDate={lmcWiseEndDate || undefined}
                  onChange={(selectedDates: Date[]) => {
                    if (selectedDates && selectedDates.length > 0) {
                      const date = selectedDates[0];
                      const formattedDate = date.toISOString().split('T')[0];
                      setLmcWiseEndDate(formattedDate);
                    } else {
                      setLmcWiseEndDate('');
                    }
                  }}
                  placeholder="Select end date"
                />
              </div>

              {/* LMC */}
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
                        setLmcWiseLmcId(null);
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
                          setLmcWiseLmcId(lmc.lmc_profile?.id || null);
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
                        handleExportLmcWise('csv');
                        setShowExportDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300 rounded-t-md"
                    >
                      Export as CSV
                    </button>
                    <button
                      onClick={() => {
                        handleExportLmcWise('xlsx');
                        setShowExportDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300"
                    >
                      Export as XLSX
                    </button>
                    <button
                      onClick={() => {
                        handleExportLmcWise('pdf');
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
                onClick={fetchLmcWiseCollection}
                disabled={loading}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
              >
                {loading ? 'Loading...' : 'Load Report'}
              </button>
            </div>
          </div>
        ) : activeView === 'bank-wise' ? (
          // Bank-wise Collection Filters
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Bank Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Enter bank name..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>

              {/* Bank Branch */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Bank Branch
                </label>
                <input
                  type="text"
                  value={bankBranch}
                  onChange={(e) => setBankBranch(e.target.value)}
                  placeholder="Enter branch name..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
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
                        handleExportBankWise('csv');
                        setShowExportDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300 rounded-t-md"
                    >
                      Export as CSV
                    </button>
                    <button
                      onClick={() => {
                        handleExportBankWise('xlsx');
                        setShowExportDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300"
                    >
                      Export as XLSX
                    </button>
                    <button
                      onClick={() => {
                        handleExportBankWise('pdf');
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
                onClick={fetchBankWiseCollection}
                disabled={loading}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
              >
                {loading ? 'Loading...' : 'Load Report'}
              </button>
            </div>
          </div>
        ) : (
          // Detailed Collection Filters
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Start Date */}
              <div>
                <div className="flex items-center gap-1">
                  <DatePicker
                    id="detailed-start-date"
                    label="Start Date"
                    defaultDate={detailedStartDate || undefined}
                    onChange={(selectedDates: Date[]) => {
                      if (selectedDates && selectedDates.length > 0) {
                        const date = selectedDates[0];
                        const formattedDate = date.toISOString().split('T')[0];
                        setDetailedStartDate(formattedDate);
                      } else {
                        setDetailedStartDate('');
                      }
                    }}
                    placeholder="Select start date"
                  />
                  <span className="text-red-500 text-sm">*</span>
                </div>
              </div>

              {/* End Date */}
              <div>
                <div className="flex items-center gap-1">
                  <DatePicker
                    id="detailed-end-date"
                    label="End Date"
                    defaultDate={detailedEndDate || undefined}
                    onChange={(selectedDates: Date[]) => {
                      if (selectedDates && selectedDates.length > 0) {
                        const date = selectedDates[0];
                        const formattedDate = date.toISOString().split('T')[0];
                        setDetailedEndDate(formattedDate);
                      } else {
                        setDetailedEndDate('');
                      }
                    }}
                    placeholder="Select end date"
                  />
                  <span className="text-red-500 text-sm">*</span>
                </div>
              </div>

              {/* LMC */}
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
                        setDetailedLmcId(null);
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
                          setDetailedLmcId(lmc.lmc_profile?.id || null);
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
            </div>

            {/* Load Report and Export Buttons */}
            <div className="flex justify-end gap-3">
              <div className="relative">
                <button
                  onClick={() => setShowExportDropdown(!showExportDropdown)}
                  onBlur={() => setTimeout(() => setShowExportDropdown(false), 200)}
                  disabled={exporting || !detailedStartDate || !detailedEndDate}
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
                        handleExportDetailed('csv');
                        setShowExportDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300 rounded-t-md"
                    >
                      Export as CSV
                    </button>
                    <button
                      onClick={() => {
                        handleExportDetailed('xlsx');
                        setShowExportDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-sm text-gray-700 dark:text-gray-300"
                    >
                      Export as XLSX
                    </button>
                    <button
                      onClick={() => {
                        handleExportDetailed('pdf');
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
                onClick={fetchDetailedCollection}
                disabled={loading || !detailedStartDate || !detailedEndDate}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
              >
                {loading ? 'Loading...' : 'Load Report'}
              </button>
            </div>
          </div>
        )}
      </div>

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
                {activeView === 'lmc-wise' ? (
                  <>
                    <SortableTableHeader
                      sortKey="lmc_id"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      LMC ID
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="retailer_id"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Retailer ID
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="retailer_name"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Retailer Name
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="amount_purchased"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Amount Purchased
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="transaction_reference"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Transaction Ref
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="bank"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Bank
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="branch"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Branch
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="cashier_info"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Cashier
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="source"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Source
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="transaction_datetime"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Date/Time
                    </SortableTableHeader>
                  </>
                ) : activeView === 'bank-wise' ? (
                  <>
                    <SortableTableHeader
                      sortKey="bank_name"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Bank Name
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="bank_branch"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Branch
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="total_amount"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Total Amount
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="pending_amount"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Pending Amount
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="confirmed_amount"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Confirmed Amount
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="transaction_count"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Transaction Count
                    </SortableTableHeader>
                  </>
                ) : (
                  <>
                    <SortableTableHeader
                      sortKey="lmc_id"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      LMC ID
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="retailer_id"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Retailer ID
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="retailer_name"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Retailer Name
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="amount_purchased"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Amount
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="transaction_reference"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Transaction Ref
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="branch"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Branch
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="source"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Source
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="transaction_datetime"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Date/Time
                    </SortableTableHeader>
                  </>
                )}
              </tr>
            </thead>
            <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {activeView === 'lmc-wise' ? (
                (sortedItems as LmcWiseCollectionItem[]).map((item, index) => (
                  <tr key={`${item.transaction_reference}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.lmc_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.retailer_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{item.retailer_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-green-600 dark:text-green-400">
                        GHS {Number(item.amount_purchased).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-mono text-blue-600 dark:text-blue-400">{item.transaction_reference}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.bank}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.branch}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.cashier_info}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.source}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {new Date(item.transaction_datetime).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(item.transaction_datetime).toLocaleTimeString()}
                      </div>
                    </td>
                  </tr>
                ))
              ) : activeView === 'bank-wise' ? (
                (sortedItems as BankWiseCollectionItem[]).map((item, index) => (
                  <tr key={`${item.bank_name}-${item.bank_branch}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{item.bank_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.bank_branch}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-blue-600 dark:text-blue-400">
                        GHS {Number(item.total_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-orange-600 dark:text-orange-400">
                        GHS {Number(item.pending_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-green-600 dark:text-green-400">
                        GHS {Number(item.confirmed_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.transaction_count}</div>
                    </td>
                  </tr>
                ))
              ) : (
                (sortedItems as DetailedCollectionItem[]).map((item, index) => (
                  <tr key={`${item.transaction_reference}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.lmc_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.retailer_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{item.retailer_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-green-600 dark:text-green-400">
                        GHS {Number(item.amount_purchased).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-mono text-blue-600 dark:text-blue-400">{item.transaction_reference}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.branch}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.source}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {new Date(item.transaction_datetime).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(item.transaction_datetime).toLocaleTimeString()}
                      </div>
                    </td>
                  </tr>
                ))
              )}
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
              Click &quot;Load Report&quot; to fetch collection report data.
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
                  if (activeView === 'lmc-wise') {
                    fetchLmcWiseCollection();
                  } else if (activeView === 'bank-wise') {
                    fetchBankWiseCollection();
                  } else {
                    fetchDetailedCollection();
                  }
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
                  if (activeView === 'lmc-wise') {
                    fetchLmcWiseCollection();
                  } else if (activeView === 'bank-wise') {
                    fetchBankWiseCollection();
                  } else {
                    fetchDetailedCollection();
                  }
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
