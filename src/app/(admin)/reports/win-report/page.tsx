'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  WinsPerProductReport,
  WinsPerPeriodReport,
  WinReportItem,
  handleAPIError,
  GameTemplate,
  templateAPI,
  GameConfiguration,
  gameConfigurationAPI,
  User,
  userAPI,
  searchAPI,
  Region,
  Market,
  ticketAPI,
} from '@/lib/api';
import DatePicker from '@/components/form/date-picker';
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';
import { Modal } from '@/components/ui/modal';
import toast from 'react-hot-toast';

type ReportView = 'product' | 'period';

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

export default function WinReportPage() {
  // View state
  const [activeView, setActiveView] = useState<ReportView>('product');

  // Data states
  const [productReport, setProductReport] = useState<WinsPerProductReport | null>(null);
  const [periodReport, setPeriodReport] = useState<WinsPerPeriodReport | null>(null);
  const [templates, setTemplates] = useState<GameTemplate[]>([]);
  const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);
  const [lmcSearchResults, setLmcSearchResults] = useState<User[]>([]);
  const [retailerSearchResults, setRetailerSearchResults] = useState<User[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);

  // Loading states
  const [loading, setLoading] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [loadingConfigurations, setLoadingConfigurations] = useState(false);
  const [_loadingLmcs, setLoadingLmcs] = useState(false);
  const [_loadingRetailers, setLoadingRetailers] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Search states
  const [lmcSearchTerm, setLmcSearchTerm] = useState('');
  const [retailerSearchTerm, setRetailerSearchTerm] = useState('');
  const [showLmcDropdown, setShowLmcDropdown] = useState(false);
  const [showRetailerDropdown, setShowRetailerDropdown] = useState(false);
  const [showProductMarketDropdown, setShowProductMarketDropdown] = useState(false);
  const [showPeriodMarketDropdown, setShowPeriodMarketDropdown] = useState(false);

  // Error state
  const [errorMessage, setErrorMessage] = useState('');

  // Filter states - Wins per Product
  const [selectedProductTemplateId, setSelectedProductTemplateId] = useState<number | null>(null);
  const [selectedProductTemplateName, setSelectedProductTemplateName] = useState<string>('');
  const [selectedProductConfigurationId, setSelectedProductConfigurationId] = useState<number | null>(null);
  const [productStartDate, setProductStartDate] = useState<string>('');
  const [productEndDate, setProductEndDate] = useState<string>('');
  const [productLmcId, setProductLmcId] = useState<number | null>(null);
  const [productRetailerId, setProductRetailerId] = useState<number | null>(null);
  const [productRegionId, setProductRegionId] = useState<number | undefined>(undefined);
  const [productMarketIds, setProductMarketIds] = useState<number[]>([]);
  const [productPaymentMethod, setProductPaymentMethod] = useState<string>('');

  // Filter states - Wins per Period
  const [selectedPeriodTemplateId, setSelectedPeriodTemplateId] = useState<number | null>(null);
  const [selectedPeriodTemplateName, setSelectedPeriodTemplateName] = useState<string>('');
  const [selectedPeriodConfigurationId, setSelectedPeriodConfigurationId] = useState<number | null>(null);
  const [periodStartDate, setPeriodStartDate] = useState<string>('');
  const [periodEndDate, setPeriodEndDate] = useState<string>('');
  const [periodLmcId, setPeriodLmcId] = useState<number | null>(null);
  const [periodRetailerId, setPeriodRetailerId] = useState<number | null>(null);
  const [periodRegionId, setPeriodRegionId] = useState<number | undefined>(undefined);
  const [periodMarketIds, setPeriodMarketIds] = useState<number[]>([]);
  const [periodPaymentMethod, setPeriodPaymentMethod] = useState<string>('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(100);

  // Granularity toggle state
  const [granularity, setGranularity] = useState<'ticket' | 'bet_line'>('ticket');
  

  // Ban/Unban modal states
  const [showBanModal, setShowBanModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<WinReportItem | null>(null);
  const [banReason, setBanReason] = useState('');
  const [banLoading, setBanLoading] = useState(false);

  // Unban modal states  
  const [showUnbanModal, setShowUnbanModal] = useState(false);
  const [unbanLoading, setUnbanLoading] = useState(false);

  // Fetch game templates and configurations
  const fetchTemplatesAndConfigurations = useCallback(async () => {
    try {
      setLoadingTemplates(true);
      setLoadingConfigurations(true);

      const [templatesData, configurationsData] = await Promise.all([
        templateAPI.listTemplates(),
        gameConfigurationAPI.listConfigurations()
      ]);

      setTemplates(templatesData);
      setConfigurations(configurationsData);
    } catch (error) {
      console.error('Error fetching templates and configurations:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoadingTemplates(false);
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
        const lmcId = activeView === 'product' ? productLmcId : periodLmcId;
        searchRetailers(retailerSearchTerm, lmcId);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [retailerSearchTerm, showRetailerDropdown, productLmcId, periodLmcId, activeView, searchRetailers]);

  // Fetch Wins per Product report
  const fetchWinsPerProduct = useCallback(async (overrideGranularity?: 'ticket' | 'bet_line') => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        // If configuration is selected, use game_configuration_id
        // Otherwise, if template is selected, use game_template_name
        ...(selectedProductConfigurationId
          ? { game_configuration_id: selectedProductConfigurationId }
          : selectedProductTemplateName
            ? { game_template_name: selectedProductTemplateName }
            : {}
        ),
        start_date: productStartDate || undefined,
        end_date: productEndDate || undefined,
        lmc_id: productLmcId ?? undefined,
        retailer_id: productRetailerId ?? undefined,
        region_id: productRegionId || undefined,
        market_ids: productMarketIds.length > 0 ? productMarketIds : undefined,
        payment_method: productPaymentMethod || undefined,
  granularity: overrideGranularity ?? granularity,
      };

      const data = await reportsAPI.getWinsPerProduct(params);
      setProductReport(data);
    } catch (error) {
      console.error('Error fetching wins per product report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    itemsPerPage,
    selectedProductConfigurationId,
    selectedProductTemplateName,
    productStartDate,
    productEndDate,
    productLmcId,
    productRetailerId,
    productRegionId,
    productMarketIds,
    productPaymentMethod,
    granularity,
    
  ]);

  // Fetch Wins per Period report
  const fetchWinsPerPeriod = useCallback(async (overrideGranularity?: 'ticket' | 'bet_line') => {
    if (!periodStartDate || !periodEndDate) {
      setErrorMessage('Start Date and End Date are required for Wins per Period report');
      return;
    }

    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        // If configuration is selected, use game_configuration_id
        // Otherwise, if template is selected, use game_template_name
        ...(selectedPeriodConfigurationId
          ? { game_configuration_id: selectedPeriodConfigurationId }
          : selectedPeriodTemplateName
            ? { game_template_name: selectedPeriodTemplateName }
            : {}
        ),
        start_date: periodStartDate,
        end_date: periodEndDate,
        lmc_id: periodLmcId ?? undefined,
        retailer_id: periodRetailerId ?? undefined,
        region_id: periodRegionId || undefined,
        market_ids: periodMarketIds.length > 0 ? periodMarketIds : undefined,
        payment_method: periodPaymentMethod || undefined,
  granularity: overrideGranularity ?? granularity,
      };

      const data = await reportsAPI.getWinsPerPeriod(params);
      setPeriodReport(data);
    } catch (error) {
      console.error('Error fetching wins per period report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    itemsPerPage,
    selectedPeriodConfigurationId,
    selectedPeriodTemplateName,
    periodStartDate,
    periodEndDate,
    periodLmcId,
    periodRetailerId,
    periodRegionId,
    periodMarketIds,
    periodPaymentMethod,
    granularity,
    
  ]);

  // Load initial data
  useEffect(() => {
    fetchTemplatesAndConfigurations();
    fetchRegions();
    fetchMarkets();
  }, [fetchTemplatesAndConfigurations, fetchRegions, fetchMarkets]);

  // Handle view change
  const handleViewChange = (view: ReportView) => {
    setActiveView(view);
    setCurrentPage(1);
    setErrorMessage('');
    setProductReport(null);
    setPeriodReport(null);
  };

  // Handle load report
  const handleLoadReport = () => {
    setCurrentPage(1);
    if (activeView === 'product') {
      fetchWinsPerProduct();
    } else {
      fetchWinsPerPeriod();
    }
  };

  // Export handlers - Product
  const handleProductCSVExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportWinsPerProductCSV({
        ...(selectedProductConfigurationId
          ? { game_configuration_id: selectedProductConfigurationId }
          : selectedProductTemplateName
            ? { game_template_name: selectedProductTemplateName }
            : {}
        ),
        start_date: productStartDate || undefined,
        end_date: productEndDate || undefined,
        lmc_id: productLmcId ?? undefined,
        retailer_id: productRetailerId ?? undefined,
        region_id: productRegionId || undefined,
        market_ids: productMarketIds.length > 0 ? productMarketIds : undefined,
        payment_method: productPaymentMethod || undefined,
        granularity: granularity,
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
      await reportsAPI.exportWinsPerProductXLSX({
        ...(selectedProductConfigurationId
          ? { game_configuration_id: selectedProductConfigurationId }
          : selectedProductTemplateName
            ? { game_template_name: selectedProductTemplateName }
            : {}
        ),
        start_date: productStartDate || undefined,
        end_date: productEndDate || undefined,
        lmc_id: productLmcId ?? undefined,
        retailer_id: productRetailerId ?? undefined,
        region_id: productRegionId || undefined,
        market_ids: productMarketIds.length > 0 ? productMarketIds : undefined,
        payment_method: productPaymentMethod || undefined,
        granularity: granularity,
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
      await reportsAPI.exportWinsPerProductPDF({
        ...(selectedProductConfigurationId
          ? { game_configuration_id: selectedProductConfigurationId }
          : selectedProductTemplateName
            ? { game_template_name: selectedProductTemplateName }
            : {}
        ),
        start_date: productStartDate || undefined,
        end_date: productEndDate || undefined,
        lmc_id: productLmcId ?? undefined,
        retailer_id: productRetailerId ?? undefined,
        region_id: productRegionId || undefined,
        market_ids: productMarketIds.length > 0 ? productMarketIds : undefined,
        payment_method: productPaymentMethod || undefined,
        granularity: granularity,
      });
    } catch (error) {
      console.error('PDF Export error:', error);
      setErrorMessage('Failed to export PDF report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Export handlers - Period
  const handlePeriodCSVExport = async () => {
    if (!periodStartDate || !periodEndDate) return;
    setIsExporting(true);
    try {
      await reportsAPI.exportWinsPerPeriodCSV({
        ...(selectedPeriodConfigurationId
          ? { game_configuration_id: selectedPeriodConfigurationId }
          : selectedPeriodTemplateName
            ? { game_template_name: selectedPeriodTemplateName }
            : {}
        ),
        start_date: periodStartDate,
        end_date: periodEndDate,
        lmc_id: periodLmcId ?? undefined,
        retailer_id: periodRetailerId ?? undefined,
        region_id: periodRegionId || undefined,
        market_ids: periodMarketIds.length > 0 ? periodMarketIds : undefined,
        payment_method: periodPaymentMethod || undefined,
        granularity: granularity,
      });
    } catch (error) {
      console.error('CSV Export error:', error);
      setErrorMessage('Failed to export CSV report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePeriodXLSXExport = async () => {
    if (!periodStartDate || !periodEndDate) return;
    setIsExporting(true);
    try {
      await reportsAPI.exportWinsPerPeriodXLSX({
        ...(selectedPeriodConfigurationId
          ? { game_configuration_id: selectedPeriodConfigurationId }
          : selectedPeriodTemplateName
            ? { game_template_name: selectedPeriodTemplateName }
            : {}
        ),
        start_date: periodStartDate,
        end_date: periodEndDate,
        lmc_id: periodLmcId ?? undefined,
        retailer_id: periodRetailerId ?? undefined,
        region_id: periodRegionId || undefined,
        market_ids: periodMarketIds.length > 0 ? periodMarketIds : undefined,
        payment_method: periodPaymentMethod || undefined,
        granularity: granularity,
      });
    } catch (error) {
      console.error('XLSX Export error:', error);
      setErrorMessage('Failed to export XLSX report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePeriodPDFExport = async () => {
    if (!periodStartDate || !periodEndDate) return;
    setIsExporting(true);
    try {
      await reportsAPI.exportWinsPerPeriodPDF({
        ...(selectedPeriodConfigurationId
          ? { game_configuration_id: selectedPeriodConfigurationId }
          : selectedPeriodTemplateName
            ? { game_template_name: selectedPeriodTemplateName }
            : {}
        ),
        start_date: periodStartDate,
        end_date: periodEndDate,
        lmc_id: periodLmcId ?? undefined,
        retailer_id: periodRetailerId ?? undefined,
        region_id: periodRegionId || undefined,
        market_ids: periodMarketIds.length > 0 ? periodMarketIds : undefined,
        payment_method: periodPaymentMethod || undefined,
        granularity: granularity,
      });
    } catch (error) {
      console.error('PDF Export error:', error);
      setErrorMessage('Failed to export PDF report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Ban ticket functionality
  const handleBanTicket = async () => {
    if (!selectedTicket) return;
    if (!banReason.trim() || banReason.trim().length < 10) {
      toast.error('Please enter a reason (at least 10 characters)');
      return;
    }

    try {
      setBanLoading(true);
      // prefer public id, fallback to masked or numeric ticket fields
  const ticketIdForApi = selectedTicket.ticket_public_id || selectedTicket.ticket_number_masked || (selectedTicket as unknown as Record<string, string | undefined>)['ticket_number_full'] || (selectedTicket as unknown as Record<string, string | undefined>)['ticket_number'] || '';
      const result = await ticketAPI.banTicket(ticketIdForApi, { reason: banReason.trim(), ticket_number: selectedTicket.ticket_number_masked || ticketIdForApi });
      toast.success(result.message || 'Ticket banned successfully');
      setShowBanModal(false);
      setSelectedTicket(null);
      setBanReason('');
      
      // Refresh the current report
      if (activeView === 'product') {
        fetchWinsPerProduct();
      } else {
        fetchWinsPerPeriod();
      }
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setBanLoading(false);
    }
  };

  // Unban ticket functionality
  const handleUnbanTicket = async () => {
    if (!selectedTicket) return;

    try {
      setUnbanLoading(true);
      const ticketIdForApi = selectedTicket.ticket_public_id || selectedTicket.ticket_number_masked || (selectedTicket as unknown as Record<string, string | undefined>)['ticket_number_full'] || (selectedTicket as unknown as Record<string, string | undefined>)['ticket_number'] || '';
      const result = await ticketAPI.unbanTicket(ticketIdForApi);
      toast.success(result.message || 'Ticket unbanned successfully');
      setShowUnbanModal(false);
      setSelectedTicket(null);
      
      // Refresh the current report
      if (activeView === 'product') {
        fetchWinsPerProduct();
      } else {
        fetchWinsPerPeriod();
      }
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setUnbanLoading(false);
    }
  };

  // Get status badge styling
  const getWinStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    switch (status.toLowerCase()) {
      case 'pending':
        return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400`;
      case 'claimed':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
      case 'expired':
        return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
    }
  };

  // Pagination
  const currentReport = activeView === 'product' ? productReport : periodReport;
  const totalItems = currentReport?.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Get current items
  const currentItems = currentReport?.items || [];

  // Sorting
  const { sortedData: sortedItems, sortConfig, requestSort } = useSortableData<WinReportItem>(currentItems);

  // Helper function to render ban/unban buttons based on ticket status
  const renderTicketActionButton = (item: WinReportItem) => {
    // Check if ticket is banned - ban_status is boolean
    const isBanned = item.ban_status === true;
    
    if (isBanned) {
      return (
        <button
          onClick={() => {
            setSelectedTicket(item);
            setShowUnbanModal(true);
          }}
          className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors duration-200"
        >
          Unban
        </button>
      );
    } else {
      return (
        <button
          onClick={() => {
            setSelectedTicket(item);
            setShowBanModal(true);
          }}
          className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors duration-200"
        >
          Ban
        </button>
      );
    }
  };
  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Win Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Detailed report of winning tickets grouped by product or period
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={activeView === 'product' ? handleProductCSVExport : handlePeriodCSVExport}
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
            onClick={activeView === 'product' ? handleProductXLSXExport : handlePeriodXLSXExport}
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
            onClick={activeView === 'product' ? handleProductPDFExport : handlePeriodPDFExport}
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
            Wins per Product
          </button>
          <button
            onClick={() => handleViewChange('period')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeView === 'period'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Wins per Period
          </button>
        </div>
        
        {/* Granularity Toggle */}
        <div className="mt-6 flex items-center space-x-4">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">View by:</span>
          <div className="flex rounded-lg border border-gray-200 dark:border-gray-600 overflow-hidden">
            <button
              onClick={() => {
                setGranularity('ticket');
                setCurrentPage(1); // Reset pagination when changing granularity
                // Reload report for the new granularity
                if (activeView === 'product') {
                  fetchWinsPerProduct('ticket');
                } else {
                  fetchWinsPerPeriod('ticket');
                }
              }}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                granularity === 'ticket'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
              }`}
            >
              Per Ticket
            </button>
            <button
              onClick={() => {
                setGranularity('bet_line');
                setCurrentPage(1); // Reset pagination when changing granularity
                // Reload report for the new granularity
                if (activeView === 'product') {
                  fetchWinsPerProduct('bet_line');
                } else {
                  fetchWinsPerPeriod('bet_line');
                }
              }}
              className={`px-4 py-2 text-sm font-medium border-l border-gray-200 dark:border-gray-600 transition-colors ${
                granularity === 'bet_line'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
              }`}
            >
              Per Bet
            </button>
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {granularity === 'ticket' ? 'Shows one row per ticket' : 'Shows one row per individual bet line'}
          </span>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          {activeView === 'product' ? 'Filter by Product' : 'Filter by Period'}
        </h3>

        {activeView === 'product' ? (
          // Wins per Product Filters
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Game Template */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Game Template
                </label>
                <select
                  value={selectedProductTemplateId || ''}
                  onChange={(e) => {
                    const templateId = e.target.value ? Number(e.target.value) : null;
                    const selectedTemplate = templates.find(t => t.id === templateId);
                    setSelectedProductTemplateId(templateId);
                    setSelectedProductTemplateName(selectedTemplate?.name || '');
                    setSelectedProductConfigurationId(null); // Reset configuration when template changes
                  }}
                  disabled={loadingTemplates}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">All Templates</option>
                  {templates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Game Configuration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Game Configuration
                </label>
                <select
                  value={selectedProductConfigurationId || ''}
                  onChange={(e) => setSelectedProductConfigurationId(e.target.value ? Number(e.target.value) : null)}
                  disabled={loadingConfigurations || !selectedProductTemplateId}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">All Configurations</option>
                  {configurations
                    .filter(config => !selectedProductTemplateId || config.template.id === selectedProductTemplateId)
                    .map((config) => (
                      <option key={config.id} value={config.id}>
                        {config.name}
                      </option>
                    ))}
                </select>
              </div>

              {/* Start Date */}
              <div>
                <DatePicker
                  id="product-start-date"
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
                  id="product-end-date"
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

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Payment Method
                </label>
                <select
                  value={productPaymentMethod}
                  onChange={(e) => setProductPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">All Methods</option>
                  <option value="cash_payout">Cash Payout</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="pos">POS</option>
                  <option value="cheque">Cheque</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Payment Method
                </label>
                <select
                  value={periodPaymentMethod}
                  onChange={(e) => setPeriodPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">All Methods</option>
                  <option value="cash_payout">Cash Payout</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="pos">POS</option>
                  <option value="cheque">Cheque</option>
                  <option value="mixed">Mixed</option>
                </select>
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
          // Wins per Period Filters
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Game Template */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Game Template
                </label>
                <select
                  value={selectedPeriodTemplateId || ''}
                  onChange={(e) => {
                    const templateId = e.target.value ? Number(e.target.value) : null;
                    const selectedTemplate = templates.find(t => t.id === templateId);
                    setSelectedPeriodTemplateId(templateId);
                    setSelectedPeriodTemplateName(selectedTemplate?.name || '');
                    setSelectedPeriodConfigurationId(null); // Reset configuration when template changes
                  }}
                  disabled={loadingTemplates}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">All Templates</option>
                  {templates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Game Configuration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Game Configuration
                </label>
                <select
                  value={selectedPeriodConfigurationId || ''}
                  onChange={(e) => setSelectedPeriodConfigurationId(e.target.value ? Number(e.target.value) : null)}
                  disabled={loadingConfigurations || !selectedPeriodTemplateId}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">All Configurations</option>
                  {configurations
                    .filter(config => !selectedPeriodTemplateId || config.template.id === selectedPeriodTemplateId)
                    .map((config) => (
                      <option key={config.id} value={config.id}>
                        {config.name}
                      </option>
                    ))}
                </select>
              </div>

              {/* Start Date */}
              <div>
                <div className="flex items-center gap-1 mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Start Date
                  </label>
                  <span className="text-red-500 text-sm">*</span>
                </div>
                <DatePicker
                  id="period-start-date"
                  label=""
                  defaultDate={periodStartDate || undefined}
                  onChange={(selectedDates: Date[]) => {
                    if (selectedDates && selectedDates.length > 0) {
                      const date = selectedDates[0];
                      const formattedDate = date.toISOString().split('T')[0];
                      setPeriodStartDate(formattedDate);
                    } else {
                      setPeriodStartDate('');
                    }
                  }}
                  placeholder="Select start date"
                />
              </div>

              {/* End Date */}
              <div>
                <div className="flex items-center gap-1 mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    End Date
                  </label>
                  <span className="text-red-500 text-sm">*</span>
                </div>
                <DatePicker
                  id="period-end-date"
                  label=""
                  defaultDate={periodEndDate || undefined}
                  onChange={(selectedDates: Date[]) => {
                    if (selectedDates && selectedDates.length > 0) {
                      const date = selectedDates[0];
                      const formattedDate = date.toISOString().split('T')[0];
                      setPeriodEndDate(formattedDate);
                    } else {
                      setPeriodEndDate('');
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
                        setPeriodLmcId(null);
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
                          setPeriodLmcId(lmc.lmc_profile?.id || null);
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
                        setPeriodRetailerId(null);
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
                          setPeriodRetailerId(retailer.retailer_profile?.id || null);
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
                  value={periodRegionId || ''}
                  onChange={(e) => {
                    const regionId = e.target.value ? Number(e.target.value) : undefined;
                    setPeriodRegionId(regionId);
                    // Clear markets when region is selected
                    if (regionId) {
                      setPeriodMarketIds([]);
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
            {!periodRegionId && markets.length > 0 && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Markets (select multiple)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={periodMarketIds.map(id => markets.find(m => m.id === id)?.name).filter(Boolean).join(', ')}
                    onClick={() => setShowPeriodMarketDropdown(!showPeriodMarketDropdown)}
                    placeholder="Click to select markets..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white cursor-pointer"
                  />
                  {showPeriodMarketDropdown && (
                    <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      <div className="p-2">
                        {markets.map(market => (
                          <label
                            key={market.id}
                            className="flex items-center space-x-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 rounded cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={periodMarketIds.includes(market.id)}
                              onChange={() => {
                                const newSelection = periodMarketIds.includes(market.id)
                                  ? periodMarketIds.filter(id => id !== market.id)
                                  : [...periodMarketIds, market.id];
                                setPeriodMarketIds(newSelection);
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
            disabled={loading || (activeView === 'period' && (!periodStartDate || !periodEndDate))}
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

      {/* Product Summary Cards */}
      {currentReport && activeView === 'product' && productReport?.overall_summary && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Overall Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-blue-700 dark:text-blue-400">Total Sales</div>
              <div className="text-xl font-bold text-blue-900 dark:text-blue-300 mt-1">
                GHS {Number(productReport.overall_summary.total_sales).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-green-700 dark:text-green-400">Total Winnings</div>
              <div className="text-xl font-bold text-green-900 dark:text-green-300 mt-1">
                GHS {Number(productReport.overall_summary.total_winnings).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-purple-700 dark:text-purple-400">Total Tickets</div>
              <div className="text-xl font-bold text-purple-900 dark:text-purple-300 mt-1">
                {productReport.overall_summary.total_tickets.toLocaleString()}
              </div>
            </div>
            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-yellow-700 dark:text-yellow-400">Winning Tickets</div>
              <div className="text-xl font-bold text-yellow-900 dark:text-yellow-300 mt-1">
                {productReport.overall_summary.total_winning_tickets.toLocaleString()}
              </div>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-red-700 dark:text-red-400">Unclaimed Tickets</div>
              <div className="text-xl font-bold text-red-900 dark:text-red-300 mt-1">
                {productReport.overall_summary.total_unclaimed_tickets.toLocaleString()}
              </div>
            </div>
            <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-indigo-700 dark:text-indigo-400">PPR</div>
              <div className="text-xl font-bold text-indigo-900 dark:text-indigo-300 mt-1">
                {Number(productReport.overall_summary.ppr).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Period Summary Cards */}
      {currentReport && activeView === 'period' && periodReport?.summary && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Summary</h3>
          <div className="mb-3">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Period: {new Date(periodReport.summary.period_start).toLocaleDateString()} - {new Date(periodReport.summary.period_end).toLocaleDateString()}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-blue-700 dark:text-blue-400">Total Wins</div>
              <div className="text-xl font-bold text-blue-900 dark:text-blue-300 mt-1">
                {periodReport.summary.total_wins.toLocaleString()}
              </div>
            </div>
            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-yellow-700 dark:text-yellow-400">Pending Wins</div>
              <div className="text-xl font-bold text-yellow-900 dark:text-yellow-300 mt-1">
                {periodReport.summary.pending_wins.toLocaleString()}
              </div>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-green-700 dark:text-green-400">Claimed Wins</div>
              <div className="text-xl font-bold text-green-900 dark:text-green-300 mt-1">
                {periodReport.summary.claimed_wins.toLocaleString()}
              </div>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-red-700 dark:text-red-400">Expired Wins</div>
              <div className="text-xl font-bold text-red-900 dark:text-red-300 mt-1">
                {periodReport.summary.expired_wins.toLocaleString()}
              </div>
            </div>
            <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-purple-700 dark:text-purple-400">Total Amount Won</div>
              <div className="text-xl font-bold text-purple-900 dark:text-purple-300 mt-1">
                GHS {Number(periodReport.summary.total_amount_won).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-indigo-700 dark:text-indigo-400">Total Sales Amount</div>
              <div className="text-xl font-bold text-indigo-900 dark:text-indigo-300 mt-1">
                GHS {Number(periodReport.summary.total_sales_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="bg-teal-50 dark:bg-teal-900/20 p-4 rounded-lg">
              <div className="text-sm font-medium text-teal-700 dark:text-teal-400">Products Count</div>
              <div className="text-xl font-bold text-teal-900 dark:text-teal-300 mt-1">
                {periodReport.summary.products_count.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Winning Tickets</h2>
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
                  sortKey="draw_name"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Product Name
                </SortableTableHeader>
                {/* <SortableTableHeader
                  sortKey="event_number"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Event Number
                </SortableTableHeader> */}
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
                  sortKey="staked_numbers"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Staked Numbers
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="bet_type"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Bet Type
                </SortableTableHeader>
                {granularity === 'bet_line' ? (
                  <>
                    <SortableTableHeader
                      sortKey="matched_numbers"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Matched
                    </SortableTableHeader>
                    <SortableTableHeader
                      sortKey="winning_numbers"
                      currentSortKey={sortConfig?.key || null}
                      sortDirection={sortConfig?.direction || null}
                      onSort={requestSort}
                      sortable={true}
                    >
                      Winning Numbers
                    </SortableTableHeader>
                  </>
                ) : granularity === 'ticket' ? (
                  <SortableTableHeader
                    sortKey="winning_numbers"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Winning Numbers
                  </SortableTableHeader>
                ) : null}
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
                  sortKey="sales_region"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Region
                </SortableTableHeader>
                {granularity === 'bet_line' && (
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
                  sortKey="ticket_sales_amount"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Sales Amount
                </SortableTableHeader>
                {granularity === 'ticket' ? (
                  <SortableTableHeader
                    sortKey="total_amount_won"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Amount Won
                  </SortableTableHeader>
                ) : granularity === 'bet_line' ? (
                  <SortableTableHeader
                    sortKey="line_winning_amount"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Line Win
                  </SortableTableHeader>
                ) : null}
                <SortableTableHeader
                  sortKey="win_status"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Status
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="payment_method"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Payment Method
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
                <SortableTableHeader>
                  Actions
                </SortableTableHeader>
              </tr>
            </thead>
            <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {sortedItems.map((item: WinReportItem, index: number) => {
                // Get product name from item, or use fallback from selected filters
                return (
                  <tr key={`${item.ticket_number_masked}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.game_type}
                      </div>
                    </td>
                    {/* <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {item.event_number}
                      </div>
                    </td> */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-mono text-blue-600 dark:text-blue-400">
                        {item.ticket_number_masked}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.staked_numbers || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {item.bet_type || 'N/A'}
                      </div>
                    </td>
                    {granularity === 'bet_line' ? (
                      <>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {item.matched_numbers || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {item.winning_numbers || 'N/A'}
                          </div>
                        </td>
                      </>
                    ) : granularity === 'ticket' ? (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {item.winning_numbers || 'N/A'}
                        </div>
                      </td>
                    ) : null}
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
                        {item.sales_region}
                      </div>
                    </td>
                    {/* Order must match the headers above: Unit Price, then Sales Amount. */}
                    {granularity === 'bet_line' && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {item.unit_price ? `GHS ${Number(item.unit_price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'N/A'}
                        </div>
                      </td>
                    )}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        GHS {Number(item.ticket_sales_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    {granularity === 'ticket' ? (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-green-600 dark:text-green-400">
                          GHS {Number(item.total_amount_won).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </td>
                    ) : granularity === 'bet_line' ? (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-green-600 dark:text-green-400">
                          {item.line_winning_amount ? `GHS ${Number(item.line_winning_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'N/A'}
                        </div>
                      </td>
                    ) : null}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={getWinStatusBadge(item.win_status)}>
                        {item.win_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {item.payment_method || 'N/A'}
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
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex space-x-2">
                        {renderTicketActionButton(item)}
                      </div>
                    </td>
                  </tr>
                );
              })}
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
              Click &quot;Load Report&quot; to fetch win report data.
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
                    fetchWinsPerProduct();
                  } else {
                    fetchWinsPerPeriod();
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
                    fetchWinsPerProduct();
                  } else {
                    fetchWinsPerPeriod();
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

      {/* Ban Modal */}
      <Modal isOpen={showBanModal} onClose={() => setShowBanModal(false)} showCloseButton>
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Ban Winning Ticket</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            Place a ban on this winning ticket for investigation. This prevents it from being processed or claimed.
          </p>
          
          {selectedTicket && (
            <div className="bg-gray-50 dark:bg-gray-700 rounded-md p-4 mb-6">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-gray-500 dark:text-gray-400">Ticket Number:</div>
                <div className="text-gray-900 dark:text-white font-medium">{selectedTicket.ticket_number_masked}</div>
                <div className="text-gray-500 dark:text-gray-400">Amount Won:</div>
                <div className="text-gray-900 dark:text-white">GHS {Number(selectedTicket.total_amount_won).toLocaleString()}</div>
                <div className="text-gray-500 dark:text-gray-400">Win Status:</div>
                <div className="text-gray-900 dark:text-white">{selectedTicket.win_status}</div>
              </div>
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Enter reason for banning (min 10 characters)"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
          </div>
          
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => {
                setShowBanModal(false);
                setSelectedTicket(null);
                setBanReason('');
              }}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleBanTicket}
              disabled={banLoading}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 transition-colors duration-200"
            >
              {banLoading ? 'Banning...' : 'Ban Ticket'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Unban Modal */}
      <Modal isOpen={showUnbanModal} onClose={() => setShowUnbanModal(false)} showCloseButton>
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Unban Winning Ticket</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            Are you sure you want to unban this winning ticket? It will be returned to an active state.
          </p>
          
          {selectedTicket && (
            <div className="bg-gray-50 dark:bg-gray-700 rounded-md p-4 mb-6">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-gray-500 dark:text-gray-400">Ticket Number:</div>
                <div className="text-gray-900 dark:text-white font-medium">{selectedTicket.ticket_number_masked}</div>
                <div className="text-gray-500 dark:text-gray-400">Amount Won:</div>
                <div className="text-gray-900 dark:text-white">GHS {Number(selectedTicket.total_amount_won).toLocaleString()}</div>
                <div className="text-gray-500 dark:text-gray-400">Win Status:</div>
                <div className="text-gray-900 dark:text-white">{selectedTicket.win_status}</div>
                <div className="text-gray-500 dark:text-gray-400">Game Type:</div>
                <div className="text-gray-900 dark:text-white">{selectedTicket.game_type}</div>
              </div>
            </div>
          )}
          
          <div className="flex justify-end gap-3">
            <button
              onClick={() => {
                setShowUnbanModal(false);
                setSelectedTicket(null);
              }}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleUnbanTicket}
              disabled={unbanLoading}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 transition-colors duration-200"
            >
              {unbanLoading ? 'Unbanning...' : 'Confirm Unban'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
