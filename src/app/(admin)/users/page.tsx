'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { User, userAPI, ListUsersParams, handleAPIError, Region, Market } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import UserFilters from '@/components/user-management/UserFilters';
import UserCard from '@/components/user-management/UserCard';
import UserApprovalActions from '@/components/user-management/UserApprovalActions';
import Pagination from '@/components/user-management/Pagination';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { useSortableData } from '@/hooks/useSortableData';
import { SortableTable, SortableTableHeader, TableBody } from '@/components/ui/table/sortable-table';

// User role colors and badges
const normalizeRole = (role: unknown, user?: User): string => {
  if (!role && user?.role_id) {
    // Map role_id to string if role name is missing
    const roleMap: Record<number, string> = {
      1: 'super_admin',
      2: 'admin',
      4: 'lmc',
      5: 'retailer',
    };
    return roleMap[user.role_id] || '';
  }
  if (!role) return '';
  // role can be a string, an object like { name: 'super_admin' }, or an array
  if (Array.isArray(role)) {
    const first = role[0] as unknown;
    return typeof first === 'string' ? first : (first as { name?: string })?.name || '';
  }
  if (typeof role === 'object' && role !== null) return (role as { name?: string }).name || '';
  return String(role);
};

const getRoleBadge = (user: User) => {
  const r = normalizeRole(user.role, user);
  const roleConfig = {
    'super_admin': { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Super Admin' },
    'admin': { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Admin' },
    'lmc': { bg: 'bg-green-100', text: 'text-green-800', label: 'LMC' },
    'retailer': { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Retailer' },
    'support': { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Support' },
  };
  
  const config = roleConfig[r as keyof typeof roleConfig] || { bg: 'bg-gray-100', text: 'text-gray-800', label: r };
  
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
};

const getStatusBadge = (user: User) => {
  if (user.is_banned) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
        Banned
      </span>
    );
  }
  
  if (!user.is_active) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
        Inactive
      </span>
    );
  }
  
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
      Active
    </span>
  );
};

export default function UserManagementPage() {
  const { user: _currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Pagination and filtering
  const [currentPage, setCurrentPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [pageSize] = useState(20);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [filters, setFilters] = useState<ListUsersParams>({
    skip: 0,
    limit: 20,
    include_deleted: false,
    role: undefined,
    search: '',
    region_id: undefined,
    market_ids: undefined,
  });

  // Sorting hook
  const { sortedData: sortedUsers, sortConfig, requestSort } = useSortableData(users);

  const fetchRegions = useCallback(async () => {
    try {
      const data = await userAPI.getRegions();
      setRegions(data);
    } catch (err) {
      console.error('Error fetching regions:', err);
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to fetch regions: ${errorMessage}`);
    }
  }, []);

  const fetchMarkets = useCallback(async () => {
    try {
      const data = await userAPI.getMarkets({ is_active: true });
      setMarkets(data);
    } catch (err) {
      console.error('Error fetching markets:', err);
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to fetch markets: ${errorMessage}`);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const params: ListUsersParams = {
        skip: (currentPage - 1) * pageSize,
        limit: pageSize,
        include_deleted: filters.include_deleted,
        role: filters.role || undefined,
        search: filters.search || undefined,
        region_id: filters.region_id || undefined,
        market_ids: filters.market_ids || undefined,
      };

      // Fetch paginated users
      const paginatedData = await userAPI.listUsers(params);

      setUsers(paginatedData.items);
      setTotalUsers(paginatedData.total);

    } catch (err) {
      console.error('Error fetching users:', err);
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to fetch users: ${errorMessage}`);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, filters]);

  useEffect(() => {
    fetchRegions();
    fetchMarkets();
  }, [fetchRegions, fetchMarkets]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleFilterChange = (key: keyof ListUsersParams, value: string | boolean | number | number[] | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1); // Reset to first page when filters change
  };

  const handleSearch = () => {
    fetchUsers();
  };

  const handleUserApproved = (approvedUser: User) => {
    // Update the user in the list
    setUsers(prev => prev.map(u => u.id === approvedUser.id ? approvedUser : u));
    // Refresh stats to reflect changes
    fetchUsers();
  };

  const totalPages = Math.ceil(totalUsers / pageSize);

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">User Management</h1>
      </div>

      {/* Filters and Search */}
      <UserFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onSearch={handleSearch}
        loading={loading}
        regions={regions}
        markets={markets}
      />

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <svg className="h-5 w-5 text-red-500 dark:text-red-400 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <p className="text-sm font-medium text-red-800 dark:text-red-200">{error}</p>
          </div>
        </div>
      )}

      {/* Users Section */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Users</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'table'
                  ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
              title="Table view"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'cards'
                  ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
              title="Card view"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
            </svg>
            <h3 className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">No users found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Try adjusting your search criteria or filters.
            </p>
          </div>
          ) : viewMode === 'cards' ? (
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sortedUsers.map((user, index) => (
                  <UserCard
                    key={index}
                    user={user}
                    onApproved={handleUserApproved}
                    showApprovalActions={true}
                  />
                ))}
              </div>
            </div>
        ) : (
          <SortableTable>
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <SortableTableHeader
                  sortKey="email"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  User
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="role"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Role
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="is_active"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Status
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="wallet.balance"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Wallet Balance
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="last_login_at"
                  currentSortKey={sortConfig?.key || null}
                  sortDirection={sortConfig?.direction || null}
                  onSort={requestSort}
                  sortable={true}
                >
                  Last Login
                </SortableTableHeader>
                <SortableTableHeader
                  sortable={false}
                  align="right"
                >
                  Actions
                </SortableTableHeader>
              </tr>
            </thead>
            <TableBody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {sortedUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <div className="h-10 w-10 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center">
                              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                {user.email?.charAt(0).toUpperCase() || '?'}
                              </span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {user.lmc_profile?.business_name || user.retailer_profile?.full_name || user.email || 'N/A'}
                            </div>
                            {(user.lmc_public_id || user.retailer_public_id) && (
                              <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                                ID: {user.lmc_public_id || user.retailer_public_id}
                              </div>
                            )}
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {user.email || 'N/A'}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {user.phone_number || 'N/A'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getRoleBadge(user)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(user)}
                        {user.is_banned && user.banned_until && (
                          <div className="text-xs text-red-600 dark:text-red-400 mt-1">
                            Until: {formatDate(user.banned_until)}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {user.wallet ? formatCurrency(user.wallet.balance) : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {formatDate(user.last_login_at)}
                      </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <UserApprovalActions
                          user={user}
                          onApproved={handleUserApproved}
                          size="sm"
                        />
                        <Link
                          href={`/users/${user.id}`}
                          className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                        >
                          View Details
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </TableBody>
            </SortableTable>
        )}
      </div>

      {/* Pagination */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={totalUsers}
        pageSize={pageSize}
      />
    </div>
  );
}