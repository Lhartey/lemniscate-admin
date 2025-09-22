'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { reportsAPI, PayoutReconciliationReport, PayoutDetail, handleAPIError } from '@/lib/api';
import { exportToExcel, exportToPDF } from '@/utils/exportUtils';
import { ExportButtons } from '@/components/common/ExportButtons';

export default function PayoutReconciliationPage() {
  const [report, setReport] = useState<PayoutReconciliationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [dateRange, setDateRange] = useState({
    start_date: '',
    end_date: '',
  });

  const formatDateForAPI = (date: string) => {
    if (!date) return undefined;
    return new Date(date).toISOString().split('T')[0];
  };

  const fetchPayoutReconciliation = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      
      const params = {
        skip: 0,
        limit: 100,
        start_date: formatDateForAPI(dateRange.start_date),
        end_date: formatDateForAPI(dateRange.end_date),
      };

      const data = await reportsAPI.getPayoutReconciliation(params);
      setReport(data);
    } catch (error) {
      console.error('Error fetching payout reconciliation:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [dateRange.start_date, dateRange.end_date]);

  useEffect(() => {
    fetchPayoutReconciliation();
  }, [fetchPayoutReconciliation]);

  const handleDateRangeChange = (field: string, value: string) => {
    setDateRange(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const formatCurrency = (amount: number) => `₵${amount.toFixed(2)}`;
  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  // Handle exports
  const handleExport = async (type: 'excel' | 'pdf') => {
    if (!report?.details.length) return;

    setIsExporting(true);
    try {
      const title = 'Payout Reconciliation Report';
      const subtitle = `Generated on ${new Date().toLocaleString()}${dateRange.start_date ? `\nPeriod: ${dateRange.start_date} to ${dateRange.end_date}` : ''}`;

      const columns = [
        { header: 'Ticket ID', key: 'ticket_id', width: 15 },
        { header: 'Game', key: 'game_name', width: 20 },
        { header: 'Draw', key: 'draw_identifier', width: 15 },
        { header: 'Retailer', key: 'retailer_public_id', width: 20 },
        { header: 'Winning Amount', key: 'winning_amount', width: 15 },
        { header: 'Payout Method', key: 'payout_method', width: 15 },
        { header: 'Paid At', key: 'paid_at', width: 20 }
      ];

      const data = report.details.map(payout => ({
        ...payout,
        winning_amount: formatCurrency(payout.winning_amount),
        paid_at: payout.paid_at ? formatDateTime(payout.paid_at) : 'Not paid'
      }));

      // Add summary row
      const summaryRow = {
        ticket_id: 'SUMMARY' as const,
        game_name: '',
        draw_identifier: '',
        retailer_public_id: '',
        winning_amount: formatCurrency(report.summary.total_payouts_amount),
        payout_method: `Total Payouts: ${report.summary.total_payouts_count}`,
        paid_at: `Paid: ${paidPayouts}`
      };
      
      (data as Record<string, unknown>[]).push(summaryRow);

      if (type === 'excel') {
        exportToExcel({
          filename: `payout-reconciliation-report-${Date.now()}`,
          columns,
          data: data as unknown as Record<string, unknown>[],
          title,
          subtitle
        });
      } else {
        exportToPDF({
          filename: `payout-reconciliation-report-${Date.now()}`,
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

  // Calculate summary stats
  const paidPayouts = report?.details.filter((item: PayoutDetail) => item.paid_at).length || 0;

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
              Payout Reconciliation Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Track and reconcile payout transactions and winning amounts
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <ExportButtons
            onExport={handleExport}
            isExporting={isExporting}
          />
        </div>
      </div>

      {/* Date Filter */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Date Range Filter</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={dateRange.start_date}
              onChange={(e) => handleDateRangeChange('start_date', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={dateRange.end_date}
              onChange={(e) => handleDateRangeChange('end_date', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={fetchPayoutReconciliation}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? 'Loading...' : 'Apply Filter'}
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Payouts</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {report?.summary.total_payouts_count?.toLocaleString() || 0}
            </div>
          </div>
          <div>
            <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Paid Payouts</div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
              {paidPayouts.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Payout Amount</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {formatCurrency(report?.summary.total_payouts_amount || 0)}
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

      {/* Payout Reconciliation Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Payout Reconciliation Details</h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading payout reconciliation...</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Ticket ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Game & Draw
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Retailer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Winning Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Payout Method
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Paid At
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {report?.details.map((payout: PayoutDetail) => (
                  <tr key={payout.ticket_id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {payout.ticket_id}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {payout.game_name}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Draw: {payout.draw_identifier}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {payout.retailer_public_id}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-purple-600 dark:text-purple-400 font-medium">
                      {formatCurrency(payout.winning_amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                        {payout.payout_method}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {payout.paid_at ? formatDateTime(payout.paid_at) : 'Not paid'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {(!report?.details || report.details.length === 0) && !loading && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No payouts</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  No payout reconciliation records found for the selected period.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
