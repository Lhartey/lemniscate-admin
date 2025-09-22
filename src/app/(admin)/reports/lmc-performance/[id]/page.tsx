'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { reportsAPI, DetailedLMCPerformance, handleAPIError } from '@/lib/api';

export default function DetailedLMCPerformancePage() {
  const params = useParams();
  const lmcId = parseInt(params.id as string);
  
  const [lmcDetails, setLMCDetails] = useState<DetailedLMCPerformance | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [dateRange, setDateRange] = useState({
    start_date: '',
    end_date: '',
  });

  const formatDateForAPI = (date: string) => {
    if (!date) return undefined;
    return new Date(date).toISOString().split('T')[0];
  };

  const fetchLMCDetails = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      
      const params = {
        start_date: formatDateForAPI(dateRange.start_date),
        end_date: formatDateForAPI(dateRange.end_date),
      };

      const data = await reportsAPI.getDetailedLMCPerformance(lmcId, params);
      setLMCDetails(data);
    } catch (error) {
      console.error('Error fetching LMC details:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [lmcId, dateRange.start_date, dateRange.end_date]);

  useEffect(() => {
    if (lmcId && !isNaN(lmcId)) {
      fetchLMCDetails();
    }
  }, [lmcId, fetchLMCDetails]);

  const handleDateRangeChange = (field: string, value: string) => {
    setDateRange(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const formatCurrency = (amount: number) => `₵${amount.toFixed(2)}`;

  if (loading && !lmcDetails) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading LMC details...</p>
        </div>
      </div>
    );
  }

  if (!lmcId || isNaN(lmcId)) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Invalid LMC ID</h3>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Please provide a valid LMC ID.
        </p>
        <Link href="/reports/lmc-performance" className="mt-4 inline-flex items-center text-blue-600 hover:text-blue-800">
          ← Back to LMC Performance
        </Link>
      </div>
    );
  }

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
            <Link href="/reports/lmc-performance" className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300">
              LMC Performance
            </Link>
            <span className="text-gray-400">/</span>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              LMC Details
            </h1>
          </div>
          {lmcDetails && (
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Performance details for {lmcDetails.lmc_email}
            </p>
          )}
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
              onClick={fetchLMCDetails}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? 'Loading...' : 'Apply Filter'}
            </button>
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

      {/* LMC Summary */}
      {lmcDetails && (
        <>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
              LMC Summary
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-blue-600 dark:text-blue-400">
                  Assigned Retailers
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {lmcDetails.total_assigned_retailers}
                </div>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-green-600 dark:text-green-400">
                  Total Sales
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {formatCurrency(lmcDetails.total_retailer_sales)}
                </div>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-purple-600 dark:text-purple-400">
                  Commission Paid
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {formatCurrency(lmcDetails.total_commission_paid)}
                </div>
              </div>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                <div className="text-sm font-medium text-yellow-600 dark:text-yellow-400">
                  Avg Commission/Retailer
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {lmcDetails.total_assigned_retailers > 0 
                    ? formatCurrency(lmcDetails.total_commission_paid / lmcDetails.total_assigned_retailers)
                    : '₵0.00'
                  }
                </div>
              </div>
            </div>
          </div>

          {/* Retailers Performance */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-medium text-gray-900 dark:text-white">
                Retailer Performance ({lmcDetails.retailers.length} retailers)
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Retailer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Commission Generated
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {lmcDetails.retailers.map((retailer) => (
                    <tr key={retailer.retailer_user_id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {retailer.full_name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {retailer.public_id}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {formatCurrency(retailer.total_commission_generated)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <Link
                          href={`/reports/retailer-sales/${retailer.retailer_user_id}`}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {lmcDetails.retailers.length === 0 && (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No retailers found</h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    This LMC has no assigned retailers yet.
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
