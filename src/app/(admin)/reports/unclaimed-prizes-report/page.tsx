'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  UnclaimedSummaryReport,
  UnclaimedDetailedReport,
  UnclaimedSummaryItem,
  UnclaimedDetailedItem,
  handleAPIError,
  GameConfiguration,
  gameConfigurationAPI,
  User,
  searchAPI,
} from '@/lib/api';
import DatePicker from '@/components/form/date-picker';
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';

type ReportView = 'summary' | 'detailed';

export default function UnclaimedPrizesReportPage() {
  // View state
  const [activeView, setActiveView] = useState<ReportView>('summary');

  // Data states
  const [summaryReport, setSummaryReport] = useState<UnclaimedSummaryReport | null>(null);
  const [detailedReport, setDetailedReport] = useState<UnclaimedDetailedReport | null>(null);
  const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);
  const [lmcSearchResults, setLmcSearchResults] = useState<User[]>([]);
  const [retailerSearchResults, setRetailerSearchResults] = useState<User[]>([]);

  // Loading states
  const [loading, setLoading] = useState(false);
  const [loadingConfigurations, setLoadingConfigurations] = useState(false);
  const [_loadingLmcs, setLoadingLmcs] = useState(false);
  const [_loadingRetailers, setLoadingRetailers] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Search states
  const [lmcSearchTerm, setLmcSearchTerm] = useState('');
  const [retailerSearchTerm, setRetailerSearchTerm] = useState('');
  const [showLmcDropdown, setShowLmcDropdown] = useState(false);
  const [showRetailerDropdown, setShowRetailerDropdown] = useState(false);

  // Error state
  const [errorMessage, setErrorMessage] = useState('');

  // Filter states - Summary
  const [summaryConfigurationId, setSummaryConfigurationId] = useState<number | null>(null);
  const [summaryStartDate, setSummaryStartDate] = useState<string>('');
  const [summaryEndDate, setSummaryEndDate] = useState<string>('');

  // Filter states - Detailed
  const [detailedConfigurationId, setDetailedConfigurationId] = useState<number | null>(null);
  const [detailedStartDate, setDetailedStartDate] = useState<string>('');
  const [detailedEndDate, setDetailedEndDate] = useState<string>('');
  const [detailedLmcId, setDetailedLmcId] = useState<number | null>(null);
  const [detailedRetailerId, setDetailedRetailerId] = useState<number | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(100);

  // Fetch configurations
  const fetchConfigurations = useCallback(async () => {
    try {
      setLoadingConfigurations(true);
      const configsData = await gameConfigurationAPI.listConfigurations();
      setConfigurations(configsData);
    } catch (error) {
      console.error('Error fetching configurations:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoadingConfigurations(false);
    }
  }, []);

  // Search LMCs
  const searchLmcs = useCallback(async (searchTerm: string) => {
    try {
      setLoadingLmcs(true);
      const result = await searchAPI.searchLmcRetailers({
        search: searchTerm || null,
        skip: 0,
        limit: 50,
      });
      // Filter only LMCs
      const lmcs = result.items.filter(user => user.lmc_profile !== null);
      setLmcSearchResults(lmcs);
    } catch (error) {
      console.error('Error searching LMCs:', error);
    } finally {
      setLoadingLmcs(false);
    }
  }, []);

  // Search Retailers (with optional LMC filter)
  const searchRetailers = useCallback(async (searchTerm: string, lmcId: number | null = null) => {
    try {
      setLoadingRetailers(true);
      const result = await searchAPI.searchLmcRetailers({
        search: searchTerm || null,
        lmc_id: lmcId,
        skip: 0,
        limit: 50,
      });
      // Filter only retailers
      const retailers = result.items.filter(user => user.retailer_profile !== null);
      setRetailerSearchResults(retailers);
    } catch (error) {
      console.error('Error searching retailers:', error);
    } finally {
      setLoadingRetailers(false);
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

  // Handle Retailer search with debouncing and LMC filter
  useEffect(() => {
    const timer = setTimeout(() => {
      if (showRetailerDropdown) {
        searchRetailers(retailerSearchTerm, detailedLmcId);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [retailerSearchTerm, showRetailerDropdown, detailedLmcId, searchRetailers]);

  // Fetch Summary report
  const fetchSummaryReport = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        game_configuration_id: summaryConfigurationId,
        start_date: summaryStartDate || undefined,
        end_date: summaryEndDate || undefined,
      };

      const data = await reportsAPI.getUnclaimedSummary(params);
      setSummaryReport(data);
    } catch (error) {
      console.error('Error fetching unclaimed summary report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    itemsPerPage,
    summaryConfigurationId,
    summaryStartDate,
    summaryEndDate,
  ]);

  // Fetch Detailed report
  const fetchDetailedReport = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        game_configuration_id: detailedConfigurationId,
        start_date: detailedStartDate || undefined,
        end_date: detailedEndDate || undefined,
        lmc_id: detailedLmcId,
        retailer_id: detailedRetailerId,
      };

      const data = await reportsAPI.getUnclaimedDetailed(params);
      setDetailedReport(data);
    } catch (error) {
      console.error('Error fetching unclaimed detailed report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    itemsPerPage,
    detailedConfigurationId,
    detailedStartDate,
    detailedEndDate,
    detailedLmcId,
    detailedRetailerId,
  ]);

  // Load initial data
  useEffect(() => {
    fetchConfigurations();
  }, [fetchConfigurations]);

  // Handle view change
  const handleViewChange = (view: ReportView) => {
    setActiveView(view);
    setCurrentPage(1);
    setErrorMessage('');
    setSummaryReport(null);
    setDetailedReport(null);
  };

  // Handle load report
  const handleLoadReport = () => {
    setCurrentPage(1);
    if (activeView === 'summary') {
      fetchSummaryReport();
    } else {
      fetchDetailedReport();
    }
  };

  // Export handlers - Summary
  const handleSummaryCSVExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportUnclaimedSummaryCSV({
        game_configuration_id: summaryConfigurationId,
        start_date: summaryStartDate || undefined,
        end_date: summaryEndDate || undefined,
      });
    } catch (error) {
      console.error('CSV Export error:', error);
      setErrorMessage('Failed to export CSV report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSummaryXLSXExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportUnclaimedSummaryXLSX({
        game_configuration_id: summaryConfigurationId,
        start_date: summaryStartDate || undefined,
        end_date: summaryEndDate || undefined,
      });
    } catch (error) {
      console.error('XLSX Export error:', error);
      setErrorMessage('Failed to export XLSX report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSummaryPDFExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportUnclaimedSummaryPDF({
        game_configuration_id: summaryConfigurationId,
        start_date: summaryStartDate || undefined,
        end_date: summaryEndDate || undefined,
      });
    } catch (error) {
      console.error('PDF Export error:', error);
      setErrorMessage('Failed to export PDF report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Export handlers - Detailed
  const handleDetailedCSVExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportUnclaimedDetailedCSV({
        game_configuration_id: detailedConfigurationId,
        start_date: detailedStartDate || undefined,
        end_date: detailedEndDate || undefined,
        lmc_id: detailedLmcId,
        retailer_id: detailedRetailerId,
      });
    } catch (error) {
      console.error('CSV Export error:', error);
      setErrorMessage('Failed to export CSV report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDetailedXLSXExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportUnclaimedDetailedXLSX({
        game_configuration_id: detailedConfigurationId,
        start_date: detailedStartDate || undefined,
        end_date: detailedEndDate || undefined,
        lmc_id: detailedLmcId,
        retailer_id: detailedRetailerId,
      });
    } catch (error) {
      console.error('XLSX Export error:', error);
      setErrorMessage('Failed to export XLSX report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDetailedPDFExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportUnclaimedDetailedPDF({
        game_configuration_id: detailedConfigurationId,
        start_date: detailedStartDate || undefined,
        end_date: detailedEndDate || undefined,
        lmc_id: detailedLmcId,
        retailer_id: detailedRetailerId,
      });
    } catch (error) {
      console.error('PDF Export error:', error);
      setErrorMessage('Failed to export PDF report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Pagination
  const currentReport = activeView === 'summary' ? summaryReport : detailedReport;
  const totalItems = currentReport?.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Get current items
  const currentItems = currentReport?.items || [];

  // Sorting
  const { sortedData: sortedItems, sortConfig, requestSort } = useSortableData<UnclaimedSummaryItem | UnclaimedDetailedItem>(currentItems);

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Unclaimed Prizes Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            View summary and detailed reports of unclaimed winning tickets
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={activeView === 'summary' ? handleSummaryCSVExport : handleDetailedCSVExport}
            disabled={isExporting || !currentReport}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            {isExporting ? (
              <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg className="-ml-1 mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            )}
            Export CSV
          </button>
          <button
            onClick={activeView === 'summary' ? handleSummaryXLSXExport : handleDetailedXLSXExport}
            disabled={isExporting || !currentReport}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            {isExporting ? (
              <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg className="-ml-1 mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            )}
            Export XLSX
          </button>
          <button
            onClick={activeView === 'summary' ? handleSummaryPDFExport : handleDetailedPDFExport}
            disabled={isExporting || !currentReport}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            {isExporting ? (
              <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg className="-ml-1 mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            )}
            Export PDF
          </button>
        </div>
      </div>

      {/* View Toggle */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <div className="flex space-x-4 border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => handleViewChange('summary')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeView === 'summary'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Summary View
          </button>
          <button
            onClick={() => handleViewChange('detailed')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeView === 'detailed'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Detailed View
          </button>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          {activeView === 'summary' ? 'Summary Filters' : 'Detailed Filters'}
        </h3>

        {activeView === 'summary' ? (
          // Summary Filters
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Game Configuration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Game Configuration
                </label>
                <select
                  value={summaryConfigurationId || ''}
                  onChange={(e) => setSummaryConfigurationId(e.target.value ? Number(e.target.value) : null)}
                  disabled={loadingConfigurations}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">All Products</option>
                  {configurations.map((config) => (
                    <option key={config.id} value={config.id}>
                      {config.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Start Date */}
              <div>
                <DatePicker
                  id="summary-start-date"
                  label="Start Date"
                  defaultDate={summaryStartDate || undefined}
                  onChange={(selectedDates: Date[]) => {
                    if (selectedDates && selectedDates.length > 0) {
                      const date = selectedDates[0];
                      const formattedDate = date.toISOString().split('T')[0];
                      setSummaryStartDate(formattedDate);
                    } else {
                      setSummaryStartDate('');
                    }
                  }}
                  placeholder="Select start date"
                />
              </div>

              {/* End Date */}
              <div>
                <DatePicker
                  id="summary-end-date"
                  label="End Date"
                  defaultDate={summaryEndDate || undefined}
                  onChange={(selectedDates: Date[]) => {
                    if (selectedDates && selectedDates.length > 0) {
                      const date = selectedDates[0];
                      const formattedDate = date.toISOString().split('T')[0];
                      setSummaryEndDate(formattedDate);
                    } else {
                      setSummaryEndDate('');
                    }
                  }}
                  placeholder="Select end date"
                />
              </div>
            </div>
          </div>
        ) : (
          // Detailed Filters
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Game Configuration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Game Configuration
                </label>
                <select
                  value={detailedConfigurationId || ''}
                  onChange={(e) => setDetailedConfigurationId(e.target.value ? Number(e.target.value) : null)}
                  disabled={loadingConfigurations}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">All Products</option>
                  {configurations.map((config) => (
                    <option key={config.id} value={config.id}>
                      {config.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Start Date */}
              <div>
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
              </div>

              {/* End Date */}
              <div>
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

              {/* Retailer */}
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
                        setDetailedRetailerId(null);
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
                          setDetailedRetailerId(retailer.retailer_profile?.id || null);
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
          </div>
        )}

        {/* Load Button */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={handleLoadReport}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
          >
            {loading ? 'Loading...' : 'Load Report'}
          </button>
        </div>
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-red-800 dark:text-red-400">{errorMessage}</p>
            </div>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">
            {activeView === 'summary' ? 'Unclaimed Summary' : 'Unclaimed Details'}
          </h2>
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
              <p className="text-gray-600 dark:text-gray-400">Loading report data...</p>
            </div>
          </div>
        ) : (
          <SortableTable>
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {activeView === 'summary' ? (
                  <>
                    <SortableTableHeader
                      sortKey="product_name"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Product Name
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="event_number"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Event Number
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="total_sales"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Total Sales
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="total_win"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Total Win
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
                    <SortableTableHeader
                      sortKey="total_unpaid"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Total Unpaid
                    </SortableTableHeader>
                  </>
                ) : (
                  <>
                    <SortableTableHeader
                      sortKey="product_name"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Product Name
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="event_number"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Event Number
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="ticket_number"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Ticket Number
                    </SortableTableHeader>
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
                      sortKey="total_ticket_amount"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Ticket Amount
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="total_amount_won"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Amount Won
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="sales_date_time"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Sales Date
                    </SortableTableHeader>
                  </>
                )}
              </tr>
            </thead>
            <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {activeView === 'summary' ? (
                (sortedItems as UnclaimedSummaryItem[]).map((item, index) => (
                    <tr key={`${item.event_number}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {item.product_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {item.event_number}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          GHS {Number(item.total_sales).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-green-600 dark:text-green-400">
                          GHS {Number(item.total_win).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-blue-600 dark:text-blue-400">
                          GHS {Number(item.total_paid).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-red-600 dark:text-red-400">
                          GHS {Number(item.total_unpaid).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  (sortedItems as UnclaimedDetailedItem[]).map((item, index) => (
                    <tr key={`${item.ticket_number}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {item.product_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {item.event_number}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-mono text-blue-600 dark:text-blue-400">
                          {item.ticket_number}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {item.lmc_id}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {item.retailer_id}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          GHS {Number(item.total_ticket_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-green-600 dark:text-green-400">
                          GHS {Number(item.total_amount_won).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {new Date(item.sales_date_time).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(item.sales_date_time).toLocaleTimeString()}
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
              Click &quot;Load Report&quot; to fetch unclaimed prizes data.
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
                  if (activeView === 'summary') {
                    fetchSummaryReport();
                  } else {
                    fetchDetailedReport();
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
                  if (activeView === 'summary') {
                    fetchSummaryReport();
                  } else {
                    fetchDetailedReport();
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
