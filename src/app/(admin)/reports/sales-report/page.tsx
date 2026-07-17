'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  SalesPerProductReport,
  SalesPerDayReport,
  SalesReportItem,
  SalesPerProductSummary,
  SalesPerDaySummary,
  handleAPIError,
  GameConfiguration,
  gameConfigurationAPI,
  User,
  userAPI,
  searchAPI,
  Region,
  Market,
} from '@/lib/api';
import DatePicker from '@/components/form/date-picker';
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';
import toast from 'react-hot-toast';

type ReportView = 'product' | 'day';

// const GHANA_REGIONS = [
//   'Greater Accra Region',
//   'Ashanti Region',
//   'Western Region',
//   'Volta Region',
//   'Eastern Region',
//   'Central Region',
//   'Northern Region',
//   'Upper East Region',
//   'Upper West Region',
//   'Bono Region',
//   'Bono East Region',
//   'Ahafo Region',
//   'Western North Region',
//   'Oti Region',
//   'Savannah Region',
//   'North East Region',
// ];

export default function SalesReportPage() {
  // View state
  const [activeView, setActiveView] = useState<ReportView>('product');

  // Data states
  const [productReport, setProductReport] = useState<SalesPerProductReport | null>(null);
  const [dayReport, setDayReport] = useState<SalesPerDayReport | null>(null);
  const [productSummary, setProductSummary] = useState<SalesPerProductSummary[]>([]);
  const [daySummary, setDaySummary] = useState<SalesPerDaySummary[]>([]);
  const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);
  const [lmcSearchResults, setLmcSearchResults] = useState<User[]>([]);
  const [retailerSearchResults, setRetailerSearchResults] = useState<User[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);

  // Loading states
  const [loading, setLoading] = useState(false);
  const [_loadingSummary, setLoadingSummary] = useState(false);
  const [loadingConfigurations, setLoadingConfigurations] = useState(false);
  const [_loadingLmcs, setLoadingLmcs] = useState(false);
  const [_loadingRetailers, setLoadingRetailers] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingSummary, setIsExportingSummary] = useState(false);

  // Search states
  const [lmcSearchTerm, setLmcSearchTerm] = useState('');
  const [retailerSearchTerm, setRetailerSearchTerm] = useState('');
  const [showLmcDropdown, setShowLmcDropdown] = useState(false);
  const [showRetailerDropdown, setShowRetailerDropdown] = useState(false);
  const [showProductMarketDropdown, setShowProductMarketDropdown] = useState(false);
  const [showDayMarketDropdown, setShowDayMarketDropdown] = useState(false);

  // Error state
  const [errorMessage, setErrorMessage] = useState('');

  // Filter states - Sales per Product
  const [selectedConfigurationId, setSelectedConfigurationId] = useState<number | null>(null);
  const [productStartDate, setProductStartDate] = useState<string>('');
  const [productEndDate, setProductEndDate] = useState<string>('');
  const [productLmcId, setProductLmcId] = useState<number | null>(null);
  const [productRetailerId, setProductRetailerId] = useState<number | null>(null);
  const [productRegionId, setProductRegionId] = useState<number | undefined>(undefined);
  const [productMarketIds, setProductMarketIds] = useState<number[]>([]);
  const [productGranularity, setProductGranularity] = useState<'ticket' | 'bet_line'>('ticket');

  // Filter states - Sales per Day
  const [dayStartDate, setDayStartDate] = useState<string>('');
  const [dayEndDate, setDayEndDate] = useState<string>('');
  const [dayLmcId, setDayLmcId] = useState<number | null>(null);
  const [dayRetailerId, setDayRetailerId] = useState<number | null>(null);
  const [dayRegionId, setDayRegionId] = useState<number | undefined>(undefined);
  const [dayMarketIds, setDayMarketIds] = useState<number[]>([]);
  const [dayGranularity, setDayGranularity] = useState<'ticket' | 'bet_line'>('ticket');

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

  // Fetch regions
  const fetchRegions = useCallback(async () => {
    try {
      const data = await userAPI.getRegions();
      setRegions(data);
    } catch (err) {
      console.error('Error fetching regions:', err);
      toast.error(`Failed to fetch regions: ${handleAPIError(err)}`);
    }
  }, []);

  // Fetch markets
  const fetchMarkets = useCallback(async () => {
    try {
      const data = await userAPI.getMarkets({ is_active: true });
      setMarkets(data);
    } catch (err) {
      console.error('Error fetching markets:', err);
      toast.error(`Failed to fetch markets: ${handleAPIError(err)}`);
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
        // Use the appropriate LMC ID based on active view
        const lmcId = activeView === 'product' ? productLmcId : dayLmcId;
        searchRetailers(retailerSearchTerm, lmcId);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [retailerSearchTerm, showRetailerDropdown, productLmcId, dayLmcId, activeView, searchRetailers]);

  // Fetch Sales per Product report
  const fetchSalesPerProduct = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        game_configuration_id: selectedConfigurationId,
        start_date: productStartDate || undefined,
        end_date: productEndDate || undefined,
        lmc_id: productLmcId ?? undefined,
        retailer_id: productRetailerId ?? undefined,
        region_id: productRegionId || undefined,
        market_ids: productMarketIds.length > 0 ? productMarketIds : undefined,
        granularity: productGranularity,
      };

      const data = await reportsAPI.getSalesPerProduct(params);
      setProductReport(data);
    } catch (error) {
      console.error('Error fetching sales per product report:', error);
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
    productRegionId,
    productMarketIds,
    productGranularity,
  ]);

  // Fetch Sales per Day report
  const fetchSalesPerDay = useCallback(async () => {
    if (!dayStartDate || !dayEndDate) {
      setErrorMessage('Start Date and End Date are required for Sales per Day report');
      return;
    }

    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        start_date: dayStartDate,
        end_date: dayEndDate,
        lmc_id: dayLmcId ?? undefined,
        retailer_id: dayRetailerId ?? undefined,
        region_id: dayRegionId || undefined,
        market_ids: dayMarketIds.length > 0 ? dayMarketIds : undefined,
        granularity: dayGranularity,
      };

      const data = await reportsAPI.getSalesPerDay(params);
      setDayReport(data);
    } catch (error) {
      console.error('Error fetching sales per day report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    itemsPerPage,
    dayStartDate,
    dayEndDate,
    dayLmcId,
    dayRetailerId,
    dayRegionId,
    dayMarketIds,
    dayGranularity,
  ]);

  // Fetch Sales per Product Summary only
  const fetchProductSummary = useCallback(async () => {
    try {
      setLoadingSummary(true);

      const params = {
        game_configuration_id: selectedConfigurationId,
        start_date: productStartDate || undefined,
        end_date: productEndDate || undefined,
        lmc_id: productLmcId ?? undefined,
        retailer_id: productRetailerId ?? undefined,
        region_id: productRegionId || undefined,
        market_ids: productMarketIds.length > 0 ? productMarketIds : undefined,
        granularity: productGranularity,
      };

      const data = await reportsAPI.getSalesPerProductSummary(params);
      setProductSummary(data);
    } catch (error) {
      console.error('Error fetching product summary:', error);
      toast.error('Failed to fetch summary');
    } finally {
      setLoadingSummary(false);
    }
  }, [
    selectedConfigurationId,
    productStartDate,
    productEndDate,
    productLmcId,
    productRetailerId,
    productRegionId,
    productMarketIds,
    productGranularity,
  ]);

  // Fetch Sales per Day Summary only
  const fetchDaySummary = useCallback(async () => {
    if (!dayStartDate || !dayEndDate) {
      return;
    }

    try {
      setLoadingSummary(true);

      const params = {
        start_date: dayStartDate,
        end_date: dayEndDate,
        lmc_id: dayLmcId ?? undefined,
        retailer_id: dayRetailerId ?? undefined,
        region_id: dayRegionId || undefined,
        market_ids: dayMarketIds.length > 0 ? dayMarketIds : undefined,
        granularity: dayGranularity,
      };

      const data = await reportsAPI.getSalesPerDaySummary(params);
      setDaySummary(data);
    } catch (error) {
      console.error('Error fetching day summary:', error);
      toast.error('Failed to fetch summary');
    } finally {
      setLoadingSummary(false);
    }
  }, [
    dayStartDate,
    dayEndDate,
    dayLmcId,
    dayRetailerId,
    dayRegionId,
    dayMarketIds,
    dayGranularity,
  ]);

  // Load initial data
  useEffect(() => {
    fetchConfigurations();
    fetchRegions();
    fetchMarkets();
  }, [fetchConfigurations, fetchRegions, fetchMarkets]);

  // Handle view change
  const handleViewChange = (view: ReportView) => {
    setActiveView(view);
    setCurrentPage(1);
    setErrorMessage('');
    setProductReport(null);
    setDayReport(null);
    setProductSummary([]);
    setDaySummary([]);
  };

  // Handle load report
  const handleLoadReport = () => {
    setCurrentPage(1);
    if (activeView === 'product') {
      fetchSalesPerProduct();
      fetchProductSummary();
    } else {
      fetchSalesPerDay();
      fetchDaySummary();
    }
  };

  // Export handlers - Product
  const handleProductCSVExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportSalesPerProductCSV({
        game_configuration_id: selectedConfigurationId,
        start_date: productStartDate || undefined,
        end_date: productEndDate || undefined,
        lmc_id: productLmcId ?? undefined,
        retailer_id: productRetailerId ?? undefined,
        region_id: productRegionId || undefined,
        market_ids: productMarketIds.length > 0 ? productMarketIds : undefined,
        granularity: productGranularity,
      });
    } catch (error) {
      console.error('CSV Export error:', error);
      setErrorMessage('Failed to export CSV report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleProductXLSXExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportSalesPerProductXLSX({
        game_configuration_id: selectedConfigurationId,
        start_date: productStartDate || undefined,
        end_date: productEndDate || undefined,
        lmc_id: productLmcId ?? undefined,
        retailer_id: productRetailerId ?? undefined,
        region_id: productRegionId || undefined,
        market_ids: productMarketIds.length > 0 ? productMarketIds : undefined,
        granularity: productGranularity,
      });
    } catch (error) {
      console.error('XLSX Export error:', error);
      setErrorMessage('Failed to export XLSX report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleProductPDFExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportSalesPerProductPDF({
        game_configuration_id: selectedConfigurationId,
        start_date: productStartDate || undefined,
        end_date: productEndDate || undefined,
        lmc_id: productLmcId ?? undefined,
        retailer_id: productRetailerId ?? undefined,
        region_id: productRegionId || undefined,
        market_ids: productMarketIds.length > 0 ? productMarketIds : undefined,
        granularity: productGranularity,
      });
    } catch (error) {
      console.error('PDF Export error:', error);
      setErrorMessage('Failed to export PDF report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Export handlers - Day
  const handleDayCSVExport = async () => {
    if (!dayStartDate || !dayEndDate) return;
    setIsExporting(true);
    try {
      await reportsAPI.exportSalesPerDayCSV({
        start_date: dayStartDate,
        end_date: dayEndDate,
        lmc_id: dayLmcId ?? undefined,
        retailer_id: dayRetailerId ?? undefined,
        region_id: dayRegionId || undefined,
        market_ids: dayMarketIds.length > 0 ? dayMarketIds : undefined,
        granularity: dayGranularity,
      });
    } catch (error) {
      console.error('CSV Export error:', error);
      setErrorMessage('Failed to export CSV report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDayXLSXExport = async () => {
    if (!dayStartDate || !dayEndDate) return;
    setIsExporting(true);
    try {
      await reportsAPI.exportSalesPerDayXLSX({
        start_date: dayStartDate,
        end_date: dayEndDate,
        lmc_id: dayLmcId ?? undefined,
        retailer_id: dayRetailerId ?? undefined,
        region_id: dayRegionId || undefined,
        market_ids: dayMarketIds.length > 0 ? dayMarketIds : undefined,
        granularity: dayGranularity,
      });
    } catch (error) {
      console.error('XLSX Export error:', error);
      setErrorMessage('Failed to export XLSX report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDayPDFExport = async () => {
    if (!dayStartDate || !dayEndDate) return;
    setIsExporting(true);
    try {
      await reportsAPI.exportSalesPerDayPDF({
        start_date: dayStartDate,
        end_date: dayEndDate,
        lmc_id: dayLmcId ?? undefined,
        retailer_id: dayRetailerId ?? undefined,
        region_id: dayRegionId || undefined,
        market_ids: dayMarketIds.length > 0 ? dayMarketIds : undefined,
        granularity: dayGranularity,
      });
    } catch (error) {
      console.error('PDF Export error:', error);
      setErrorMessage('Failed to export PDF report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Export Summary handlers
  const handleExportProductSummary = async () => {
    if (productSummary.length === 0) {
      toast.error('No summary data to export');
      return;
    }

    setIsExportingSummary(true);
    try {
      // Create CSV content
      const headers = ['Product Name', 'Total Tickets', 'Valid Tickets', 'Cancelled Tickets', 'Total Sales Amount', 'Total Ticket Count'];
      const rows = productSummary.map(item => [
        item.product_name,
        item.total_tickets,
        item.valid_tickets,
        item.cancelled_tickets,
        item.total_sales_amount,
        item.total_bets,
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sales-per-product-summary-${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Summary exported successfully');
    } catch (error) {
      console.error('Summary export error:', error);
      toast.error('Failed to export summary');
    } finally {
      setIsExportingSummary(false);
    }
  };

  const handleExportDaySummary = async () => {
    if (daySummary.length === 0) {
      toast.error('No summary data to export');
      return;
    }

    setIsExportingSummary(true);
    try {
      // Create CSV content
      const headers = ['Sales Date', 'Total Tickets', 'Valid Tickets', 'Cancelled Tickets', 'Total Sales Amount', 'Total Ticket Count', 'Products Count'];
      const rows = daySummary.map(item => [
        item.sales_date,
        item.total_tickets,
        item.valid_tickets,
        item.cancelled_tickets,
        item.total_sales_amount,
        item.total_bets,
        item.products_count,
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sales-per-day-summary-${dayStartDate}-to-${dayEndDate}-${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Summary exported successfully');
    } catch (error) {
      console.error('Summary export error:', error);
      toast.error('Failed to export summary');
    } finally {
      setIsExportingSummary(false);
    }
  };

  // Get status badge styling
  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    switch (status.toLowerCase()) {
      case 'valid':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'cancelled':
        return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
      case 'pending':
        return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
    }
  };

  // Pagination
  const currentReport = activeView === 'product' ? productReport : dayReport;
  // Granularity backing the table currently on screen — Unit Price only exists per bet line.
  const activeGranularity = activeView === 'product' ? productGranularity : dayGranularity;
  const totalItems = currentReport?.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Get current items
  const currentItems = currentReport?.items || [];

  // Sorting
  const { sortedData: sortedItems, sortConfig, requestSort } = useSortableData<SalesReportItem>(currentItems);

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Sales Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Detailed sales information grouped by product or aggregated by day
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={activeView === 'product' ? handleProductCSVExport : handleDayCSVExport}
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
            onClick={activeView === 'product' ? handleProductXLSXExport : handleDayXLSXExport}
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
            onClick={activeView === 'product' ? handleProductPDFExport : handleDayPDFExport}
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
            onClick={() => handleViewChange('product')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeView === 'product'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Sales per Product
          </button>
          <button
            onClick={() => handleViewChange('day')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeView === 'day'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Sales per Day
          </button>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">
            {activeView === 'product' ? 'Filter by Product' : 'Filter by Day'}
          </h3>

          {/* Granularity Toggle */}
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">View by:</span>
            <div className="inline-flex rounded-md shadow-sm" role="group">
              <button
                type="button"
                onClick={() => activeView === 'product' ? setProductGranularity('ticket') : setDayGranularity('ticket')}
                className={`px-4 py-2 text-sm font-medium border rounded-l-lg transition-colors ${
                  (activeView === 'product' ? productGranularity : dayGranularity) === 'ticket'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600'
                }`}
              >
                Per Ticket
              </button>
              <button
                type="button"
                onClick={() => activeView === 'product' ? setProductGranularity('bet_line') : setDayGranularity('bet_line')}
                className={`px-4 py-2 text-sm font-medium border rounded-r-lg transition-colors ${
                  (activeView === 'product' ? productGranularity : dayGranularity) === 'bet_line'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600'
                }`}
              >
                Per Bet
              </button>
            </div>
          </div>
        </div>

        {activeView === 'product' ? (
          // Sales per Product Filters
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Game Configuration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Game Configuration
                </label>
                <select
                  value={selectedConfigurationId || ''}
                  onChange={(e) => setSelectedConfigurationId(e.target.value ? Number(e.target.value) : null)}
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
                  id="sales-product-start-date"
                  label="Start Date"
                  defaultDate={productStartDate || undefined}
                  onChange={(selectedDates: Date[]) => {
                    if (selectedDates && selectedDates.length > 0) {
                      const date = selectedDates[0];
                      const formattedDate = date.toISOString().split('T')[0];
                      setProductStartDate(formattedDate);
                    } else {
                      setProductStartDate('');
                    }
                  }}
                  placeholder="Select start date"
                />
              </div>

              {/* End Date */}
              <div>
                <DatePicker
                  id="sales-product-end-date"
                  label="End Date"
                  defaultDate={productEndDate || undefined}
                  onChange={(selectedDates: Date[]) => {
                    if (selectedDates && selectedDates.length > 0) {
                      const date = selectedDates[0];
                      const formattedDate = date.toISOString().split('T')[0];
                      setProductEndDate(formattedDate);
                    } else {
                      setProductEndDate('');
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
                        setProductLmcId(null);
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
                          setProductLmcId(lmc.lmc_profile?.id || null);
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
                        setProductRetailerId(null);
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
                          setProductRetailerId(retailer.retailer_profile?.id || null);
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

              {/* Region */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Region
                </label>
                <select
                  value={productRegionId || ''}
                  onChange={(e) => {
                    const regionId = e.target.value ? Number(e.target.value) : undefined;
                    setProductRegionId(regionId);
                    // Clear markets when region is selected
                    if (regionId) {
                      setProductMarketIds([]);
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">All Regions</option>
                  {regions.map((region) => (
                    <option key={region.id} value={region.id}>
                      {region.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Markets Row (only show if region is not selected) */}
            {!productRegionId && markets.length > 0 && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Markets (select multiple)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={productMarketIds.map(id => markets.find(m => m.id === id)?.name).filter(Boolean).join(', ')}
                    onClick={() => setShowProductMarketDropdown(!showProductMarketDropdown)}
                    placeholder="Click to select markets..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white cursor-pointer"
                  />
                  {showProductMarketDropdown && (
                    <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      <div className="p-2">
                        {markets.map(market => (
                          <label
                            key={market.id}
                            className="flex items-center space-x-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 rounded cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={productMarketIds.includes(market.id)}
                              onChange={() => {
                                const newSelection = productMarketIds.includes(market.id)
                                  ? productMarketIds.filter(id => id !== market.id)
                                  : [...productMarketIds, market.id];
                                setProductMarketIds(newSelection);
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">{market.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          // Sales per Day Filters
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Start Date */}
              <div>
                <div className="flex items-center gap-1">
                  <DatePicker
                    id="sales-day-start-date"
                    label="Start Date"
                    defaultDate={dayStartDate || undefined}
                    onChange={(selectedDates: Date[]) => {
                      if (selectedDates && selectedDates.length > 0) {
                        const date = selectedDates[0];
                        const formattedDate = date.toISOString().split('T')[0];
                        setDayStartDate(formattedDate);
                      } else {
                        setDayStartDate('');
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
                    id="sales-day-end-date"
                    label="End Date"
                    defaultDate={dayEndDate || undefined}
                    onChange={(selectedDates: Date[]) => {
                      if (selectedDates && selectedDates.length > 0) {
                        const date = selectedDates[0];
                        const formattedDate = date.toISOString().split('T')[0];
                        setDayEndDate(formattedDate);
                      } else {
                        setDayEndDate('');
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
                        setDayLmcId(null);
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
                          setDayLmcId(lmc.lmc_profile?.id || null);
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
                        setDayRetailerId(null);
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
                          setDayRetailerId(retailer.retailer_profile?.id || null);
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

              {/* Region */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Region
                </label>
                <select
                  value={dayRegionId || ''}
                  onChange={(e) => {
                    const regionId = e.target.value ? Number(e.target.value) : undefined;
                    setDayRegionId(regionId);
                    // Clear markets when region is selected
                    if (regionId) {
                      setDayMarketIds([]);
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">All Regions</option>
                  {regions.map((region) => (
                    <option key={region.id} value={region.id}>
                      {region.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Markets Row (only show if region is not selected) */}
            {!dayRegionId && markets.length > 0 && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Markets (select multiple)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={dayMarketIds.map(id => markets.find(m => m.id === id)?.name).filter(Boolean).join(', ')}
                    onClick={() => setShowDayMarketDropdown(!showDayMarketDropdown)}
                    placeholder="Click to select markets..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white cursor-pointer"
                  />
                  {showDayMarketDropdown && (
                    <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      <div className="p-2">
                        {markets.map(market => (
                          <label
                            key={market.id}
                            className="flex items-center space-x-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 rounded cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={dayMarketIds.includes(market.id)}
                              onChange={() => {
                                const newSelection = dayMarketIds.includes(market.id)
                                  ? dayMarketIds.filter(id => id !== market.id)
                                  : [...dayMarketIds, market.id];
                                setDayMarketIds(newSelection);
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">{market.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Load Button */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={handleLoadReport}
            disabled={loading || (activeView === 'day' && (!dayStartDate || !dayEndDate))}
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

      {/* Summary Cards */}
      {(productSummary.length > 0 || daySummary.length > 0) && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Summary</h3>
            <button
              onClick={activeView === 'product' ? handleExportProductSummary : handleExportDaySummary}
              disabled={isExportingSummary || (activeView === 'product' ? productSummary.length === 0 : daySummary.length === 0)}
              className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
            >
              {isExportingSummary ? (
                <svg className="animate-spin -ml-0.5 mr-2 h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <svg className="-ml-0.5 mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              )}
              Export Summary
            </button>
          </div>

          {activeView === 'product' && productSummary.length > 0 && (
            <div className="space-y-6">
              {productSummary.map((product, index) => (
                <div key={index} className="border-b border-gray-200 dark:border-gray-700 last:border-0 pb-6 last:pb-0">
                  <h4 className="text-md font-semibold text-gray-800 dark:text-gray-200 mb-3">
                    {product.product_name}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-blue-700 dark:text-blue-400">Total Tickets</div>
                      <div className="text-xl font-bold text-blue-900 dark:text-blue-300 mt-1">
                        {product.total_tickets.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-green-700 dark:text-green-400">Valid Tickets</div>
                      <div className="text-xl font-bold text-green-900 dark:text-green-300 mt-1">
                        {product.valid_tickets.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-red-700 dark:text-red-400">Cancelled Tickets</div>
                      <div className="text-xl font-bold text-red-900 dark:text-red-300 mt-1">
                        {product.cancelled_tickets.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-purple-700 dark:text-purple-400">Total Sales Amount</div>
                      <div className="text-xl font-bold text-purple-900 dark:text-purple-300 mt-1">
                        GHS {Number(product.total_sales_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-indigo-700 dark:text-indigo-400">Total Ticket Count</div>
                      <div className="text-xl font-bold text-indigo-900 dark:text-indigo-300 mt-1">
                        {product.total_bets.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeView === 'day' && daySummary.length > 0 && (
            <div className="space-y-6">
              {daySummary.map((day, index) => (
                <div key={index} className="border-b border-gray-200 dark:border-gray-700 last:border-0 pb-6 last:pb-0">
                  <h4 className="text-md font-semibold text-gray-800 dark:text-gray-200 mb-3">
                    {new Date(day.sales_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-blue-700 dark:text-blue-400">Total Tickets</div>
                      <div className="text-xl font-bold text-blue-900 dark:text-blue-300 mt-1">
                        {day.total_tickets.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-green-700 dark:text-green-400">Valid Tickets</div>
                      <div className="text-xl font-bold text-green-900 dark:text-green-300 mt-1">
                        {day.valid_tickets.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-red-700 dark:text-red-400">Cancelled Tickets</div>
                      <div className="text-xl font-bold text-red-900 dark:text-red-300 mt-1">
                        {day.cancelled_tickets.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-purple-700 dark:text-purple-400">Total Sales Amount</div>
                      <div className="text-xl font-bold text-purple-900 dark:text-purple-300 mt-1">
                        GHS {Number(day.total_sales_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-indigo-700 dark:text-indigo-400">Total Ticket Count</div>
                      <div className="text-xl font-bold text-indigo-900 dark:text-indigo-300 mt-1">
                        {day.total_bets.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-teal-50 dark:bg-teal-900/20 p-4 rounded-lg">
                      <div className="text-sm font-medium text-teal-700 dark:text-teal-400">Products Count</div>
                      <div className="text-xl font-bold text-teal-900 dark:text-teal-300 mt-1">
                        {day.products_count.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Sales Details</h2>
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
                  sortKey="ticket_number_masked"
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
                  sortKey="market_name"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Market
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="stake_numbers"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Stake Numbers
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="stake_type"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Stake Type
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="bets"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Ticket Count
                </SortableTableHeader>
                {activeGranularity === 'bet_line' && (
                  <SortableTableHeader
                    sortKey="unit_price"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Unit Price
                  </SortableTableHeader>
                )}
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
                  sortKey="status"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Status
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
              </tr>
            </thead>
            <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {sortedItems.map((item: SalesReportItem, index: number) => (
                  <tr key={`${item.ticket_number_masked}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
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
                        {item.ticket_number_masked}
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
                        {item.market_name || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {item.stake_numbers}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {item.stake_type}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {item.number_of_bets}
                      </div>
                    </td>
                    {/* Order must match the headers above: Unit Price, then Ticket Amount. */}
                    {activeGranularity === 'bet_line' && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {item.unit_price ? `GHS ${Number(item.unit_price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'N/A'}
                        </div>
                      </td>
                    )}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        GHS {Number(item.total_ticket_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={getStatusBadge(item.status)}>
                        {item.status}
                      </span>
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
              Click &quot;Load Report&quot; to fetch sales report data.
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
                  if (activeView === 'product') {
                    fetchSalesPerProduct();
                  } else {
                    fetchSalesPerDay();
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
                  if (activeView === 'product') {
                    fetchSalesPerProduct();
                  } else {
                    fetchSalesPerDay();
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
