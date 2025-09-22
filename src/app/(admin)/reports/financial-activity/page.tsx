'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { reportsAPI, handleAPIError } from '@/lib/api';
import type { FinancialActivityReport } from '@/lib/api';
import { exportToExcel, exportToPDF } from '@/utils/exportUtils';
import { ExportButtons } from '@/components/common/ExportButtons';

export default function FinancialActivityPage() {
  const [report, setReport] = useState<FinancialActivityReport | null>(null);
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

  const fetchFinancialActivity = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      
      const params = {
        start_date: formatDateForAPI(dateRange.start_date),
        end_date: formatDateForAPI(dateRange.end_date),
      };

      const data = await reportsAPI.getFinancialActivity(params);
      setReport(data);
    } catch (error) {
      console.error('Error fetching financial activity:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [dateRange.start_date, dateRange.end_date]);

  useEffect(() => {
    fetchFinancialActivity();
  }, [fetchFinancialActivity]);

  const handleDateRangeChange = (field: string, value: string) => {
    setDateRange(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const formatCurrency = (amount: number) => `₵${amount.toFixed(2)}`;

  // Handle exports
  const handleExport = async (type: 'excel' | 'pdf') => {
    if (!report?.items.length) return;

    setIsExporting(true);
    try {
      const title = 'Financial Activity Report';
      const subtitle = `Generated on ${new Date().toLocaleString()}${dateRange.start_date ? `\nPeriod: ${dateRange.start_date} to ${dateRange.end_date}` : ''}`;

      const columns = [
        { header: 'Role', key: 'role', width: 15 },
        { header: 'Admin Top-ups', key: 'admin_topups', width: 15 },
        { header: 'MoMo Deposits', key: 'momo_deposits', width: 15 },
        { header: 'LMC Top-ups', key: 'lmc_topups', width: 15 },
        { header: 'P2P Transfers', key: 'p2p_transfers', width: 15 },
        { header: 'Winnings Reloaded', key: 'winnings_reloaded', width: 15 },
        { header: 'Total Winnings', key: 'total_winnings', width: 15 },
        { header: 'Commissions Paid', key: 'total_commissions_paid', width: 15 },
        { header: 'Total Intake', key: 'total_intake_amount', width: 15 }
      ];

      const data = report.items.map(activity => {
        const totalIntakeForRole = Object.values(activity.total_intake).reduce((sum, val) => sum + val, 0);
        return {
          role: activity.role.replace('_', ' '),
          admin_topups: formatCurrency(activity.total_intake.admin_topups),
          momo_deposits: formatCurrency(activity.total_intake.momo_deposits),
          lmc_topups: formatCurrency(activity.total_intake.lmc_topups),
          p2p_transfers: formatCurrency(activity.total_intake.p2p_transfers),
          winnings_reloaded: formatCurrency(activity.total_intake.winnings_reloaded),
          total_winnings: formatCurrency(activity.total_winnings),
          total_commissions_paid: formatCurrency(activity.total_commissions_paid),
          total_intake_amount: formatCurrency(totalIntakeForRole)
        };
      });

      // Add totals row
      data.push({
        role: 'TOTALS',
        admin_topups: formatCurrency(report.items.reduce((sum, item) => sum + item.total_intake.admin_topups, 0)),
        momo_deposits: formatCurrency(report.items.reduce((sum, item) => sum + item.total_intake.momo_deposits, 0)),
        lmc_topups: formatCurrency(report.items.reduce((sum, item) => sum + item.total_intake.lmc_topups, 0)),
        p2p_transfers: formatCurrency(report.items.reduce((sum, item) => sum + item.total_intake.p2p_transfers, 0)),
        winnings_reloaded: formatCurrency(report.items.reduce((sum, item) => sum + item.total_intake.winnings_reloaded, 0)),
        total_winnings: formatCurrency(totalWinnings),
        total_commissions_paid: formatCurrency(totalCommissions),
        total_intake_amount: formatCurrency(totalIntake)
      });

      // Add summary row
      data.push({
        role: 'NET FLOW',
        admin_topups: '',
        momo_deposits: '',
        lmc_topups: '',
        p2p_transfers: '',
        winnings_reloaded: '',
        total_winnings: '',
        total_commissions_paid: '',
        total_intake_amount: formatCurrency(netFlow)
      });

      if (type === 'excel') {
        exportToExcel({
          filename: `financial-activity-report-${Date.now()}`,
          columns,
          data: data as unknown as Record<string, unknown>[],
          title,
          subtitle
        });
      } else {
        exportToPDF({
          filename: `financial-activity-report-${Date.now()}`,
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

  // Calculate totals from report items with new structure
  const totalIntake = report?.items.reduce((sum, item) => {
    const itemIntake = Object.values(item.total_intake).reduce((intakeSum, val) => intakeSum + val, 0);
    return sum + itemIntake;
  }, 0) || 0;
  
  const totalWinnings = report?.items.reduce((sum, item) => sum + item.total_winnings, 0) || 0;
  const totalCommissions = report?.items.reduce((sum, item) => sum + item.total_commissions_paid, 0) || 0;
  const netFlow = totalIntake - totalWinnings - totalCommissions;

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
              Financial Activity Report
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Track financial activities including intake sources, winnings, and commissions by user role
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
              onClick={fetchFinancialActivity}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? 'Loading...' : 'Apply Filter'}
            </button>
          </div>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Intake</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {formatCurrency(totalIntake)}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Winnings</div>
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 mt-1">
            {formatCurrency(totalWinnings)}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Commissions</div>
          <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
            {formatCurrency(totalCommissions)}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Net Flow</div>
          <div className={`text-2xl font-bold mt-1 ${
            netFlow >= 0 
              ? 'text-green-600 dark:text-green-400' 
              : 'text-red-600 dark:text-red-400'
          }`}>
            {formatCurrency(netFlow)}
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

      {/* Financial Activity Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Financial Activities by Role</h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading financial activities...</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Admin Top-ups
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    MoMo Deposits
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    LMC Top-ups
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    P2P Transfers
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Winnings Reloaded
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Total Winnings
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Commissions Paid
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {report?.items.map((activity, index) => {
                  const totalIntakeForRole = Object.values(activity.total_intake).reduce((sum, val) => sum + val, 0);
                  return (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                          {activity.role.replace('_', ' ')}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Total Intake: {formatCurrency(totalIntakeForRole)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 dark:text-green-400 font-medium">
                        {formatCurrency(activity.total_intake.admin_topups)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600 dark:text-blue-400 font-medium">
                        {formatCurrency(activity.total_intake.momo_deposits)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-purple-600 dark:text-purple-400 font-medium">
                        {formatCurrency(activity.total_intake.lmc_topups)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-indigo-600 dark:text-indigo-400 font-medium">
                        {formatCurrency(activity.total_intake.p2p_transfers)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-cyan-600 dark:text-cyan-400 font-medium">
                        {formatCurrency(activity.total_intake.winnings_reloaded)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-orange-600 dark:text-orange-400 font-medium">
                        {formatCurrency(activity.total_winnings)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400 font-medium">
                        {formatCurrency(activity.total_commissions_paid)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {(!report?.items || report.items.length === 0) && !loading && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No financial activities</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  No financial activities found for the selected period.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
