'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  reportsAPI,
  PaymentPerProductReport,
  PaymentPerPeriodReport,
  PaymentReportItem,
  handleAPIError,
  GameConfiguration,
  gameConfigurationAPI,
  User,
  searchAPI,
} from '@/lib/api';
import DatePicker from '@/components/form/date-picker';

type ReportView = 'product' | 'period';

export default function PaymentReportsPage() {
  // View state
  const [activeView, setActiveView] = useState<ReportView>('period');

  // Data states
  const [productReport, setProductReport] = useState<PaymentPerProductReport | null>(null);
  const [periodReport, setPeriodReport] = useState<PaymentPerPeriodReport | null>(null);
  const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);
  const [lmcSearchResults, setLmcSearchResults] = useState<User[]>([]);
  const [retailerSearchResults, setRetailerSearchResults] = useState<User[]>([]);

  // Loading states
  const [loading, setLoading] = useState(false);
  const [loadingConfigurations, setLoadingConfigurations] = useState(false);
  const [loadingLmcs, setLoadingLmcs] = useState(false);
  const [loadingRetailers, setLoadingRetailers] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Search states
  const [lmcSearchTerm, setLmcSearchTerm] = useState('');
  const [retailerSearchTerm, setRetailerSearchTerm] = useState('');
  const [showLmcDropdown, setShowLmcDropdown] = useState(false);
  const [showRetailerDropdown, setShowRetailerDropdown] = useState(false);

  // Error state
  const [errorMessage, setErrorMessage] = useState('');

  // Filter states - Payment per Product
  const [selectedConfigurationId, setSelectedConfigurationId] = useState<number | null>(null);
  const [productStartDate, setProductStartDate] = useState<string>('');
  const [productEndDate, setProductEndDate] = useState<string>('');
  const [productLmcId, setProductLmcId] = useState<number | null>(null);
  const [productRetailerId, setProductRetailerId] = useState<number | null>(null);
  const [selectedLmcName, setSelectedLmcName] = useState<string>('');
  const [selectedRetailerName, setSelectedRetailerName] = useState<string>('');

  // Filter states - Payment per Period
  const [periodStartDate, setPeriodStartDate] = useState<string>('');
  const [periodEndDate, setPeriodEndDate] = useState<string>('');
  const [periodLmcId, setPeriodLmcId] = useState<number | null>(null);
  const [periodRetailerId, setPeriodRetailerId] = useState<number | null>(null);
  const [periodSelectedLmcName, setPeriodSelectedLmcName] = useState<string>('');
  const [periodSelectedRetailerName, setPeriodSelectedRetailerName] = useState<string>('');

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
      const lmcs = result.items.filter(user => user.lmc_profile !== null);
      setLmcSearchResults(lmcs);
    } catch (error) {
      console.error('Error searching LMCs:', error);
    } finally {
      setLoadingLmcs(false);
    }
  }, []);

  // Search Retailers
  const searchRetailers = useCallback(async (searchTerm: string, lmcId: number | null = null) => {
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

  // Handle Retailer search with debouncing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (showRetailerDropdown) {
        const lmcId = activeView === 'product' ? productLmcId : periodLmcId;
        searchRetailers(retailerSearchTerm, lmcId);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [retailerSearchTerm, showRetailerDropdown, productLmcId, periodLmcId, activeView, searchRetailers]);

  // Fetch Payment per Product report
  const fetchPaymentPerProduct = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        game_configuration_id: selectedConfigurationId,
        start_date: productStartDate || undefined,
        end_date: productEndDate || undefined,
        lmc_id: productLmcId,
        retailer_id: productRetailerId,
      };

      const data = await reportsAPI.getPaymentPerProduct(params);
      setProductReport(data);
    } catch (error) {
      console.error('Error fetching payment per product report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    itemsPerPage,
    selectedConfigurationId,
    productStartDate,
    productEndDate,
    productLmcId,
    productRetailerId,
  ]);

  // Fetch Payment per Period report
  const fetchPaymentPerPeriod = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        start_date: periodStartDate || undefined,
        end_date: periodEndDate || undefined,
        lmc_id: periodLmcId,
        retailer_id: periodRetailerId,
      };

      const data = await reportsAPI.getPaymentPerPeriod(params);
      setPeriodReport(data);
    } catch (error) {
      console.error('Error fetching payment per period report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    itemsPerPage,
    periodStartDate,
    periodEndDate,
    periodLmcId,
    periodRetailerId,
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
    setProductReport(null);
    setPeriodReport(null);
  };

  // Handle export
  const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
    try {
      setIsExporting(true);

      if (activeView === 'product') {
        const params = {
          game_configuration_id: selectedConfigurationId,
          start_date: productStartDate || undefined,
          end_date: productEndDate || undefined,
          lmc_id: productLmcId,
          retailer_id: productRetailerId,
          [`export_${format}`]: true,
        };
        await reportsAPI.getPaymentPerProduct(params);
      } else {
        const params = {
          start_date: periodStartDate || undefined,
          end_date: periodEndDate || undefined,
          lmc_id: periodLmcId,
          retailer_id: periodRetailerId,
          [`export_${format}`]: true,
        };
        await reportsAPI.getPaymentPerPeriod(params);
      }
    } catch (error) {
      console.error(`Export ${format} error:`, error);
      setErrorMessage(`Failed to export ${format.toUpperCase()}. Please try again.`);
    } finally {
      setIsExporting(false);
    }
  };

  // Format date and time
  const formatDateTime = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Format currency
  const formatCurrency = (amount: string) => {
    return `GHS ${parseFloat(amount).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const currentReport = activeView === 'product' ? productReport : periodReport;
  const totalPages = Math.ceil((currentReport?.total || 0) / itemsPerPage);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <Link href="/reports" className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Payment Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            View prize payment information grouped by product or period
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={() => handleExport('csv')}
            disabled={isExporting || !currentReport}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            Export CSV
          </button>
          <button
            onClick={() => handleExport('xlsx')}
            disabled={isExporting || !currentReport}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            Export Excel
          </button>
          <button
            onClick={() => handleExport('pdf')}
            disabled={isExporting || !currentReport}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            Export PDF
          </button>
        </div>
      </div>

      {/* View Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => handleViewChange('period')}
            className={`${
              activeView === 'period'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200`}
          >
            Payment Per Period
          </button>
          <button
            onClick={() => handleViewChange('product')}
            className={`${
              activeView === 'product'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200`}
          >
            Payment Per Product
          </button>
        </nav>
      </div>

      {/* Filters */}
      {activeView === 'product' ? (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Filters</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Product
              </label>
              <select
                value={selectedConfigurationId || ''}
                onChange={(e) => setSelectedConfigurationId(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                disabled={loadingConfigurations}
              >
                <option value="">All Products</option>
                {configurations.map((config) => (
                  <option key={config.id} value={config.id}>
                    {config.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Start Date
              </label>
              <DatePicker
                id="product-start-date"
                defaultDate={productStartDate}
                onChange={(selectedDates, dateStr) => setProductStartDate(dateStr)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                End Date
              </label>
              <DatePicker
                id="product-end-date"
                defaultDate={productEndDate}
                onChange={(selectedDates, dateStr) => setProductEndDate(dateStr)}
              />
            </div>
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                LMC
              </label>
              <input
                type="text"
                placeholder="Search LMC..."
                value={selectedLmcName || lmcSearchTerm}
                onChange={(e) => {
                  setLmcSearchTerm(e.target.value);
                  if (!e.target.value) {
                    setProductLmcId(null);
                    setSelectedLmcName('');
                  }
                }}
                onFocus={() => setShowLmcDropdown(true)}
                onBlur={() => setTimeout(() => setShowLmcDropdown(false), 200)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              {showLmcDropdown && lmcSearchResults.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-auto">
                  {lmcSearchResults.map((lmc) => (
                    <div
                      key={lmc.id}
                      onClick={() => {
                        setProductLmcId(lmc.id);
                        setSelectedLmcName(lmc.full_name || '');
                        setShowLmcDropdown(false);
                        setLmcSearchTerm('');
                      }}
                      className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                    >
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{lmc.full_name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">ID: {lmc.lmc_public_id}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Retailer
              </label>
              <input
                type="text"
                placeholder="Search Retailer..."
                value={selectedRetailerName || retailerSearchTerm}
                onChange={(e) => {
                  setRetailerSearchTerm(e.target.value);
                  if (!e.target.value) {
                    setProductRetailerId(null);
                    setSelectedRetailerName('');
                  }
                }}
                onFocus={() => setShowRetailerDropdown(true)}
                onBlur={() => setTimeout(() => setShowRetailerDropdown(false), 200)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              {showRetailerDropdown && retailerSearchResults.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-auto">
                  {retailerSearchResults.map((retailer) => (
                    <div
                      key={retailer.id}
                      onClick={() => {
                        setProductRetailerId(retailer.id);
                        setSelectedRetailerName(retailer.full_name || '');
                        setShowRetailerDropdown(false);
                        setRetailerSearchTerm('');
                      }}
                      className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                    >
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{retailer.full_name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">ID: {retailer.retailer_public_id}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-end">
              <button
                onClick={() => {
                  setCurrentPage(1);
                  fetchPaymentPerProduct();
                }}
                disabled={loading}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
              >
                {loading ? 'Loading...' : 'Apply Filters'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Filters</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Start Date
              </label>
              <DatePicker
                id="period-start-date"
                defaultDate={periodStartDate}
                onChange={(selectedDates, dateStr) => setPeriodStartDate(dateStr)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                End Date
              </label>
              <DatePicker
                id="period-end-date"
                defaultDate={periodEndDate}
                onChange={(selectedDates, dateStr) => setPeriodEndDate(dateStr)}
              />
            </div>
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                LMC
              </label>
              <input
                type="text"
                placeholder="Search LMC..."
                value={periodSelectedLmcName || lmcSearchTerm}
                onChange={(e) => {
                  setLmcSearchTerm(e.target.value);
                  if (!e.target.value) {
                    setPeriodLmcId(null);
                    setPeriodSelectedLmcName('');
                  }
                }}
                onFocus={() => setShowLmcDropdown(true)}
                onBlur={() => setTimeout(() => setShowLmcDropdown(false), 200)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              {showLmcDropdown && lmcSearchResults.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-auto">
                  {lmcSearchResults.map((lmc) => (
                    <div
                      key={lmc.id}
                      onClick={() => {
                        setPeriodLmcId(lmc.id);
                        setPeriodSelectedLmcName(lmc.full_name || '');
                        setShowLmcDropdown(false);
                        setLmcSearchTerm('');
                      }}
                      className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                    >
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{lmc.full_name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">ID: {lmc.lmc_public_id}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Retailer
              </label>
              <input
                type="text"
                placeholder="Search Retailer..."
                value={periodSelectedRetailerName || retailerSearchTerm}
                onChange={(e) => {
                  setRetailerSearchTerm(e.target.value);
                  if (!e.target.value) {
                    setPeriodRetailerId(null);
                    setPeriodSelectedRetailerName('');
                  }
                }}
                onFocus={() => setShowRetailerDropdown(true)}
                onBlur={() => setTimeout(() => setShowRetailerDropdown(false), 200)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              {showRetailerDropdown && retailerSearchResults.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-auto">
                  {retailerSearchResults.map((retailer) => (
                    <div
                      key={retailer.id}
                      onClick={() => {
                        setPeriodRetailerId(retailer.id);
                        setPeriodSelectedRetailerName(retailer.full_name || '');
                        setShowRetailerDropdown(false);
                        setRetailerSearchTerm('');
                      }}
                      className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                    >
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{retailer.full_name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">ID: {retailer.retailer_public_id}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-end md:col-span-2">
              <button
                onClick={() => {
                  setCurrentPage(1);
                  fetchPaymentPerPeriod();
                }}
                disabled={loading}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
              >
                {loading ? 'Loading...' : 'Apply Filters'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-red-800">{errorMessage}</p>
            </div>
          </div>
        </div>
      )}

      {/* Payment Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">
            {activeView === 'product' ? 'Payments Per Product' : 'Payments Per Period'}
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
              <p className="text-gray-600 dark:text-gray-400">Loading payment data...</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Product & Event
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Ticket Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    LMC / Retailer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Payee Information
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Payment Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Amounts
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {currentReport?.items.map((payment: PaymentReportItem, index) => (
                  <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {payment.product_name}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          Event: {payment.event_number}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {payment.ticket_number_masked}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Full: {payment.ticket_number_full}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Wins: {payment.wins_count}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm text-gray-900 dark:text-white">
                          LMC: {payment.lmc_id}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          Retailer: {payment.retailer_id}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {payment.payee_name || payment.full_name}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {payment.phone_number_or_pos_id}
                        </div>
                        {payment.id_type && payment.id_number && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {payment.id_type}: {payment.id_number}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm text-gray-900 dark:text-white">
                          {payment.payment_source}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {formatDateTime(payment.payment_time)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Sale: {formatDateTime(payment.sales_date_time)}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-green-600 dark:text-green-400">
                          {formatCurrency(payment.total_amount_won)}
                        </div>
                        {payment.total_ticket_amount_pending !== '0.00' && (
                          <div className="text-xs text-orange-600 dark:text-orange-400">
                            Pending: {formatCurrency(payment.total_ticket_amount_pending)}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {currentReport?.items.length === 0 && !loading && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No payment data found</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Try adjusting your filters to see payment information.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, currentReport?.total || 0)} of {currentReport?.total || 0} results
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
    </div>
  );
}
