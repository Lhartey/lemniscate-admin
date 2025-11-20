'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { reportsAPI, ActiveRetailersReport, ActiveRetailerItem, handleAPIError } from '@/lib/api';
import { exportToExcel, exportToPDF } from '@/utils/exportUtils';
import { ExportButtons } from '@/components/common/ExportButtons';

export default function ActiveRetailersPage() {
  const [report, setReport] = useState<ActiveRetailersReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(50);

  // Server-side filter states
  const [retailerNameFilter, setRetailerNameFilter] = useState('');
  const [machineNumberFilter, setMachineNumberFilter] = useState('');
  const [lmcIdFilter, setLmcIdFilter] = useState('');

  const fetchActiveRetailers = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params: {
        skip: number;
        limit: number;
        retailer_name?: string;
        machine_number?: string;
        lmc_id?: string;
      } = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
      };

      // Add filters if they have values
      if (retailerNameFilter.trim()) {
        params.retailer_name = retailerNameFilter.trim();
      }
      if (machineNumberFilter.trim()) {
        params.machine_number = machineNumberFilter.trim();
      }
      if (lmcIdFilter.trim()) {
        params.lmc_id = lmcIdFilter.trim();
      }

      const data = await reportsAPI.getActiveRetailers(params);
      setReport(data);
    } catch (error) {
      console.error('Error fetching active retailers:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, retailerNameFilter, machineNumberFilter, lmcIdFilter]);

  useEffect(() => {
    fetchActiveRetailers();
  }, [fetchActiveRetailers]);

  // Use server-side filtered data directly
  const retailers = report?.items || [];

  // Handle search on Enter key press
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      setCurrentPage(1); // Reset to first page when searching
      fetchActiveRetailers();
    }
  };

  // Handle clear filters
  const handleClearFilters = () => {
    setRetailerNameFilter('');
    setMachineNumberFilter('');
    setLmcIdFilter('');
    setCurrentPage(1);
  };

  // Handle apply filters
  const handleApplyFilters = () => {
    setCurrentPage(1); // Reset to first page when applying filters
    fetchActiveRetailers();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getDaysAgo = (dateString: string) => {
    const lastSale = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - lastSale.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getActivityBadge = (lastSaleDate: string) => {
    const daysAgo = getDaysAgo(lastSaleDate);
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    
    if (daysAgo <= 1) {
      return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
    } else if (daysAgo <= 7) {
      return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400`;
    } else if (daysAgo <= 30) {
      return `${baseClasses} bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400`;
    } else {
      return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
    }
  };

  const getActivityStatus = (lastSaleDate: string) => {
    const daysAgo = getDaysAgo(lastSaleDate);
    
    if (daysAgo <= 1) return 'Today';
    if (daysAgo <= 7) return `${daysAgo} days ago`;
    if (daysAgo <= 30) return `${daysAgo} days ago`;
    return `${daysAgo} days ago`;
  };

  // Handle exports
  const handleExport = async (type: 'excel' | 'pdf') => {
    if (!retailers.length) return;

    setIsExporting(true);
    try {
      const title = 'Active Retailers Report';
      const filterInfo = [
        retailerNameFilter && `Retailer: ${retailerNameFilter}`,
        machineNumberFilter && `Machine: ${machineNumberFilter}`,
        lmcIdFilter && `LMC ID: ${lmcIdFilter}`
      ].filter(Boolean).join(', ');

      const subtitle = `Generated on ${new Date().toLocaleString()}${filterInfo ? `\nFilters: ${filterInfo}` : ''}`;

      const columns = [
        { header: 'Full Name', key: 'full_name', width: 25 },
        { header: 'Contact Number', key: 'retailer_contact_number', width: 15 },
        { header: 'Region', key: 'region', width: 15 },
        { header: 'Address', key: 'address', width: 30 },
        { header: 'Machine Number', key: 'assigned_machine_number', width: 15 },
        { header: 'Ghana Card', key: 'ghana_card_number', width: 20 },
        { header: 'Bank Name', key: 'bank_name', width: 20 },
        { header: 'Bank Account', key: 'bank_account_number', width: 20 },
        { header: 'Mobile Money', key: 'momo_number', width: 15 },
        { header: 'Commission Rate', key: 'commission_rate', width: 15 },
        { header: 'Last Sale Date', key: 'last_sale_date', width: 20 },
        { header: 'Days Since Last Sale', key: 'days_ago', width: 20 }
      ];

      const data = retailers.map((retailer: ActiveRetailerItem) => ({
        ...retailer,
        commission_rate: `${(retailer.commission_rate * 100).toFixed(2)}%`,
        last_sale_date: formatDate(retailer.last_sale_date),
        days_ago: getDaysAgo(retailer.last_sale_date)
      }));

      if (type === 'excel') {
        exportToExcel({
          filename: `active-retailers-report-${Date.now()}`,
          columns,
          data: data as unknown as Record<string, unknown>[],
          title,
          subtitle
        });
      } else {
        exportToPDF({
          filename: `active-retailers-report-${Date.now()}`,
          columns,
          data: data as unknown as Record<string, unknown>[],
          title,
          subtitle
        });
      }
    } catch (error) {
      console.error('Export error:', error);
      setErrorMessage('Failed to export report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Handle CSV/XLSX export from API
  const handleDirectExport = async (format: 'csv' | 'xlsx') => {
    try {
      setIsExporting(true);
      const params: {
        skip: number;
        limit: number;
        retailer_name?: string;
        machine_number?: string;
        lmc_id?: string;
        export_csv?: boolean;
        export_xlsx?: boolean;
      } = {
        skip: 0,
        limit: 1000, // Export more records
        ...(format === 'csv' ? { export_csv: true } : { export_xlsx: true })
      };

      // Add filters if they have values
      if (retailerNameFilter.trim()) {
        params.retailer_name = retailerNameFilter.trim();
      }
      if (machineNumberFilter.trim()) {
        params.machine_number = machineNumberFilter.trim();
      }
      if (lmcIdFilter.trim()) {
        params.lmc_id = lmcIdFilter.trim();
      }

      await reportsAPI.getActiveRetailers(params);
    } catch (error) {
      console.error(`${format.toUpperCase()} export error:`, error);
      setErrorMessage(`Failed to export ${format.toUpperCase()}. Please try again.`);
    } finally {
      setIsExporting(false);
    }
  };

  // Pagination
  const totalPages = Math.ceil((report?.total || 0) / itemsPerPage);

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
              Active Retailers Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Monitor retailers with recent sales activity and their performance metrics
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={() => handleDirectExport('csv')}
            disabled={isExporting}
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
            onClick={() => handleDirectExport('xlsx')}
            disabled={isExporting}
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
            Export XLSX
          </button>
          <ExportButtons
            onExport={handleExport}
            isExporting={isExporting}
          />
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Search Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Retailer Name
            </label>
            <input
              type="text"
              placeholder="Search by retailer name..."
              value={retailerNameFilter}
              onChange={(e) => setRetailerNameFilter(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Machine Number
            </label>
            <input
              type="text"
              placeholder="Search by machine number..."
              value={machineNumberFilter}
              onChange={(e) => setMachineNumberFilter(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              LMC ID
            </label>
            <input
              type="text"
              placeholder="Search by LMC ID..."
              value={lmcIdFilter}
              onChange={(e) => setLmcIdFilter(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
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
        {(retailerNameFilter || machineNumberFilter || lmcIdFilter) && (
          <div className="mt-3 flex items-center gap-2">
            <span className="text-sm text-gray-600 dark:text-gray-400">Active filters:</span>
            {retailerNameFilter && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                Retailer: {retailerNameFilter}
              </span>
            )}
            {machineNumberFilter && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                Machine: {machineNumberFilter}
              </span>
            )}
            {lmcIdFilter && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                LMC: {lmcIdFilter}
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

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Active Retailers</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {report?.total?.toLocaleString() || 0}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Recently Active (Last 7 days)</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            {retailers.filter((r: ActiveRetailerItem) => getDaysAgo(r.last_sale_date) <= 7).length}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Average Commission Rate</div>
          <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
            {retailers.length > 0
              ? `${((retailers.reduce((sum: number, r: ActiveRetailerItem) => sum + r.commission_rate, 0) / retailers.length) * 100).toFixed(2)}%`
              : '0%'
            }
          </div>
        </div>
      </div>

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

      {/* Active Retailers Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Active Retailers</h2>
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
              <p className="text-gray-600 dark:text-gray-400">Loading active retailers...</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Retailer Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Machine & ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Banking Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Commission
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Last Sale Activity
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {retailers.map((retailer: ActiveRetailerItem) => (
                  <tr key={retailer.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {retailer.full_name}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {retailer.retailer_contact_number}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          ID: {retailer.public_id}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white">
                        <div className="font-medium">{retailer.region}</div>
                        <div className="text-gray-500 dark:text-gray-400 max-w-xs truncate">
                          {retailer.address}
                        </div>
                        {retailer.latitude && retailer.longitude && (
                          <div className="text-xs text-gray-400">
                            {retailer.latitude.toFixed(4)}, {retailer.longitude.toFixed(4)}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        <div className="font-medium">Machine: {retailer.assigned_machine_number}</div>
                        <div className="text-gray-500 dark:text-gray-400">
                          Ghana Card: {retailer.ghana_card_number}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white">
                        <div className="font-medium">{retailer.bank_name}</div>
                        <div className="text-gray-500 dark:text-gray-400">
                          {retailer.bank_account_number}
                        </div>
                        {retailer.momo_number && (
                          <div className="text-xs text-blue-600 dark:text-blue-400">
                            MoMo: {retailer.momo_number}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {(retailer.commission_rate * 100).toFixed(2)}%
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <span className={getActivityBadge(retailer.last_sale_date)}>
                          {getActivityStatus(retailer.last_sale_date)}
                        </span>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {formatDate(retailer.last_sale_date)}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {retailers.length === 0 && !loading && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No active retailers found</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {retailerNameFilter || machineNumberFilter || lmcIdFilter
                    ? 'Try adjusting your search filters.'
                    : 'No retailers have made sales recently.'
                  }
                </p>
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, report?.total || 0)} of {report?.total || 0} results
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
