'use client';

import React from 'react';
import { ListUsersParams, Region, Market } from '@/lib/api';

interface UserFiltersProps {
  filters: ListUsersParams;
  onFilterChange: (key: keyof ListUsersParams, value: string | boolean | number | number[] | undefined) => void;
  onSearch: () => void;
  loading?: boolean;
  regions?: Region[];
  markets?: Market[];
}

const UserFilters: React.FC<UserFiltersProps> = ({ filters, onFilterChange, onSearch, loading = false, regions = [], markets = [] }) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch();
  };

  // Filter markets based on selected region
  const filteredMarkets = filters.region_id
    ? markets.filter(market => market.region_id === filters.region_id)
    : markets;

  // Handle region change - clear market selection when region changes
  const handleRegionChange = (value: string) => {
    const regionId = value ? Number(value) : undefined;
    onFilterChange('region_id', regionId);
    // Clear market_ids when region is selected
    if (regionId) {
      onFilterChange('market_ids', undefined);
    }
  };

  // Handle market IDs selection with checkboxes
  const [selectedMarkets, setSelectedMarkets] = React.useState<number[]>([]);
  const [showMarketDropdown, setShowMarketDropdown] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowMarketDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarketToggle = (marketId: number) => {
    const newSelection = selectedMarkets.includes(marketId)
      ? selectedMarkets.filter(id => id !== marketId)
      : [...selectedMarkets, marketId];

    setSelectedMarkets(newSelection);
    onFilterChange('market_ids', newSelection.length > 0 ? newSelection : undefined);
  };

  const getSelectedMarketNames = () => {
    return selectedMarkets
      .map(id => markets.find(m => m.id === id)?.name)
      .filter(Boolean)
      .join(', ');
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow mb-6">
      <div className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* First Row: Search, Role, Region */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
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
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="">All Roles</option>
                <option value="super_admin">Super Admin</option>
                <option value="admin">Admin</option>
                <option value="lmc">LMC</option>
                <option value="retailer">Retailer</option>
                <option value="support">Support</option>
              </select>
            </div>

            <div>
              <label htmlFor="region" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Region
              </label>
              <select
                id="region"
                value={filters.region_id || ''}
                onChange={(e) => handleRegionChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="">All Regions</option>
                {regions.map(region => (
                  <option key={region.id} value={region.id}>{region.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Second Row: Markets (only show if region is not selected) */}
          {!filters.region_id && markets.length > 0 && (
            <div className="relative" ref={dropdownRef}>
              <label htmlFor="markets" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Markets (select multiple)
              </label>
              <div className="relative">
                <input
                  type="text"
                  id="markets"
                  readOnly
                  value={getSelectedMarketNames()}
                  onClick={() => setShowMarketDropdown(!showMarketDropdown)}
                  placeholder="Click to select markets..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white cursor-pointer"
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>

              {/* Dropdown with checkboxes */}
              {showMarketDropdown && (
                <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
                  <div className="p-2">
                    {markets.map(market => (
                      <label
                        key={market.id}
                        className="flex items-center space-x-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 rounded cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedMarkets.includes(market.id)}
                          onChange={() => handleMarketToggle(market.id)}
                          className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">{market.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Third Row: Checkbox and Button */}
          <div className="flex items-center justify-between">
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
          </div>

          {/* Active Filters Display */}
          {(filters.region_id || filters.market_ids) && (
            <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active filters:</span>
                {filters.region_id && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs rounded">
                    Region: {regions.find(r => r.id === filters.region_id)?.name}
                    <button
                      type="button"
                      onClick={() => handleRegionChange('')}
                      className="hover:text-blue-900 dark:hover:text-blue-100"
                    >
                      ×
                    </button>
                  </span>
                )}
                {filters.market_ids && !filters.region_id && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 text-xs rounded">
                    {selectedMarkets.length} market(s) selected
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMarkets([]);
                        onFilterChange('market_ids', undefined);
                      }}
                      className="hover:text-green-900 dark:hover:text-green-100"
                    >
                      ×
                    </button>
                  </span>
                )}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default UserFilters;
