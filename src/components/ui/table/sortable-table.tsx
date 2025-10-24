import React, { ReactNode } from 'react';
import { ChevronUpIcon, ChevronDownIcon } from '@heroicons/react/20/solid';
import { SortDirection } from '@/hooks/useSortableData';

// Props for SortableTableHeader
interface SortableTableHeaderProps {
  children: ReactNode;
  sortKey?: string;
  currentSortKey?: string | null;
  sortDirection?: SortDirection;
  onSort?: (key: string) => void;
  sortable?: boolean;
  className?: string;
  align?: 'left' | 'center' | 'right';
}

// SortableTableHeader Component
export const SortableTableHeader: React.FC<SortableTableHeaderProps> = ({
  children,
  sortKey,
  currentSortKey,
  sortDirection,
  onSort,
  sortable = false,
  className = '',
  align = 'left',
}) => {
  const isSorted = sortKey && currentSortKey === sortKey;
  const isAscending = isSorted && sortDirection === 'asc';
  const isDescending = isSorted && sortDirection === 'desc';

  const handleClick = () => {
    if (sortable && sortKey && onSort) {
      onSort(sortKey);
    }
  };

  const baseClasses = `px-6 py-3 text-xs font-medium uppercase tracking-wider`;
  const alignClasses = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
  };
  const colorClasses = `text-gray-500 dark:text-gray-300`;
  const cursorClass = sortable ? 'cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors' : '';

  const combinedClassName = `${baseClasses} ${alignClasses[align]} ${colorClasses} ${cursorClass} ${className}`;

  if (!sortable) {
    return (
      <th className={combinedClassName}>
        {children}
      </th>
    );
  }

  return (
    <th
      className={combinedClassName}
      onClick={handleClick}
    >
      <div className="flex items-center space-x-1">
        <span>{children}</span>
        {sortable && (
          <span className="inline-flex flex-col">
            <ChevronUpIcon
              className={`h-3 w-3 ${
                isAscending
                  ? 'text-gray-900 dark:text-white'
                  : 'text-gray-400 dark:text-gray-500'
              }`}
            />
            <ChevronDownIcon
              className={`h-3 w-3 -mt-1 ${
                isDescending
                  ? 'text-gray-900 dark:text-white'
                  : 'text-gray-400 dark:text-gray-500'
              }`}
            />
          </span>
        )}
      </div>
    </th>
  );
};

// Props for SortableTable wrapper
interface SortableTableProps {
  children: ReactNode;
  className?: string;
}

// SortableTable wrapper component
export const SortableTable: React.FC<SortableTableProps> = ({ children, className = '' }) => {
  return (
    <div className="overflow-x-auto">
      <table className={`min-w-full divide-y divide-gray-200 dark:divide-gray-700 ${className}`}>
        {children}
      </table>
    </div>
  );
};

// Export additional utility components that work with sortable tables
export { Table, TableHeader, TableBody, TableRow, TableCell } from './index';