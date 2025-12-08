'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  MultiDrawAccountingReport,
  DetailedDrawAccountingItem,
  handleAPIError,
  GameTemplate,
  templateAPI,
  GameConfiguration,
  gameConfigurationAPI,
} from '@/lib/api';
import DatePicker from '@/components/form/date-picker';
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';

export default function MultiDrawAccountingPage() {
  // Data states
  const [report, setReport] = useState<MultiDrawAccountingReport | null>(null);
  const [templates, setTemplates] = useState<GameTemplate[]>([]);
  const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);

  // Loading states
  const [loading, setLoading] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [loadingConfigurations, setLoadingConfigurations] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Error state
  const [errorMessage, setErrorMessage] = useState('');

  // Filter states
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [selectedTemplateName, setSelectedTemplateName] = useState<string>('');
  const [selectedConfigurationId, setSelectedConfigurationId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [showExportDropdown, setShowExportDropdown] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(100);

  // Fetch templates and configurations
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

  // Load initial data
  useEffect(() => {
    fetchTemplatesAndConfigurations();
  }, [fetchTemplatesAndConfigurations]);

  // Fetch report
  const fetchReport = useCallback(async () => {
    // Validate that at least one filter is provided
    if (
      !selectedConfigurationId &&
      !selectedTemplateName &&
      !startDate &&
      !endDate
    ) {
      setErrorMessage('At least one filter parameter (Game Template, Configuration, or Date Range) must be provided');
      return;
    }

    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        // If configuration is selected, use game_configuration_ids
        // Otherwise, if template is selected, filter configurations by template and send their IDs
        game_configuration_ids: selectedConfigurationId
          ? String(selectedConfigurationId)
          : selectedTemplateId
            ? configurations
                .filter(config => config.template.id === selectedTemplateId)
                .map(config => config.id)
                .join(',')
            : null,
        start_date: startDate || null,
        end_date: endDate || null,
        game_ids: null, // Not using specific game IDs in this interface
      };

      const data = await reportsAPI.getMultiDrawAccounting(params);
      setReport(data);
    } catch (error) {
      console.error('Error fetching multi-draw accounting report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, selectedConfigurationId, selectedTemplateId, selectedTemplateName, startDate, endDate, configurations]);

  // Export handlers
  const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
    // Validate that at least one filter is provided
    if (
      !selectedConfigurationId &&
      !selectedTemplateName &&
      !startDate &&
      !endDate
    ) {
      setErrorMessage('At least one filter parameter (Game Template, Configuration, or Date Range) must be provided');
      return;
    }

    try {
      setExporting(true);
      setErrorMessage('');

      const params = {
        game_configuration_ids: selectedConfigurationId
          ? String(selectedConfigurationId)
          : selectedTemplateId
            ? configurations
                .filter(config => config.template.id === selectedTemplateId)
                .map(config => config.id)
                .join(',')
            : null,
        start_date: startDate || null,
        end_date: endDate || null,
        game_ids: null,
      };

      if (format === 'csv') {
        await reportsAPI.exportMultiDrawAccountingCSV(params);
      } else if (format === 'xlsx') {
        await reportsAPI.exportMultiDrawAccountingXLSX(params);
      } else {
        await reportsAPI.exportMultiDrawAccountingPDF(params);
      }
    } catch (error) {
      console.error('Error exporting multi-draw accounting report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setExporting(false);
    }
  };

  // Handle load report
  const handleLoadReport = () => {
    setCurrentPage(1);
    fetchReport();
  };

  // Pagination
  const totalItems = report?.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Get current items
  const currentItems = report?.items || [];

  // Sorting
  const { sortedData: sortedItems, sortConfig, requestSort } = useSortableData<DetailedDrawAccountingItem>(currentItems);

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Multi-Draw Accounting Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Detailed accounting report across multiple draws/games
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
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          Filter Report
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
            (At least one filter required)
          </span>
        </h3>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Game Template */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Game Template
              </label>
              <select
                value={selectedTemplateId || ''}
                onChange={(e) => {
                  const templateId = e.target.value ? Number(e.target.value) : null;
                  const selectedTemplate = templates.find(t => t.id === templateId);
                  setSelectedTemplateId(templateId);
                  setSelectedTemplateName(selectedTemplate?.name || '');
                  setSelectedConfigurationId(null); // Reset configuration when template changes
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
                value={selectedConfigurationId || ''}
                onChange={(e) => setSelectedConfigurationId(e.target.value ? Number(e.target.value) : null)}
                disabled={loadingConfigurations || !selectedTemplateId}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">All Configurations</option>
                {configurations
                  .filter(config => !selectedTemplateId || config.template.id === selectedTemplateId)
                  .map((config) => (
                    <option key={config.id} value={config.id}>
                      {config.name}
                    </option>
                  ))}
              </select>
              {!selectedTemplateId && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Select a template first to filter configurations
                </p>
              )}
            </div>

            {/* Start Date */}
            <div>
              <DatePicker
                id="multi-draw-start-date"
                label="Start Date (Filter by game end date)"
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

            {/* End Date */}
            <div>
              <DatePicker
                id="multi-draw-end-date"
                label="End Date (Filter by game end date)"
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
              onClick={handleLoadReport}
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Loading...' : 'Load Report'}
            </button>
          </div>
        </div>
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
          <div className="overflow-x-auto">
            <SortableTable>
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <SortableTableHeader
                    sortKey="serial_no"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    S/N
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="draw_id"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Draw ID
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="game_name"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Product Type
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="ticket_public_id"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Ticket ID
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="sales_timestamp"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Sales Time
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="sales_channel"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Channel
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="game_type"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Game Type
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
                  <SortableTableHeader
                    sortKey="staked_no"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Staked No.
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="retailer"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Retailer
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="winning_no"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Winning No.
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="no_of_bets"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Tickets
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="no_of_bets_cumulative"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Cumulative Tickets
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="amount_staked"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Amount
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="amount_staked_cumulative"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Cumulative Amount
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="win_lose"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Win/No Win
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="claim_status"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Claim Status
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="expiry_status"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Expiry
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="win_bets_cumulative"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Win Tickets (Cum.)
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="winning_amount"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Winning Amount
                  </SortableTableHeader>
                  <SortableTableHeader
                    sortKey="winning_amount_cumulative"
                    currentSortKey={sortConfig?.key || null}
                    sortDirection={sortConfig?.direction || null}
                    onSort={requestSort}
                    sortable={true}
                  >
                    Winning (Cum.)
                  </SortableTableHeader>
                </tr>
              </thead>
              <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {sortedItems.map((item, index) => (
                  <tr key={`${item.ticket_public_id}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.serial_no}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-mono text-blue-600 dark:text-blue-400">{item.draw_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.product_name || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-mono text-gray-900 dark:text-white">{item.ticket_public_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {new Date(item.sales_timestamp).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(item.sales_timestamp).toLocaleTimeString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.sales_channel}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.game_type}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.bet_type}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{item.staked_no}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.retailer}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.winning_no || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.no_of_bets}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.no_of_bets_cumulative}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-green-600 dark:text-green-400">
                        GHS {Number(item.amount_staked).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-green-600 dark:text-green-400">
                        GHS {Number(item.amount_staked_cumulative).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.win_lose.toLowerCase() === 'win'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                        }`}
                      >
                        {item.win_lose}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.claim_status}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.expiry_status}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{item.win_bets_cumulative}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-blue-600 dark:text-blue-400">
                        GHS {Number(item.winning_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-blue-600 dark:text-blue-400">
                        GHS {Number(item.winning_amount_cumulative).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                  </tr>
                ))}
              </TableBody>
            </SortableTable>
          </div>
        )}

        {(!currentItems || currentItems.length === 0) && !loading && (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No data</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Select filters and click &quot;Load Report&quot; to fetch accounting data.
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
                  fetchReport();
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
                  fetchReport();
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
