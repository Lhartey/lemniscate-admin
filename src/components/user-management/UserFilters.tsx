'use client';

import React from 'react';
import { ListUsersParams } from '@/lib/api';

interface UserFiltersProps {
  filters: ListUsersParams;
  onFilterChange: (key: keyof ListUsersParams, value: string | boolean | undefined) => void;
  onSearch: () => void;
  loading?: boolean;
}

const UserFilters: React.FC<UserFiltersProps> = ({ filters, onFilterChange, onSearch, loading = false }) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch();
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow mb-6">
      <div className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-0 sm:flex sm:items-end sm:space-x-4">
          <div className="flex-1">
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Search Users
            </label>
            <input
              type="text"
              id="search"
              placeholder="Search by email or phone number..."
              value={filters.search || ''}
              onChange={(e) => onFilterChange('search', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          
          <div>
            <label htmlFor="role" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Role
            </label>
            <select
              id="role"
              value={filters.role || ''}
              onChange={(e) => onFilterChange('role', e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="">All Roles</option>
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="lmc">LMC</option>
              <option value="retailer">Retailer</option>
              <option value="support">Support</option>
            </select>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="include_deleted"
              checked={filters.include_deleted || false}
              onChange={(e) => onFilterChange('include_deleted', e.target.checked)}
              className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
            />
            <label htmlFor="include_deleted" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
              Include deleted
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Searching...
              </div>
            ) : (
              'Search'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default UserFilters;
