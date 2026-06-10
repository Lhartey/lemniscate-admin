'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  User,
  userAPI,
  WalletTransaction,
  WalletTransactionParams,
  PaginatedUserActivity,
  UpdateUserStatusPayload,
  UpdateLMCProfilePayload,
  UpdateRetailerProfilePayload,
  BanUserPayload,
  WalletTopupPayload,
  UpdateUserPasswordPayload,
  handleAPIError
} from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { GHANA_REGIONS } from '@/constants/regions';
import { GHANA_BANKS } from '@/constants/banks';
import { Modal } from '@/components/ui/modal';
import toast from 'react-hot-toast';
import Pagination from '@/components/tables/Pagination';
import DatePicker from '@/components/form/date-picker';

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user: _currentUser } = useAuth();
  const userId = parseInt(params.id as string);

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retailers, setRetailers] = useState<User[]>([]);

  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showBanModal, setShowBanModal] = useState(false);
  const [showTopupModal, setShowTopupModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Form states
  const [editForm, setEditForm] = useState<UpdateLMCProfilePayload | UpdateRetailerProfilePayload>({} as UpdateLMCProfilePayload | UpdateRetailerProfilePayload);
  const [banForm, setBanForm] = useState<BanUserPayload>({ reason: '', duration_days: undefined });
  const [topupForm, setTopupForm] = useState<WalletTopupPayload>({ amount: 0, description: '' });
  const [passwordForm, setPasswordForm] = useState<UpdateUserPasswordPayload>({ new_password: '' });

  // Activity and transactions
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [activity, setActivity] = useState<PaginatedUserActivity>({ total: 0, items: [] });
  const [activeTab, setActiveTab] = useState<'profile' | 'wallet' | 'activity' | 'retailers'>('profile');

  // Wallet transaction filters
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [limit] = useState<number>(100);
  const [totalTransactions, setTotalTransactions] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Loading states
  const [updating, setUpdating] = useState(false);
  const [banning, setBanning] = useState(false);
  const [unbanning, setUnbanning] = useState(false);
  const [toppingUp, setToppingUp] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const fetchUser = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const userData = await userAPI.getUser(userId);
      setUser(userData);
      
      // Initialize edit form with current user data
      if (userData.lmc_profile) {
        setEditForm({
          business_name: userData.lmc_profile.business_name || '',
          lmc_contact_number: userData.lmc_profile.lmc_contact_number || '',
          region: userData.lmc_profile.region || '',
          address: userData.lmc_profile.address || '',
          ghana_card_number: userData.lmc_profile.ghana_card_number || '',
          bank_name: userData.lmc_profile.bank_name || '',
          bank_account_number: userData.lmc_profile.bank_account_number || '',
          momo_number: userData.lmc_profile.momo_number || '',
          momo_wallet_provider: 'MTN',
          type_of_lmc: '',
          scheme_id: userData.lmc_profile.scheme?.id,
        });
      } else if (userData.retailer_profile) {
        setEditForm({
          full_name: userData.retailer_profile.full_name || '',
          retailer_contact_number: userData.retailer_profile.retailer_contact_number || '',
          region: userData.retailer_profile.region || '',
          address: userData.retailer_profile.address || '',
          ghana_card_number: userData.retailer_profile.ghana_card_number || '',
          bank_name: userData.retailer_profile.bank_name || '',
          bank_account_number: userData.retailer_profile.bank_account_number || '',
          momo_number: userData.retailer_profile.momo_number || '',
          momo_wallet_provider: 'MTN',
          device_serial_number: userData.retailer_profile.pos_device?.serial_number || userData.retailer_profile.assigned_machine_number || '',
        });
      }
    } catch (err) {
      console.error('Error fetching user:', err);
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const fetchTransactions = useCallback(async () => {
    try {
      const skip = (currentPage - 1) * limit;
      const params: WalletTransactionParams = {
        skip,
        limit,
      };

      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;

      const data = await userAPI.getUserWalletTransactions(userId, params);
      setTransactions(data);
      // Note: We'll need to get total count from the API response when it's updated
      // For now, we'll set it to the length of transactions
      setTotalTransactions(data.length);
    } catch (err) {
      console.error('Error fetching transactions:', err);
    }
  }, [userId, currentPage, limit, fromDate, toDate]);

  const fetchActivity = useCallback(async () => {
    try {
      const data = await userAPI.getUserActivity(userId, { limit: 10 });
      setActivity(data);
    } catch (err) {
      console.error('Error fetching activity:', err);
    }
  }, [userId]);

  const fetchRetailers = useCallback(async () => {
    if (!user?.lmc_profile?.id) return;
    
    try {
      const data = await userAPI.getLMCRetailers(user.lmc_profile.id);
      setRetailers(data);
    } catch (err) {
      console.error('Error fetching retailers:', err);
    }
  }, [user?.lmc_profile?.id]);

  useEffect(() => {
    if (userId) {
      fetchUser();
    }
  }, [userId, fetchUser]);

  useEffect(() => {
    if (user && activeTab === 'wallet') {
      fetchTransactions();
    } else if (user && activeTab === 'activity') {
      fetchActivity();
    } else if (user && activeTab === 'retailers' && user.lmc_profile) {
      fetchRetailers();
    }
  }, [user, activeTab, fetchTransactions, fetchActivity, fetchRetailers]);

  const _handleStatusToggle = async () => {
    if (!user) return;
    
    try {
      setUpdating(true);
      const payload: UpdateUserStatusPayload = { is_active: !user.is_active };
      const updatedUser = await userAPI.updateUserStatus(userId, payload);
      setUser(updatedUser);
      
      toast.success(`User ${updatedUser.is_active ? 'activated' : 'deactivated'} successfully`);
    } catch (err) {
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to update user status: ${errorMessage}`);
      setError(errorMessage);
    } finally {
      setUpdating(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setUpdating(true);
      let updatedUser: User;

      if (user.lmc_profile) {
        updatedUser = await userAPI.updateLMCProfile(userId, editForm as UpdateLMCProfilePayload);
      } else if (user.retailer_profile) {
        updatedUser = await userAPI.updateRetailerProfile(userId, editForm as UpdateRetailerProfilePayload);
      } else {
        throw new Error('User has no profile to update');
      }

      setUser(updatedUser);
      setShowEditModal(false);
      
      toast.success('Profile updated successfully');
    } catch (err) {
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to update profile: ${errorMessage}`);
      setError(errorMessage);
    } finally {
      setUpdating(false);
    }
  };

  const handleBanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setBanning(true);
      const updatedUser = await userAPI.banUser(userId, banForm);
      setUser(updatedUser);
      setShowBanModal(false);
      setBanForm({ reason: '', duration_days: undefined });

      toast.success('User banned successfully');
    } catch (err) {
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to ban user: ${errorMessage}`);
      setError(errorMessage);
    } finally {
      setBanning(false);
    }
  };

  const handleUnban = async () => {
    if (!user) return;

    try {
      setUnbanning(true);
      const updatedUser = await userAPI.unbanUser(userId);
      setUser(updatedUser);

      toast.success('User unbanned successfully');
    } catch (err) {
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to unban user: ${errorMessage}`);
      setError(errorMessage);
    } finally {
      setUnbanning(false);
    }
  };

  const handleTopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setToppingUp(true);
      await userAPI.topupUserWallet(userId, topupForm);
      setShowTopupModal(false);
      setTopupForm({ amount: 0, description: '' });
      
      toast.success(`Wallet topped up with ${topupForm.amount.toLocaleString('en-GH', { style: 'currency', currency: 'GHS' })} successfully`);
      
      // Refresh user data to get updated wallet balance
      fetchUser();
    } catch (err) {
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to top up wallet: ${errorMessage}`);
      setError(errorMessage);
    } finally {
      setToppingUp(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setUpdatingPassword(true);
      await userAPI.updateUserPassword(userId, passwordForm);
      setShowPasswordModal(false);
      setPasswordForm({ new_password: '' });

      toast.success('Password updated successfully');
    } catch (err) {
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to update password: ${errorMessage}`);
      setError(errorMessage);
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleExport = async (format: 'csv' | 'xlsx') => {
    try {
      setIsExporting(true);
      const skip = (currentPage - 1) * limit;

      // Build query parameters
      const queryParams = new URLSearchParams({
        skip: skip.toString(),
        limit: limit.toString(),
      });

      if (fromDate) queryParams.append('from_date', fromDate);
      if (toDate) queryParams.append('to_date', toDate);

      if (format === 'csv') {
        queryParams.append('export_csv', 'true');
      } else {
        queryParams.append('export_xlsx', 'true');
      }

      // Get the token from localStorage
      const tokens = localStorage.getItem('auth_tokens');
      let authToken = '';
      if (tokens) {
        try {
          const parsedTokens = JSON.parse(tokens);
          authToken = parsedTokens.access_token;
        } catch (error) {
          console.error('Error parsing auth tokens:', error);
        }
      }

      // Make the API call with blob response type
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/users/${userId}/wallet/transactions?${queryParams.toString()}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Get the blob from the response
      const blob = await response.blob();

      // Create a download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Set the filename based on format
      const filename = `wallet_transactions_${userId}_${new Date().toISOString().split('T')[0]}.${format}`;
      link.setAttribute('download', filename);

      // Trigger the download
      document.body.appendChild(link);
      link.click();

      // Clean up
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`Exported as ${format.toUpperCase()} successfully`);
    } catch (err) {
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to export: ${errorMessage}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleApplyFilters = () => {
    setCurrentPage(1); // Reset to first page when filters change
    fetchTransactions();
  };

  const handleResetFilters = () => {
    setFromDate('');
    setToDate('');
    setCurrentPage(1);
    // Trigger refetch with cleared filters
    setTimeout(() => fetchTransactions(), 0);
  };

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

  const normalizeRole = (role: unknown): string => {
    if (!role) return '';
    if (Array.isArray(role)) {
      const first = role[0] as unknown;
      return typeof first === 'string' ? first : (first as { name?: string })?.name || '';
    }
    if (typeof role === 'object' && role !== null) return (role as { name?: string }).name || '';
    return String(role);
  };

  const getRoleBadge = (role: unknown) => {
    const roleConfig = {
      'super_admin': { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Super Admin' },
      'admin': { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Admin' },
      'lmc': { bg: 'bg-green-100', text: 'text-green-800', label: 'LMC' },
      'retailer': { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Retailer' },
      'support': { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Support' },
    };
    
  const r = normalizeRole(role);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a70]"></div>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-lg mb-4">{error}</div>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-[#1e3a70] text-white rounded-md hover:bg-[#163057]"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-600 dark:text-gray-400 text-lg mb-4">User not found</div>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-[#1e3a70] text-white rounded-md hover:bg-[#163057]"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <button
                onClick={() => router.back()}
                className="flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Users
              </button>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {user.lmc_profile?.business_name || user.retailer_profile?.full_name || user.email}
              </h1>
              <div className="flex items-center space-x-3 mt-2">
                {getRoleBadge(user.role)}
                {getStatusBadge(user)}
              </div>
            </div>
            <div className="flex space-x-3">
              {/* {!user.is_banned && (
                <button
                  onClick={handleStatusToggle}
                  disabled={updating}
                  className={`px-4 py-2 rounded-md text-sm font-medium ${
                    user.is_active
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-green-600 hover:bg-green-700 text-white'
                  } disabled:opacity-50`}
                >
                  {updating ? 'Updating...' : user.is_active ? 'Deactivate' : 'Activate'}
                </button>
              )} */}
              {(user.lmc_profile || user.retailer_profile) && (
                <button
                  onClick={() => setShowEditModal(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Edit Profile
                </button>
              )}
              {user.is_banned ? (
                <button
                  onClick={handleUnban}
                  disabled={unbanning}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                >
                  {unbanning ? 'Unbanning...' : 'Unban User'}
                </button>
              ) : (
                <button
                  onClick={() => setShowBanModal(true)}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                >
                  Ban User
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Error Messages */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4 mb-6">
            <div className="text-red-800 dark:text-red-200">{error}</div>
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
          <nav className="-mb-px flex space-x-8">
            {[
              'profile',
              ...(user?.role !== 'admin' && user?.role !== 'super_admin' ? ['wallet'] : []),
              'activity',
              ...(user?.lmc_profile ? ['retailers'] : [])
            ].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as 'profile' | 'wallet' | 'activity' | 'retailers')}
                className={`py-2 px-1 border-b-2 font-medium text-sm capitalize ${
                  activeTab === tab
                    ? 'border-[#1e3a70] text-[#1e3a70] dark:text-[#5a8fd4]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Information */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Basic Information</h3>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</dt>
                  <dd className="text-sm text-gray-900 dark:text-white">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone Number</dt>
                  <dd className="text-sm text-gray-900 dark:text-white">{user.phone_number}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Role</dt>
                  <dd className="text-sm text-gray-900 dark:text-white">{user.role}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Date Registered</dt>
                  <dd className="text-sm text-gray-900 dark:text-white">{formatDate(user.created_at)}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Last Login</dt>
                  <dd className="text-sm text-gray-900 dark:text-white">{formatDate(user.last_login_at)}</dd>
                </div>
                {user.is_banned && (
                  <>
                    <div>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Ban Reason</dt>
                      <dd className="text-sm text-red-600 dark:text-red-400">{user.ban_reason}</dd>
                    </div>
                    {user.banned_until && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Banned Until</dt>
                        <dd className="text-sm text-red-600 dark:text-red-400">{formatDate(user.banned_until)}</dd>
                      </div>
                    )}
                  </>
                )}
              </dl>
              <div className="mt-6 flex space-x-3">
                <button
                  onClick={() => setShowPasswordModal(true)}
                  className="px-3 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm"
                >
                  Change Password
                </button>
                {user.wallet && user.role !== 'admin' && user.role !== 'super_admin' && (
                  <button
                    onClick={() => setShowTopupModal(true)}
                    className="px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
                  >
                    Top Up Wallet
                  </button>
                )}
              </div>
            </div>

            {/* Profile Information */}
            {(user.lmc_profile || user.retailer_profile) && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  {user.lmc_profile ? 'LMC Profile' : 'Retailer Profile'}
                </h3>
                <dl className="space-y-3">
                  {user.lmc_profile && (
                    <>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Business Name</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.lmc_profile.business_name}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Contact Number</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.lmc_profile.lmc_contact_number}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Region</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.lmc_profile.region}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Address</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.lmc_profile.address}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Ghana Card Number</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.lmc_profile.ghana_card_number}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Bank</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.lmc_profile.bank_name}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Bank Account</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.lmc_profile.bank_account_number}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Mobile Money</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.lmc_profile.momo_number}</dd>
                      </div>
                      {user.lmc_profile.scheme && (
                        <div>
                          <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Commission Scheme</dt>
                          <dd className="text-sm text-gray-900 dark:text-white">
                            {user.lmc_profile.scheme.name} ({user.lmc_profile.scheme.commission_rate}%)
                          </dd>
                        </div>
                      )}
                    </>
                  )}
                  
                  {user.retailer_profile && (
                    <>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Retailer ID</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.retailer_public_id || user.retailer_profile.public_id}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Full Name</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.retailer_profile.full_name}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Contact Number</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.retailer_profile.retailer_contact_number}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Region</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.retailer_profile.region}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Address</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.retailer_profile.address}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Location</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">
                          {user.retailer_profile.latitude}, {user.retailer_profile.longitude}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Ghana Card Number</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.retailer_profile.ghana_card_number}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Device Serial Number</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.retailer_profile.pos_device?.serial_number || user.retailer_profile.assigned_machine_number || 'N/A'}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Commission Rate</dt>
                        <dd className="text-sm text-gray-900 dark:text-white">{user.retailer_profile.commission_rate}%</dd>
                      </div>
                      {user.retailer_profile.pos_device && (
                        <div>
                          <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Device Name</dt>
                          <dd className="text-sm text-gray-900 dark:text-white">
                            {user.retailer_profile.pos_device.device_name}
                          </dd>
                        </div>
                      )}
                    </>
                  )}
                </dl>
              </div>
            )}

            {/* Wallet Information */}
            {user.wallet && user.role !== 'admin' && user.role !== 'super_admin' && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Wallet Information</h3>
                <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-2">
                  {formatCurrency(user.wallet.balance)}
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Last updated: {formatDate(user.wallet.updated_at)}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'wallet' && user.role !== 'admin' && user.role !== 'super_admin' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">Wallet Transactions</h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleExport('csv')}
                    disabled={isExporting || transactions.length === 0}
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                  >
                    {isExporting ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Exporting...
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Export CSV
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleExport('xlsx')}
                    disabled={isExporting || transactions.length === 0}
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                  >
                    {isExporting ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Exporting...
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Export XLSX
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <label htmlFor="from-date-wallet" className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                      From
                    </label>
                    <div className="w-full sm:w-auto">
                      <DatePicker
                        id="from-date-wallet"
                        mode="single"
                        defaultDate={fromDate || undefined}
                        placeholder="Select start date"
                        onChange={(selectedDates) => {
                          if (selectedDates.length > 0) {
                            const date = selectedDates[0];
                            const formattedDate = new Date(date).toISOString().split('T')[0];
                            setFromDate(formattedDate);
                          }
                        }}
                      />
                    </div>
                  </div>
                  <span className="hidden sm:block text-gray-400">—</span>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <label htmlFor="to-date-wallet" className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                      To
                    </label>
                    <div className="w-full sm:w-auto">
                      <DatePicker
                        id="to-date-wallet"
                        mode="single"
                        defaultDate={toDate || undefined}
                        placeholder="Select end date"
                        onChange={(selectedDates) => {
                          if (selectedDates.length > 0) {
                            const date = selectedDates[0];
                            const formattedDate = new Date(date).toISOString().split('T')[0];
                            setToDate(formattedDate);
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Apply Button */}
                <div className="flex items-end space-x-2">
                  <button
                    onClick={handleApplyFilters}
                    className="px-4 py-2 bg-[#1e3a70] text-white rounded-md hover:bg-[#163057] text-sm"
                  >
                    Apply Filters
                  </button>
                  <button
                    onClick={handleResetFilters}
                    className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Balance After
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {transactions.length > 0 ? (
                    transactions.map((transaction) => (
                      <tr key={transaction.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {formatDate(transaction.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {transaction.transaction_type}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                          {transaction.description}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <span className={transaction.amount >= 0 ? 'text-green-600' : 'text-red-600'}>
                            {transaction.amount >= 0 ? '+' : ''}{formatCurrency(transaction.amount)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {formatCurrency(transaction.balance_after)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                        No transactions found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {totalTransactions > limit && (
              <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-center">
                <Pagination
                  currentPage={currentPage}
                  totalPages={Math.ceil(totalTransactions / limit)}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">User Activity</h3>
            </div>

            {/* Activity Summary */}
            {activity.summary && (
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
                    <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Intakes</div>
                    <div className="mt-1 text-2xl font-semibold text-green-600 dark:text-green-400">
                      GHS {Number(activity.summary.total_intakes).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
                    <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Stakes</div>
                    <div className="mt-1 text-2xl font-semibold text-blue-600 dark:text-blue-400">
                      GHS {Number(activity.summary.total_stakes).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="p-6">
              <div className="flow-root">
                <ul className="-mb-8">
                  {activity.items.map((item, index) => (
                    <li key={index}>
                      <div className="relative pb-8">
                        {index !== activity.items.length - 1 && (
                          <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200 dark:bg-gray-600" />
                        )}
                        <div className="relative flex space-x-3">
                          <div>
                            <span className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center ring-8 ring-white dark:ring-gray-800">
                              <svg className="h-4 w-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                            <div>
                              <p className="text-sm text-gray-900 dark:text-white">
                                {item.description}
                                {item.amount && (
                                  <span className="font-medium text-green-600 dark:text-green-400 ml-2">
                                    {formatCurrency(item.amount)}
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {item.activity_type}
                                {item.reference_id && ` • Ref: ${item.reference_id}`}
                              </p>
                            </div>
                            <div className="text-right text-sm whitespace-nowrap text-gray-500 dark:text-gray-400">
                              {formatDate(item.timestamp)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'retailers' && user?.lmc_profile && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Retailers under {user.lmc_profile.business_name} ({retailers.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              {retailers.length > 0 ? (
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Retailer Information
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Contact
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Location
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Wallet Balance
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {retailers.map((retailer) => (
                      <tr key={retailer.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {retailer.retailer_profile?.full_name || 'N/A'}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              ID: {retailer.retailer_profile?.public_id || retailer.id}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              Device: {retailer.retailer_profile?.pos_device?.serial_number || retailer.retailer_profile?.assigned_machine_number || 'N/A'}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {retailer.email}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {retailer.retailer_profile?.retailer_contact_number || retailer.phone_number}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {retailer.retailer_profile?.region || 'N/A'}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400 max-w-32 truncate" title={retailer.retailer_profile?.address}>
                            {retailer.retailer_profile?.address || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            retailer.is_banned 
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                              : retailer.is_active 
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
                          }`}>
                            {retailer.is_banned ? 'Banned' : retailer.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {retailer.wallet ? `₵${Number(retailer.wallet.balance).toFixed(2)}` : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <Link
                            href={`/users/${retailer.id}`}
                            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600 transition-colors duration-200"
                          >
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            View Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No retailers found</h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    This LMC doesn&apos;t have any retailers yet.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modals */}
        {showEditModal && (user.lmc_profile || user.retailer_profile) && (
          <Modal
            isOpen={showEditModal}
            onClose={() => setShowEditModal(false)}
            className="p-6"
          >
            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Edit {user.lmc_profile ? 'LMC' : 'Retailer'} Profile
              </h3>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
              {user.lmc_profile && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Business Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={(editForm as UpdateLMCProfilePayload).business_name || ''}
                      onChange={(e) => setEditForm({...editForm, business_name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Contact Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={(editForm as UpdateLMCProfilePayload).lmc_contact_number || ''}
                      onChange={(e) => setEditForm({...editForm, lmc_contact_number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Region <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={(editForm as UpdateLMCProfilePayload).region || ''}
                      onChange={(e) => setEditForm({...editForm, region: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    >
                      <option value="">Select Region</option>
                      {GHANA_REGIONS.map((region) => (
                        <option key={region} value={region}>{region}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Address <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={(editForm as UpdateLMCProfilePayload).address || ''}
                      onChange={(e) => setEditForm({...editForm, address: e.target.value})}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Ghana Card Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={(editForm as UpdateLMCProfilePayload).ghana_card_number || ''}
                      onChange={(e) => setEditForm({...editForm, ghana_card_number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Bank <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={(editForm as UpdateLMCProfilePayload).bank_name || ''}
                      onChange={(e) => setEditForm({...editForm, bank_name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    >
                      <option value="">Select Bank</option>
                      {GHANA_BANKS.map((bank) => (
                        <option key={bank} value={bank}>{bank}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Bank Account Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={(editForm as UpdateLMCProfilePayload).bank_account_number || ''}
                      onChange={(e) => setEditForm({...editForm, bank_account_number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Mobile Money Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={(editForm as UpdateLMCProfilePayload).momo_number || ''}
                      onChange={(e) => setEditForm({...editForm, momo_number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Mobile Money Provider
                    </label>
                    <select
                      value={(editForm as UpdateLMCProfilePayload).momo_wallet_provider || 'MTN'}
                      onChange={(e) => setEditForm({...editForm, momo_wallet_provider: e.target.value as 'MTN' | 'Vodafone' | 'AirtelTigo'})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                    >
                      <option value="MTN">MTN</option>
                      <option value="Vodafone">Vodafone</option>
                      <option value="AirtelTigo">AirtelTigo</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Type of LMC
                    </label>
                    <input
                      type="text"
                      value={(editForm as UpdateLMCProfilePayload).type_of_lmc || ''}
                      onChange={(e) => setEditForm({...editForm, type_of_lmc: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      placeholder="e.g., Individual, Corporate"
                    />
                  </div>
                </>
              )}

              {user.retailer_profile && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={(editForm as UpdateRetailerProfilePayload).full_name || ''}
                      onChange={(e) => setEditForm({...editForm, full_name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Contact Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={(editForm as UpdateRetailerProfilePayload).retailer_contact_number || ''}
                      onChange={(e) => setEditForm({...editForm, retailer_contact_number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Region <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={(editForm as UpdateRetailerProfilePayload).region || ''}
                      onChange={(e) => setEditForm({...editForm, region: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    >
                      <option value="">Select Region</option>
                      {GHANA_REGIONS.map((region) => (
                        <option key={region} value={region}>{region}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Address <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={(editForm as UpdateRetailerProfilePayload).address || ''}
                      onChange={(e) => setEditForm({...editForm, address: e.target.value})}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Ghana Card Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={(editForm as UpdateRetailerProfilePayload).ghana_card_number || ''}
                      onChange={(e) => setEditForm({...editForm, ghana_card_number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Bank
                    </label>
                    <select
                      value={(editForm as UpdateRetailerProfilePayload).bank_name || ''}
                      onChange={(e) => setEditForm({...editForm, bank_name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                    >
                      <option value="">Select Bank</option>
                      {GHANA_BANKS.map((bank) => (
                        <option key={bank} value={bank}>{bank}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Bank Account Number
                    </label>
                    <input
                      type="text"
                      value={(editForm as UpdateRetailerProfilePayload).bank_account_number || ''}
                      onChange={(e) => setEditForm({...editForm, bank_account_number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Mobile Money Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={(editForm as UpdateRetailerProfilePayload).momo_number || ''}
                      onChange={(e) => setEditForm({...editForm, momo_number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Mobile Money Provider
                    </label>
                    <select
                      value={(editForm as UpdateRetailerProfilePayload).momo_wallet_provider || 'MTN'}
                      onChange={(e) => setEditForm({...editForm, momo_wallet_provider: e.target.value as 'MTN' | 'Vodafone' | 'AirtelTigo'})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                    >
                      <option value="MTN">MTN</option>
                      <option value="Vodafone">Vodafone</option>
                      <option value="AirtelTigo">AirtelTigo</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Device Serial Number
                    </label>
                    <input
                      type="text"
                      value={(editForm as UpdateRetailerProfilePayload).device_serial_number || ''}
                      onChange={(e) => setEditForm({...editForm, device_serial_number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                      placeholder="Optional"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end space-x-3 pt-4 sticky bottom-0 bg-white dark:bg-gray-800 pb-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-4 py-2 bg-[#1e3a70] text-white rounded-md hover:bg-[#163057] disabled:opacity-50"
                >
                  {updating ? 'Updating...' : 'Update Profile'}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {showBanModal && (
          <Modal
            isOpen={showBanModal}
            onClose={() => setShowBanModal(false)}
            className="p-6"
          >
            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Ban User
              </h3>
            </div>
            <form onSubmit={handleBanSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Ban Reason
                </label>
                <textarea
                  value={banForm.reason}
                  onChange={(e) => setBanForm({...banForm, reason: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                  placeholder="Enter reason for banning this user..."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Duration (days) - Optional
                </label>
                <input
                  type="number"
                  min="1"
                  value={banForm.duration_days || ''}
                  onChange={(e) => setBanForm({...banForm, duration_days: e.target.value ? parseInt(e.target.value) : undefined})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                  placeholder="Leave empty for permanent ban"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowBanModal(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={banning}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
                >
                  {banning ? 'Banning...' : 'Ban User'}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {showTopupModal && (
          <Modal
            isOpen={showTopupModal}
            onClose={() => setShowTopupModal(false)}
            className="p-6"
          >
            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Top Up Wallet
              </h3>
            </div>
            <form onSubmit={handleTopupSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Amount (GHS)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={topupForm.amount || ''}
                  onChange={(e) => setTopupForm({...topupForm, amount: parseFloat(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  value={topupForm.description}
                  onChange={(e) => setTopupForm({...topupForm, description: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                  placeholder="Enter description for this top-up..."
                  required
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowTopupModal(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={toppingUp}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                >
                  {toppingUp ? 'Processing...' : 'Top Up Wallet'}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {showPasswordModal && (
          <Modal
            isOpen={showPasswordModal}
            onClose={() => setShowPasswordModal(false)}
            className="p-6"
          >
            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Change Password
              </h3>
            </div>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={passwordForm.new_password}
                  onChange={(e) => setPasswordForm({...passwordForm, new_password: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-[#1e3a70] focus:border-[#1e3a70] dark:bg-gray-700 dark:text-white"
                  minLength={8}
                  required
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Password must be at least 8 characters long
                </p>
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingPassword}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {updatingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </div>
  );
}
