# Win Report - Quick Reference

## Directory Structure
```
src/app/(admin)/reports/win-report/page.tsx  <- Create here
src/lib/api.ts                                <- Add interfaces & API methods
```

## Files You Need to Modify/Create

### 1. Add to `/src/lib/api.ts`

**Add these interfaces:**
```typescript
export interface WinReportItem {
  id: number;
  ticket_id: number;
  ticket_number: number;
  draw_id: string;
  game_id: number;
  winning_amount: string | number;
  retailer: string;
  retailer_number?: string;
  claim_status: string;
  claimed_date?: string;
  expiry_date?: string;
  game_name?: string;
  sales_time?: string;
  // Add other fields as needed
}

export interface WinReport {
  total: number;
  items: WinReportItem[];
  summary?: {
    total_wins: number;
    total_winning_amount: number;
    claimed_count: number;
    unclaimed_count: number;
  };
}

export interface WinReportParams extends DateRangeParams, PaginationParams {
  game_id?: number;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}
```

**Add these methods to `reportsAPI` object:**
```typescript
getWinReport: async (params?: WinReportParams): Promise<WinReport> => {
  const response: AxiosResponse<WinReport> = await apiClient.get('/admin/reports/win-report', {
    params,
  });
  return response.data;
},

exportWinReportCSV: async (params?: Omit<WinReportParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
  const response = await apiClient.get('/admin/reports/win-report', {
    params: { ...params, export_csv: true },
    responseType: 'blob',
  });

  const blob = new Blob([response.data], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `win-report-${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
},

exportWinReportXLSX: async (params?: Omit<WinReportParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
  const response = await apiClient.get('/admin/reports/win-report', {
    params: { ...params, export_xlsx: true },
    responseType: 'blob',
  });

  const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `win-report-${Date.now()}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
},

exportWinReportPDF: async (params?: Omit<WinReportParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
  const response = await apiClient.get('/admin/reports/win-report', {
    params: { ...params, export_pdf: true },
    responseType: 'blob',
  });

  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `win-report-${Date.now()}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
},
```

### 2. Create `/src/app/(admin)/reports/win-report/page.tsx`

Use the template provided in the full guide. Key components:
- Header with title and export buttons
- Filter section (game, date range)
- Metrics cards (optional)
- Data table with columns
- Pagination
- Error handling
- Loading states

## Common Patterns to Follow

### State Management
```typescript
const [report, setReport] = useState<WinReport | null>(null);
const [loading, setLoading] = useState(false);
const [errorMessage, setErrorMessage] = useState('');
const [currentPage, setCurrentPage] = useState(1);
const [isExporting, setIsExporting] = useState(false);
```

### Fetch Function
```typescript
const fetchWinReport = useCallback(async () => {
  try {
    setLoading(true);
    setErrorMessage('');
    const data = await reportsAPI.getWinReport(params);
    setReport(data);
  } catch (error) {
    setErrorMessage(handleAPIError(error));
  } finally {
    setLoading(false);
  }
}, [dependencies]);
```

### Export Function
```typescript
const handleCSVExport = async () => {
  setIsExporting(true);
  try {
    await reportsAPI.exportWinReportCSV(filterParams);
  } catch (error) {
    setErrorMessage('Failed to export CSV report.');
  } finally {
    setIsExporting(false);
  }
};
```

### Button Classes
```
Export Button:
"inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"

Load Button:
"px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors duration-200"
```

### Table Structure
```typescript
<table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
  <thead className="bg-gray-50 dark:bg-gray-900">
    <tr>
      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
        Column Name
      </th>
    </tr>
  </thead>
  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
    {items.map((item) => (
      <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
        <td className="px-6 py-4 whitespace-nowrap">
          {item.value}
        </td>
      </tr>
    ))}
  </tbody>
</table>
```

## Key Imports
```typescript
import React, { useState, useEffect, useCallback } from 'react';
import {
  reportsAPI,
  WinReport,
  WinReportItem,
  WinReportParams,
  handleAPIError,
  gameConfigurationAPI,
  GameConfiguration
} from '@/lib/api';
import Pagination from '@/components/tables/Pagination';
```

## API Endpoint Pattern
```
GET /admin/reports/win-report
- Accepts: skip, limit, start_date, end_date, game_id
- Query param: export_csv=true OR export_xlsx=true OR export_pdf=true
```

## Status Badges
```typescript
const getClaimStatusBadge = (status: string) => {
  const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
  switch (status.toLowerCase()) {
    case 'claimed':
      return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400`;
    case 'unclaimed':
      return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400`;
    case 'expired':
      return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400`;
    default:
      return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400`;
  }
};
```

## Pagination Calculation
```typescript
const itemsPerPage = 50;
const totalPages = Math.ceil((report?.total || 0) / itemsPerPage);
const startRecord = ((currentPage - 1) * itemsPerPage) + 1;
const endRecord = Math.min(currentPage * itemsPerPage, report?.total || 0);
```

## Useful References from Existing Reports
- Company Report: `/src/app/(admin)/reports/company-report/page.tsx` - Good for metric cards
- Live Game Sales: `/src/app/(admin)/reports/live-game-sales-report/page.tsx` - Good for tables & pagination
- Detailed Draw Accounting: `/src/app/(admin)/reports/detailed-draw-accounting/page.tsx` - Good for filters & detailed layout

## Testing Checklist
- [ ] Filters work correctly
- [ ] Pagination loads next/previous pages
- [ ] CSV export downloads file
- [ ] XLSX export downloads file
- [ ] PDF export downloads file
- [ ] Error messages display
- [ ] Loading spinner shows
- [ ] Empty state displays when no data
- [ ] Responsive on mobile
- [ ] Dark mode works
- [ ] Date format is correct (YYYY-MM-DD)

