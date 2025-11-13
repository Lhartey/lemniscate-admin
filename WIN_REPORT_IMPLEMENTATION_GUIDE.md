# Win Report Page - Complete Implementation Guide

## Overview
This guide provides all the information needed to create a new Win Report page consistent with existing report pages in the lottery-admin application.

---

## 1. Project Structure & Report Pages Location

**Base Directory:**
```
/Users/ebenezersakyi/Documents/projects/consulting/worla/lottery-admin/src/app/(admin)/reports/
```

**Existing Report Directories:**
- `/company-report/page.tsx` - Financial overview with metric cards and exports
- `/live-game-sales-report/page.tsx` - Real-time sales with table and auto-refresh
- `/detailed-draw-accounting/page.tsx` - Detailed table with filters and pagination
- `/winning-numbers/page.tsx` - Winning number lookup
- `/payout-reconciliation/page.tsx` - Payout details
- `/lmc-performance/page.tsx` - LMC metrics
- `/active-retailers/page.tsx` - Retailer data
- `/game-activity/page.tsx` - Game statistics
- `/financial-activity/page.tsx` - Financial metrics
- `/cash-topups/page.tsx` - Cash transaction data
- `/monetary-transactions/page.tsx` - Transaction logs
- `/banned-tickets/page.tsx` - Banned ticket data
- `/games/page.tsx` - Game statistics
- `/live-game-sales/page.tsx` - Sales monitoring

**Create your Win Report at:**
```
/Users/ebenezersakyi/Documents/projects/consulting/worla/lottery-admin/src/app/(admin)/reports/win-report/page.tsx
```

---

## 2. API Integration

### API Base Client Configuration
**File:** `/Users/ebenezersakyi/Documents/projects/consulting/worla/lottery-admin/src/lib/api.ts`

**API Client Setup:**
```typescript
import axios, { AxiosInstance, AxiosResponse } from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Includes request interceptor for Bearer token authentication
// Includes response interceptor for token refresh on 401 errors
```

### Key API Functions Pattern

**Reports API Structure:**
```typescript
export const reportsAPI = {
  // Fetch method
  getReportData: async (params?: ReportParams): Promise<ReportType> => {
    const response: AxiosResponse<ReportType> = await apiClient.get('/admin/reports/[endpoint]', {
      params,
    });
    return response.data;
  },

  // Export methods
  exportReportCSV: async (params?: ExportParams): Promise<void> => {
    const response = await apiClient.get('/admin/reports/[endpoint]', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `report-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  exportReportXLSX: async (params?: ExportParams): Promise<void> => {
    // Similar to CSV, but with:
    // type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    // download: `report-${Date.now()}.xlsx`
  },

  exportReportPDF: async (params?: ExportParams): Promise<void> => {
    // Similar to CSV, but with:
    // type: 'application/pdf'
    // download: `report-${Date.now()}.pdf`
  }
};
```

### Error Handling
```typescript
export const handleAPIError = (error: unknown): string => {
  const apiError = error as {
    response?: {
      data?: {
        detail?: string;
        message?: string;
      };
    };
    message?: string;
  };

  if (apiError.response?.data?.detail) {
    return apiError.response.data.detail;
  }
  if (apiError.response?.data?.message) {
    return apiError.response.data.message;
  }
  if (apiError.message) {
    return apiError.message;
  }
  return 'An unexpected error occurred';
};
```

### Common Parameter Interfaces

```typescript
export interface DateRangeParams {
  start_date?: string;  // YYYY-MM-DD format
  end_date?: string;    // YYYY-MM-DD format
}

export interface PaginationParams {
  skip?: number;   // Offset for pagination
  limit?: number;  // Number of items per page
}

// Example: DateRangeParams & PaginationParams
export interface ReportParams extends DateRangeParams, PaginationParams {
  export_csv?: boolean;
  export_xlsx?: boolean;
  // Add report-specific filters
}
```

---

## 3. Common Components

### 3.1 Pagination Component
**File:** `/Users/ebenezersakyi/Documents/projects/consulting/worla/lottery-admin/src/components/tables/Pagination.tsx`

**Usage:**
```typescript
import Pagination from '@/components/tables/Pagination';

// In your component:
const [currentPage, setCurrentPage] = useState(1);
const itemsPerPage = 50;
const totalPages = Math.ceil(totalItems / itemsPerPage);

<Pagination
  currentPage={currentPage}
  totalPages={totalPages}
  onPageChange={setCurrentPage}
/>
```

### 3.2 Badge Components (Status Indicators)

**Pattern from detailed-draw-accounting:**
```typescript
const getSalesChannelBadge = (channel: string) => {
  const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
  switch (channel.toLowerCase()) {
    case 'online':
      return `${baseClasses} bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400`;
    case 'retail':
      return `${baseClasses} bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400`;
    case 'mobile':
      return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
    default:
      return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
  }
};

// Usage in JSX:
<span className={getSalesChannelBadge(item.channel)}>
  {item.channel}
</span>
```

### 3.3 Filter Section Component

**Pattern from company-report:**
```typescript
<div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
    {/* Date Filter */}
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        Start Date
      </label>
      <div className="relative">
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white cursor-pointer"
          style={{ colorScheme: 'light dark' }}
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      </div>
    </div>
    {/* Repeat for other filters */}
  </div>

  <div className="mt-6 flex justify-end">
    <button
      onClick={handleFetchData}
      disabled={loading}
      className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
    >
      {loading ? 'Loading...' : 'Load Report'}
    </button>
  </div>
</div>
```

### 3.4 Metrics Cards Pattern

**From live-game-sales-report:**
```typescript
<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
  <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
    <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Sales</div>
    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
      {metrics.totalSales.toLocaleString()}
    </div>
    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">subtitle</div>
  </div>
  {/* Repeat for other metrics */}
</div>
```

### 3.5 Table Component Pattern

**From live-game-sales-report:**
```typescript
<div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
  <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
    <h2 className="text-lg font-medium text-gray-900 dark:text-white">Data Table</h2>
  </div>

  {loading ? (
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">Loading data...</p>
      </div>
    </div>
  ) : (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-900">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Column Header
            </th>
            {/* Repeat for each column */}
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
          {data?.map((item) => (
            <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="text-sm font-medium text-gray-900 dark:text-white">
                  {item.value}
                </div>
              </td>
              {/* Repeat for each column */}
            </tr>
          ))}
        </tbody>
      </table>

      {(!data || data.length === 0) && !loading && (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No data</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            No data available.
          </p>
        </div>
      )}
    </div>
  )}

  {/* Pagination */}
  {totalPages > 1 && (
    <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
      <div className="text-sm text-gray-700 dark:text-gray-300">
        Showing {startRecord} to {endRecord} of {total} results
      </div>
      <div className="flex space-x-2">
        {/* Previous/Next buttons */}
      </div>
    </div>
  )}
</div>
```

### 3.6 Error Message Component

**Standard pattern:**
```typescript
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
```

---

## 4. Hooks

### 4.1 useAutoRefresh Hook

**File:** `/Users/ebenezersakyi/Documents/projects/consulting/worla/lottery-admin/src/hooks/useAutoRefresh.ts`

**Usage:**
```typescript
import { useAutoRefresh } from '@/hooks/useAutoRefresh';

const {
  lastUpdateTime,
  currentInterval,
  errorCount,
  isVisible,
  refresh: triggerRefresh
} = useAutoRefresh(fetchFunction, {
  enabled: autoRefreshEnabled,
  baseInterval: 30000,      // 30 seconds
  minInterval: 5000,        // 5 seconds
  maxInterval: 60000,       // 1 minute
  backoffFactor: 1.5,
  maxRetries: 3
});

// In UI:
<label className="flex items-center">
  <input
    type="checkbox"
    checked={autoRefresh}
    onChange={(e) => setAutoRefresh(e.target.checked)}
  />
  <span className="ml-2">Auto-refresh</span>
</label>
```

### 4.2 Other Available Hooks

- `useModal` - Modal state management
- `useGoBack` - Navigation helper
- `usePermissions` - Permission checking
- `useSortableData` - Sorting functionality

---

## 5. Game Configuration API

**To fetch games/products for filters:**

```typescript
import { gameConfigurationAPI, GameConfiguration } from '@/lib/api';

// In your component:
const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);
const [loadingConfigurations, setLoadingConfigurations] = useState(false);

useEffect(() => {
  const fetchConfigurations = async () => {
    try {
      setLoadingConfigurations(true);
      const configsData = await gameConfigurationAPI.listConfigurations();
      setConfigurations(configsData);
    } catch (error) {
      console.error('Error fetching configurations:', error);
    } finally {
      setLoadingConfigurations(false);
    }
  };

  fetchConfigurations();
}, []);

// GameConfiguration interface:
interface GameConfiguration {
  id: number;
  name: string;
  template_id: number;
  is_active: boolean;
  ticket_price: number;
  // ... other fields
}
```

---

## 6. Export Functionality Patterns

### Full Export Implementation:

```typescript
// State
const [isExporting, setIsExporting] = useState(false);

// CSV Export
const handleCSVExport = async () => {
  setIsExporting(true);
  try {
    await reportsAPI.exportWinReportCSV({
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

// XLSX Export
const handleXLSXExport = async () => {
  setIsExporting(true);
  try {
    await reportsAPI.exportWinReportXLSX({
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

// PDF Export
const handlePDFExport = async () => {
  setIsExporting(true);
  try {
    await reportsAPI.exportWinReportPDF({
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

// Button component with loading state:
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
```

---

## 7. Styling & Design Patterns

### Color Scheme & Typography

**Dark Mode Support:**
- Light backgrounds: `bg-white dark:bg-gray-800`
- Dark text: `text-gray-900 dark:text-white`
- Secondary text: `text-gray-500 dark:text-gray-400`
- Borders: `border-gray-200 dark:border-gray-700`

**Tailwind Classes Used:**
```
Spacing: px-6, py-4, gap-4, space-y-6
Layout: grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3
Shadows: shadow, shadow-sm, shadow-lg
Rounded: rounded-lg, rounded-full
Typography: font-bold, font-medium, text-sm, text-lg, text-2xl
Colors: bg-blue-50, text-blue-800, dark:bg-blue-900/20
```

**Component Patterns:**

1. **Page Container:** `<div className="space-y-6 max-w-full overflow-hidden">`
2. **Card Section:** `<div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">`
3. **Header:** `<h1 className="text-2xl font-bold text-gray-900 dark:text-white">`
4. **Subheader:** `<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">`
5. **Metric Value:** `<div className="text-2xl font-bold text-blue-600 dark:text-blue-400">`

---

## 8. TypeScript Types for API Responses

### Existing Report Types (Reference)

```typescript
// Company Report
export interface CompanyReport {
  start_date: string;
  end_date: string;
  total_momo_deposits: string;
  total_bank_deposits: string;
  total_admin_topups: string;
  total_lmc_topups: string;
  total_deposits: string;
  total_stakes: string;
  total_wins_paid: string;
  total_bonuses_given: string;
  total_commissions_paid: string;
  total_p2p_transfers: string;
  net_revenue: string;
  gross_gaming_revenue: string;
  total_transactions: number;
  total_tickets_sold: number;
  total_winning_tickets: number;
}

// Live Game Sales
export interface LiveGameSalesItem {
  game_id: number;
  draw_id: string;
  ticket_id: number;
  bet_count: number;
  staked_numbers: string;
  retailer_number: string;
  lmc_public_id: string | null;
  serial_number: string;
  sales_channel: string;
  sales_time: string;
  ticket_number: number;
  paid: string;
  expired: string;
}

export interface LiveGameSalesReport {
  total: number;
  items: LiveGameSalesItem[];
}

// Detailed Draw Accounting
export interface DetailedDrawAccountingItem {
  serial_no: number;
  draw_id: string;
  ticket_public_id: string;
  sales_timestamp: string;
  sales_channel: string;
  stakes_per_line: string;
  game_type: string;
  staked_no: string;
  retailer: string;
  winning_no: string | null;
  no_of_bets: number;
  no_of_bets_cumulative: number;
  amount_staked: number;
  amount_staked_cumulative: number;
  win_lose: string;
  claim_status: string;
  expiry_status: string;
  win_bets_cumulative: number;
  winning_amount: number;
  winning_amount_cumulative: number;
}

// Payout
export interface PayoutDetail {
  ticket_id: number;
  winning_amount: number;
  paid_at: string;
  payout_method: string;
  game_name: string;
  draw_identifier: string;
  retailer_public_id: string;
}

export interface PayoutReconciliationReport {
  summary: {
    total_payouts_count: number;
    total_payouts_amount: number;
  };
  total_details: number;
  details: PayoutDetail[];
}
```

---

## 9. Complete Template Example

Here's a complete minimal Win Report page structure:

```typescript
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  WinReport,  // Define your interface
  WinReportItem,
  handleAPIError,
  gameConfigurationAPI,
  GameConfiguration
} from '@/lib/api';
import Pagination from '@/components/tables/Pagination';

export default function WinReportPage() {
  // State
  const [report, setReport] = useState<WinReport | null>(null);
  const [configurations, setConfigurations] = useState<GameConfiguration[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingConfigurations, setLoadingConfigurations] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedConfiguration, setSelectedConfiguration] = useState<GameConfiguration | null>(null);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(50);
  const [isExporting, setIsExporting] = useState(false);

  // Fetch configurations on mount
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

  // Fetch report data
  const fetchWinReport = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const params = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        game_id: selectedConfiguration?.id,
      };

      const data = await reportsAPI.getWinReport(params);
      setReport(data);
    } catch (error) {
      console.error('Error fetching win report:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [selectedConfiguration, startDate, endDate, currentPage, itemsPerPage]);

  // Effects
  useEffect(() => {
    fetchConfigurations();
  }, [fetchConfigurations]);

  useEffect(() => {
    fetchWinReport();
  }, [selectedConfiguration, startDate, endDate, currentPage, fetchWinReport]);

  // Export handlers
  const handleCSVExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportWinReportCSV({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        game_id: selectedConfiguration?.id,
      });
    } catch (error) {
      console.error('CSV Export error:', error);
      setErrorMessage('Failed to export CSV report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleXLSXExport = async () => {
    setIsExporting(true);
    try {
      await reportsAPI.exportWinReportXLSX({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        game_id: selectedConfiguration?.id,
      });
    } catch (error) {
      console.error('XLSX Export error:', error);
      setErrorMessage('Failed to export XLSX report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Calculate pagination
  const totalPages = report ? Math.ceil(report.total / itemsPerPage) : 0;

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Win Report
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            View and analyze winning tickets and payouts
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={handleCSVExport}
            disabled={isExporting || !report}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            Export CSV
          </button>
          <button
            onClick={handleXLSXExport}
            disabled={isExporting || !report}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            Export XLSX
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Game
            </label>
            <select
              value={selectedConfiguration?.id || ''}
              onChange={(e) => {
                const config = configurations.find(c => c.id === Number(e.target.value));
                setSelectedConfiguration(config || null);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">-- Select Game --</option>
              {configurations.map(config => (
                <option key={config.id} value={config.id}>
                  {config.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white cursor-pointer"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={fetchWinReport}
            disabled={loading || !selectedConfiguration}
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

      {/* Report Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading report...</p>
            </div>
          </div>
        ) : report && report.items.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Ticket
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Draw
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Winning Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Retailer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {report.items.map((item: WinReportItem) => (
                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        {item.ticket_number}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.draw_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600 dark:text-green-400">
                        GHS {Number(item.winning_amount).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.retailer}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.claim_status === 'claimed'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                        }`}>
                          {item.claim_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <div className="text-sm text-gray-700 dark:text-gray-300">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, report.total)} of {report.total} results
                </div>
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <h3 className="text-sm font-medium text-gray-900 dark:text-white">No data</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Select a game and date range to view win report.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## 10. Implementation Checklist

- [ ] Define `WinReport`, `WinReportItem`, `WinReportParams` interfaces in `/src/lib/api.ts`
- [ ] Add report API methods to `reportsAPI` object (fetch, export CSV, export XLSX, export PDF)
- [ ] Create `/src/app/(admin)/reports/win-report/` directory
- [ ] Create `page.tsx` with complete page component
- [ ] Test date filtering
- [ ] Test pagination
- [ ] Test export functionality (CSV, XLSX, PDF)
- [ ] Test with game configuration selection
- [ ] Test error handling
- [ ] Test dark mode
- [ ] Test responsive design on mobile
- [ ] Add navigation link in reports main page (if needed)

---

## 11. Key Files Reference

| File | Purpose |
|------|---------|
| `/src/lib/api.ts` | API client, types, and endpoints |
| `/src/app/(admin)/reports/page.tsx` | Main reports dashboard |
| `/src/app/(admin)/reports/[report-name]/page.tsx` | Individual report pages |
| `/src/components/tables/Pagination.tsx` | Pagination component |
| `/src/hooks/useAutoRefresh.ts` | Auto-refresh hook |
| `/src/hooks/usePermissions.ts` | Permission checking |
| `/src/hooks/useSortableData.ts` | Data sorting |
| `tailwind.config.js` | Tailwind configuration |

---

## 12. Common Issues & Solutions

### Date Format
- **Issue:** API expects YYYY-MM-DD format
- **Solution:** Use `new Date(dateString).toISOString().split('T')[0]`

### Pagination Calculation
- **Issue:** Incorrect page count
- **Solution:** `Math.ceil(total / itemsPerPage)`

### Dark Mode Not Working
- **Issue:** Missing dark: prefixes
- **Solution:** Always use `dark:bg-gray-800 dark:text-white` patterns

### Loading States
- **Issue:** Flickering UI
- **Solution:** Use `useMemo` for calculated metrics (see live-game-sales-report)

### Export Button Disabled
- **Issue:** Button stays disabled after export
- **Solution:** Ensure `isExporting` state is reset in finally block

---

End of Guide
