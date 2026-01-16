'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  CompanyReport,
  handleAPIError,
} from '@/lib/api';

export default function CompanyReportPage() {
  const [report, setReport] = useState<CompanyReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);

  const fetchCompanyReport = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      };

      const data = await reportsAPI.getCompanyReport(params);
      setReport(data);
    } catch (error) {
      console.error('Error fetching company report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchCompanyReport();
  }, [fetchCompanyReport]);

  // Handle CSV export
  const handleCSVExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportCompanyReportCSV({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
    } catch (error) {
      console.error('CSV Export error:', error);
      setErrorMessage('Failed to export CSV report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Handle XLSX export
  const handleXLSXExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportCompanyReportXLSX({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
    } catch (error) {
      console.error('XLSX Export error:', error);
      setErrorMessage('Failed to export XLSX report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Handle PDF export
  const handlePDFExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportCompanyReportPDF({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
    } catch (error) {
      console.error('PDF Export error:', error);
      setErrorMessage('Failed to export PDF report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Company-Wide Financial Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Comprehensive financial overview of all company activities
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={handleCSVExport}
            disabled={isExporting || !report}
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
            onClick={handleXLSXExport}
            disabled={isExporting || !report}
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
            onClick={handlePDFExport}
            disabled={isExporting || !report}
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

      {/* Date Filter Section */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Start Date
            </label>
            <div className="relative">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                onClick={(e) => {
                  const input = e.currentTarget;
                  if (input.showPicker) {
                    input.showPicker();
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white cursor-pointer"
                style={{
                  colorScheme: 'light dark',
                }}
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
          </div>

          {/* End Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              End Date
            </label>
            <div className="relative">
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                onClick={(e) => {
                  const input = e.currentTarget;
                  if (input.showPicker) {
                    input.showPicker();
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white cursor-pointer"
                style={{
                  colorScheme: 'light dark',
                }}
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Load Button */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={fetchCompanyReport}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
          >
            {loading ? 'Loading...' : 'Load Report'}
          </button>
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

      {/* Report Data */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading company report...</p>
          </div>
        </div>
      ) : report ? (
        <>
          {/* Date Range Display */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Report Period
              </h3>
              <div className="text-xl font-bold text-gray-900 dark:text-white">
                {report.start_date ? new Date(report.start_date).toLocaleDateString() : 'All Time'} - {report.end_date ? new Date(report.end_date).toLocaleDateString() : 'Present'}
              </div>
            </div>
          </div>

          {/* Deposits Section */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Intake & Top-ups</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-blue-700 dark:text-blue-400">Mobile Money Intake</div>
                <div className="text-xl font-bold text-blue-900 dark:text-blue-300 mt-1">
                  GHS {Number(report.total_momo_deposits).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-green-700 dark:text-green-400">Bank Intake</div>
                <div className="text-xl font-bold text-green-900 dark:text-green-300 mt-1">
                  GHS {Number(report.total_bank_deposits).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-purple-700 dark:text-purple-400">Admin Top-ups</div>
                <div className="text-xl font-bold text-purple-900 dark:text-purple-300 mt-1">
                  GHS {Number(report.total_admin_topups).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-indigo-700 dark:text-indigo-400">LMC Top-ups</div>
                <div className="text-xl font-bold text-indigo-900 dark:text-indigo-300 mt-1">
                  GHS {Number(report.total_lmc_topups).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-teal-50 dark:bg-teal-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-teal-700 dark:text-teal-400">P2P Transfers</div>
                <div className="text-xl font-bold text-teal-900 dark:text-teal-300 mt-1">
                  GHS {Number(report.total_p2p_transfers).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-cyan-50 dark:bg-cyan-900/20 p-4 rounded-lg border-2 border-cyan-300 dark:border-cyan-700">
                <div className="text-sm font-medium text-cyan-700 dark:text-cyan-400">Total Intake</div>
                <div className="text-2xl font-bold text-cyan-900 dark:text-cyan-300 mt-1">
                  GHS {Number(report.total_deposits).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-cyan-50 dark:bg-cyan-900/20 p-4 rounded-lg border-2 border-cyan-300 dark:border-cyan-700">
                <div className="text-sm font-medium text-cyan-700 dark:text-cyan-400">Total Winning Reloads</div>
                <div className="text-2xl font-bold text-cyan-900 dark:text-cyan-300 mt-1">
                  GHS {Number(report.total_winnings_reloaded).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          </div>

          {/* Gaming Activity Section */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Gaming Activity</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-orange-700 dark:text-orange-400">Total Stakes</div>
                <div className="text-xl font-bold text-orange-900 dark:text-orange-300 mt-1">
                  GHS {Number(report.total_stakes).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-yellow-700 dark:text-yellow-400">Total Wins Paid</div>
                <div className="text-xl font-bold text-yellow-900 dark:text-yellow-300 mt-1">
                  GHS {Number(report.total_wins_paid).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-pink-50 dark:bg-pink-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-pink-700 dark:text-pink-400">Bonuses Given</div>
                <div className="text-xl font-bold text-pink-900 dark:text-pink-300 mt-1">
                  GHS {Number(report.total_bonuses_given).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-red-700 dark:text-red-400">Commissions Paid</div>
                <div className="text-xl font-bold text-red-900 dark:text-red-300 mt-1">
                  GHS {Number(report.total_commissions_paid).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-400">Total Tickets Sold</div>
                <div className="text-xl font-bold text-gray-900 dark:text-gray-300 mt-1">
                  {report.total_tickets_sold.toLocaleString()}
                </div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-400">Winning Tickets</div>
                <div className="text-xl font-bold text-gray-900 dark:text-gray-300 mt-1">
                  {report.total_winning_tickets.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Revenue Metrics Section */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Revenue Metrics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-lg border-2 border-green-300 dark:border-green-700">
                <div className="text-sm font-medium text-green-700 dark:text-green-400">Gross Gaming Revenue (GGR)</div>
                <div className="text-3xl font-bold text-green-900 dark:text-green-300 mt-2">
                  GHS {Number(report.gross_gaming_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <p className="text-xs text-green-600 dark:text-green-500 mt-2">Total stakes minus total wins paid</p>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-lg border-2 border-emerald-300 dark:border-emerald-700">
                <div className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Net Revenue</div>
                <div className="text-3xl font-bold text-emerald-900 dark:text-emerald-300 mt-2">
                  GHS {Number(report.net_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-2">GGR minus commissions and bonuses</p>
              </div>
            </div>
          </div>

          {/* Transaction Summary */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Transaction Summary</h3>
            <div className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg">
              <div className="text-sm font-medium text-gray-700 dark:text-gray-400">Total Transactions</div>
              <div className="text-3xl font-bold text-gray-900 dark:text-gray-300 mt-2">
                {report.total_transactions.toLocaleString()}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No report data</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Click &quot;Load Report&quot; to fetch company-wide financial data.
          </p>
        </div>
      )}
    </div>
  );
}
