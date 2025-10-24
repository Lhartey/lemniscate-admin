import { useMemo, useState } from 'react';

export type SortDirection = 'asc' | 'desc' | null;

export interface SortConfig<T> {
  key: keyof T | string;
  direction: SortDirection;
}

interface UseSortableDataReturn<T> {
  sortedData: T[];
  sortConfig: SortConfig<T> | null;
  requestSort: (key: keyof T | string) => void;
  resetSort: () => void;
}

/**
 * Custom hook for sorting table data
 * @param data - Array of data to be sorted
 * @param initialSortKey - Optional initial sort key
 * @param initialSortDirection - Optional initial sort direction
 * @returns Object containing sorted data and sort handlers
 */
export function useSortableData<T>(
  data: T[],
  initialSortKey?: keyof T | string,
  initialSortDirection: SortDirection = null
): UseSortableDataReturn<T> {
  const [sortConfig, setSortConfig] = useState<SortConfig<T> | null>(
    initialSortKey
      ? { key: initialSortKey, direction: initialSortDirection }
      : null
  );

  const sortedData = useMemo(() => {
    if (!sortConfig || !sortConfig.direction) {
      return [...data];
    }

    const sorted = [...data].sort((a, b) => {
      // Handle nested properties (e.g., "user.name")
      const getValue = (obj: unknown, path: string): unknown => {
        return path.split('.').reduce((acc: unknown, part: string) => {
          if (acc && typeof acc === 'object' && part in acc) {
            return (acc as Record<string, unknown>)[part];
          }
          return undefined;
        }, obj);
      };

      const aValue = getValue(a as unknown, sortConfig.key as string);
      const bValue = getValue(b as unknown, sortConfig.key as string);

      // Handle null/undefined values
      if (aValue == null && bValue == null) return 0;
      if (aValue == null) return 1;
      if (bValue == null) return -1;

      // Handle different data types
      let comparison = 0;

      // Numbers
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        comparison = aValue - bValue;
      }
      // Dates
      else if (aValue instanceof Date && bValue instanceof Date) {
        comparison = aValue.getTime() - bValue.getTime();
      }
      // Strings (case-insensitive)
      else {
        const aString = String(aValue).toLowerCase();
        const bString = String(bValue).toLowerCase();

        if (aString < bString) {
          comparison = -1;
        } else if (aString > bString) {
          comparison = 1;
        }
      }

      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });

    return sorted;
  }, [data, sortConfig]);

  const requestSort = (key: keyof T | string) => {
    let direction: SortDirection = 'asc';

    if (sortConfig && sortConfig.key === key) {
      if (sortConfig.direction === 'asc') {
        direction = 'desc';
      } else if (sortConfig.direction === 'desc') {
        direction = null;
      } else {
        direction = 'asc';
      }
    }

    setSortConfig(direction ? { key, direction } : null);
  };

  const resetSort = () => {
    setSortConfig(null);
  };

  return {
    sortedData,
    sortConfig,
    requestSort,
    resetSort,
  };
}