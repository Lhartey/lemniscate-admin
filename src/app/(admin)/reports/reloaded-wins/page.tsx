'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  reportsAPI,
  ReloadedWinsSummary,
  ReloadedWinsDetailItem,
  ReloadedWinsDetailResponse,
  handleAPIError,
} from '@/lib/api';
import { exportToExcel, exportToPDF } from '@/utils/exportUtils';
import { ExportButtons } from '@/components/common/ExportButtons';
import toast from 'react-hot-toast';

type ViewMode = 'summary' | 'detail';

export default function ReloadedWinsReportPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // Date filters
  const [dateRange, setDateRange] = useState({ start_date: '', end_date: '' });

  // Summary state
  const [summary, setSummary] = useState<ReloadedWinsSummary | null>(null);

  // Detail state
  const [detail, setDetail] = useState<ReloadedWinsDetailResponse | null>(null);
  const [detailFilters, setDetailFilters] = useState({
    lmc_id: '',
    retailer_id: '',
  });
  const [page, setPage] = useState(0);
  const [limit] = useState(100);

  const formatDateForAPI = (date: string) => {
    if (!date) return undefined;
    return new Date(date).toISOString().split('T')[0];
  };

  const fetchSummary = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        start_date: formatDateForAPI(dateRange.start_date),
        end_date: formatDateForAPI(dateRange.end_date),
      };
      const data = await reportsAPI.getReloadedWinsSummary(params);
      setSummary(data);
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [dateRange.start_date, dateRange.end_date]);

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, unknown> = {
        start_date: formatDateForAPI(dateRange.start_date),
        end_date: formatDateForAPI(dateRange.end_date),
        skip: page * limit,
        limit,
      };
      if (detailFilters.lmc_id) params.lmc_id = Number(detailFilters.lmc_id);
      if (detailFilters.retailer_id) params.retailer_id = Number(detailFilters.retailer_id);
      const data = await reportsAPI.getReloadedWinsDetail(params);
      setDetail(data);
    } catch (error) {
      toast.error(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [dateRange.start_date, dateRange.end_date, detailFilters.lmc_id, detailFilters.retailer_id, page, limit]);

  useEffect(() => {
    if (viewMode === 'summary') {
      fetchSummary();
    } else {
      fetchDetail();
    }
  }, [viewMode, fetchSummary, fetchDetail]);

  const handleApplyFilter = () => {
    setPage(0);
    if (viewMode === 'summary') {
      fetchSummary();
    } else {
      fetchDetail();
    }
  };

  const handleViewLMCDetail = (lmcId: number) => {
    setDetailFilters({ lmc_id: String(lmcId), retailer_id: '' });
    setPage(0);
    setViewMode('detail');
  };

  const formatDateTime = (dateString: string) => new Date(dateString).toLocaleString();

  // Export
  const handleExport = async (type: 'excel' | 'pdf') => {
    setIsExporting(true);
    try {
      const title = viewMode === 'summary' ? 'Reloaded Wins Summary' : 'Reloaded Wins Detail';
      const subtitle = `Generated on ${new Date().toLocaleString()}${dateRange.start_date ? `\nPeriod: ${dateRange.start_date} to ${dateRange.end_date || 'present'}` : ''}`;

      if (viewMode === 'summary' && summary) {
        const columns = [
          { header: 'LMC ID', key: 'lmc_public_id', width: 15 },
          { header: 'Business Name', key: 'lmc_business_name', width: 30 },
          { header: 'Total Reloaded', key: 'total_reloaded', width: 20 },
          { header: 'Reload Count', key: 'reload_count', width: 15 },
        ];
        const data = summary.items as unknown as Record<string, unknown>[];
        if (type === 'excel') {
          exportToExcel({ filename: `reloaded-wins-summary-${Date.now()}`, columns, data, title, subtitle });
        } else {
          exportToPDF({ filename: `reloaded-wins-summary-${Date.now()}`, columns, data, title, subtitle });
        }
      } else if (viewMode === 'detail' && detail) {
        const columns = [
          { header: 'Transaction ID', key: 'transaction_id', width: 15 },
          { header: 'Amount', key: 'amount', width: 15 },
          { header: 'Retailer', key: 'retailer_name', width: 25 },
          { header: 'Retailer ID', key: 'retailer_public_id', width: 15 },
          { header: 'LMC', key: 'lmc_business_name', width: 25 },
          { header: 'LMC ID', key: 'lmc_public_id', width: 15 },
          { header: 'Date', key: 'created_at', width: 20 },
        ];
        const data = detail.items.map(item => ({
          ...item,
          created_at: formatDateTime(item.created_at),
        })) as unknown as Record<string, unknown>[];
        if (type === 'excel') {
          exportToExcel({ filename: `reloaded-wins-detail-${Date.now()}`, columns, data, title, subtitle });
        } else {
          exportToPDF({ filename: `reloaded-wins-detail-${Date.now()}`, columns, data, title, subtitle });
        }
      }
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export report');
    } finally {
      setIsExporting(false);
    }
  };

  const totalPages = detail ? Math.ceil(detail.total / limit) : 0;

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
              Reloaded Wins Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            View reloaded wins summary by LMC or detailed transaction records
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <ExportButtons onExport={handleExport} isExporting={isExporting} />
        </div>
      </div>

      {/* View Toggle */}
      <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit">
        <button
          onClick={() => setViewMode('summary')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors duration-200 ${
            viewMode === 'summary'
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          Summary
        </button>
        <button
          onClick={() => setViewMode('detail')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors duration-200 ${
            viewMode === 'detail'
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          Detail
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date</label>
            <input
              type="date"
              value={dateRange.start_date}
              onChange={(e) => setDateRange(prev => ({ ...prev, start_date: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Date</label>
            <input
              type="date"
              value={dateRange.end_date}
              onChange={(e) => setDateRange(prev => ({ ...prev, end_date: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          {viewMode === 'detail' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">LMC ID</label>
                <input
                  type="number"
                  value={detailFilters.lmc_id}
                  onChange={(e) => setDetailFilters(prev => ({ ...prev, lmc_id: e.target.value }))}
                  placeholder="Filter by LMC ID"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Retailer ID</label>
                <input
                  type="number"
                  value={detailFilters.retailer_id}
                  onChange={(e) => setDetailFilters(prev => ({ ...prev, retailer_id: e.target.value }))}
                  placeholder="Filter by Retailer ID"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
            </>
          )}
          <div className="flex items-end">
            <button
              onClick={handleApplyFilter}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? 'Loading...' : 'Apply Filter'}
            </button>
          </div>
        </div>
      </div>

      {/* Summary View */}
      {viewMode === 'summary' && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Reloaded</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {summary?.total_reloaded || '0.00'}
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Reload Count</div>
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                {summary?.reload_count?.toLocaleString() || 0}
              </div>
            </div>
          </div>

          {/* Summary Table */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-medium text-gray-900 dark:text-white">Reloaded Wins by LMC</h2>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600 dark:text-gray-400">Loading summary...</p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">LMC Public ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Business Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Reloaded</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Reload Count</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {summary?.items.map((item) => (
                      <tr key={item.lmc_id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                          {item.lmc_public_id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {item.lmc_business_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {item.total_reloaded}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {item.reload_count.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => handleViewLMCDetail(item.lmc_id)}
                            className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {(!summary?.items || summary.items.length === 0) && !loading && (
                  <div className="text-center py-12">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No data</h3>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">No reloaded wins found for the selected period.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Detail View */}
      {viewMode === 'detail' && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white">Reloaded Wins Detail</h2>
            {detailFilters.lmc_id && (
              <button
                onClick={() => {
                  setDetailFilters({ lmc_id: '', retailer_id: '' });
                  setPage(0);
                }}
                className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Clear LMC Filter
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-600 dark:text-gray-400">Loading details...</p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Transaction ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Retailer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Retailer ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">LMC</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">LMC ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {detail?.items.map((item) => (
                    <tr key={item.transaction_id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        {item.transaction_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {item.amount}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {item.retailer_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {item.retailer_public_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {item.lmc_business_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {item.lmc_public_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {formatDateTime(item.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {(!detail?.items || detail.items.length === 0) && !loading && (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No data</h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">No reloaded wins detail found.</p>
                </div>
              )}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Showing {page * limit + 1} - {Math.min((page + 1) * limit, detail?.total || 0)} of {detail?.total || 0}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={page >= totalPages - 1}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
