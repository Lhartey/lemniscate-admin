# Table Sorting Implementation Guide

## Overview
This guide explains how to implement sortable columns in tables throughout the lottery admin application. The implementation uses a custom hook (`useSortableData`) and reusable components (`SortableTable`, `SortableTableHeader`).

## Key Components

### 1. useSortableData Hook
Location: `/src/hooks/useSortableData.ts`

This hook handles all sorting logic:
- Sorts data in ascending, descending, or no order (3-state sorting)
- Handles nested properties (e.g., "user.name", "wallet.balance")
- Supports different data types (strings, numbers, dates)
- Returns sorted data and sort control functions

### 2. SortableTableHeader Component
Location: `/src/components/ui/table/sortable-table.tsx`

Features:
- Clickable headers for sortable columns
- Visual indicators (up/down arrows) for sort direction
- Hover states for better UX
- Support for non-sortable columns (like Actions)

## Implementation Steps

### Step 1: Import Required Components

```typescript
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';
```

### Step 2: Initialize Sorting Hook

Add the sorting hook after your data state:

```typescript
// Your existing data state
const [data, setData] = useState<YourDataType[]>([]);

// Add sorting hook
const { sortedData, sortConfig, requestSort } = useSortableData(data);
```

### Step 3: Update Table Structure

Replace your existing table with the sortable components:

```tsx
<SortableTable>
  <thead className="bg-gray-50 dark:bg-gray-900/50">
    <tr>
      {/* Sortable column */}
      <SortableTableHeader
        sortKey="name"                              // The property to sort by
        currentSortKey={sortConfig?.key || null}    // Current sort key
        sortDirection={sortConfig?.direction || null} // Current direction
        onSort={requestSort}                        // Sort handler
        sortable={true}                             // Enable sorting
      >
        Name
      </SortableTableHeader>

      {/* Another sortable column for nested property */}
      <SortableTableHeader
        sortKey="user.email"                        // Nested property
        currentSortKey={sortConfig?.key || null}
        sortDirection={sortConfig?.direction || null}
        onSort={requestSort}
        sortable={true}
      >
        User Email
      </SortableTableHeader>

      {/* Non-sortable column */}
      <SortableTableHeader
        sortable={false}
        align="right"                               // Alignment option
      >
        Actions
      </SortableTableHeader>
    </tr>
  </thead>

  <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
    {sortedData.map((item) => (
      <tr key={item.id}>
        <td className="px-6 py-4">{item.name}</td>
        <td className="px-6 py-4">{item.user?.email}</td>
        <td className="px-6 py-4 text-right">
          {/* Action buttons */}
        </td>
      </tr>
    ))}
  </TableBody>
</SortableTable>
```

### Step 4: Use sortedData Instead of Original Data

**Important:** Always map over `sortedData` instead of the original data array:

```typescript
// Before (without sorting)
{data.map((item) => ...)}

// After (with sorting)
{sortedData.map((item) => ...)}
```

## Complete Example: Draws List Table

Here's how to implement sorting in the draws list:

```typescript
'use client';
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';

export default function DrawsListPage() {
  const [draws, setDraws] = useState<Draw[]>([]);

  // Initialize sorting
  const { sortedData: sortedDraws, sortConfig, requestSort } = useSortableData(draws);

  return (
    <SortableTable>
      <thead className="bg-gray-50 dark:bg-gray-900/50">
        <tr>
          <SortableTableHeader
            sortKey="draw_identifier"
            currentSortKey={sortConfig?.key || null}
            sortDirection={sortConfig?.direction || null}
            onSort={requestSort}
            sortable={true}
          >
            Draw ID
          </SortableTableHeader>

          <SortableTableHeader
            sortKey="draw_date"
            currentSortKey={sortConfig?.key || null}
            sortDirection={sortConfig?.direction || null}
            onSort={requestSort}
            sortable={true}
          >
            Draw Date
          </SortableTableHeader>

          <SortableTableHeader
            sortKey="total_sales"
            currentSortKey={sortConfig?.key || null}
            sortDirection={sortConfig?.direction || null}
            onSort={requestSort}
            sortable={true}
          >
            Total Sales
          </SortableTableHeader>

          <SortableTableHeader
            sortKey="status"
            currentSortKey={sortConfig?.key || null}
            sortDirection={sortConfig?.direction || null}
            onSort={requestSort}
            sortable={true}
          >
            Status
          </SortableTableHeader>

          <SortableTableHeader sortable={false} align="right">
            Actions
          </SortableTableHeader>
        </tr>
      </thead>

      <TableBody>
        {sortedDraws.map((draw) => (
          <tr key={draw.id}>
            <td className="px-6 py-4">{draw.draw_identifier}</td>
            <td className="px-6 py-4">{formatDate(draw.draw_date)}</td>
            <td className="px-6 py-4">{formatCurrency(draw.total_sales)}</td>
            <td className="px-6 py-4">{draw.status}</td>
            <td className="px-6 py-4 text-right">
              {/* Action buttons */}
            </td>
          </tr>
        ))}
      </TableBody>
    </SortableTable>
  );
}
```

## Advanced Features

### 1. Initial Sort

Set an initial sort when the component loads:

```typescript
const { sortedData, sortConfig, requestSort } = useSortableData(
  data,
  'created_at',  // Initial sort key
  'desc'         // Initial sort direction
);
```

### 2. Nested Properties

Sort by nested object properties:

```typescript
<SortableTableHeader
  sortKey="user.profile.name"  // Deep nesting supported
  // ... other props
>
  User Name
</SortableTableHeader>
```

### 3. Custom Sort Keys

For computed values, you might need to prepare data:

```typescript
// If you need to sort by a computed value
const dataWithComputedValues = data.map(item => ({
  ...item,
  fullName: `${item.firstName} ${item.lastName}`, // Computed value for sorting
}));

const { sortedData, sortConfig, requestSort } = useSortableData(dataWithComputedValues);
```

### 4. Resetting Sort

To reset sorting to the original order:

```typescript
const { sortedData, sortConfig, requestSort, resetSort } = useSortableData(data);

// In your component
<button onClick={resetSort}>Clear Sorting</button>
```

## Styling Customization

The components use Tailwind CSS classes that can be customized:

### Header Styling
```typescript
<SortableTableHeader
  className="custom-header-class"  // Add custom classes
  // ... other props
>
```

### Sort Indicators
The sort arrows automatically change color based on state:
- Gray (default): Column not sorted
- Dark/White: Column is actively sorted
- Hover effect: Indicates clickable header

## Best Practices

1. **Always use sortedData**: Never use the original data array when rendering sorted tables
2. **Consistent props**: Pass the same `sortConfig` and `requestSort` to all sortable headers
3. **Mark non-sortable columns**: Explicitly set `sortable={false}` for action columns
4. **Handle empty states**: The hook safely handles empty arrays and null values
5. **Performance**: The hook uses `useMemo` for efficient sorting

## Common Sortable Columns

Here are typical columns to make sortable in different sections:

### User Tables
- Email/Name
- Role
- Status (Active/Inactive)
- Wallet Balance
- Registration Date
- Last Login

### Transaction Tables
- Transaction ID
- Amount
- Date
- Status
- User

### Game/Draw Tables
- Draw ID
- Draw Date
- Total Sales
- Prize Amount
- Status
- Number of Winners

### Report Tables
- Date/Period
- Revenue
- Commission
- User Count
- Transaction Count

## Troubleshooting

### Issue: Sorting not working
- Check that you're using `sortedData` not the original data
- Verify `sortKey` matches the actual property name
- For nested properties, use dot notation: "user.email"

### Issue: Sort indicators not showing
- Ensure `@heroicons/react` is installed: `npm install @heroicons/react`
- Check that `sortable={true}` is set
- Verify all required props are passed to SortableTableHeader

### Issue: Data not updating after sort
- Make sure `useSortableData` receives the latest data array
- The hook automatically re-sorts when data changes

## Migration Checklist

When migrating existing tables to sortable:

- [ ] Import `useSortableData` hook
- [ ] Import `SortableTable`, `SortableTableHeader`, `TableBody` components
- [ ] Add sorting hook with your data
- [ ] Replace `<table>` with `<SortableTable>`
- [ ] Replace `<th>` with `<SortableTableHeader>` for each column
- [ ] Add sorting props to each sortable header
- [ ] Replace data mapping to use `sortedData`
- [ ] Test sorting in both directions for each column
- [ ] Verify sorting works with filters/search
- [ ] Check dark mode styling

## Example Files

For reference implementations, see:
- `/src/app/(admin)/users/page.tsx` - User management table with sorting
- `/src/components/ui/table/sortable-table.tsx` - Sortable table components
- `/src/hooks/useSortableData.ts` - Sorting logic hook