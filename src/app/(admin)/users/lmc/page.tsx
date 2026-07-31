'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { User, userAPI, financialAPI, handleAPIError, CreateLMCPayload, CreateRetailerForLMCPayload, WalletTopupPayload, Market } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Modal } from '@/components/ui/modal';
import toast from 'react-hot-toast';

export default function LMCManagementPage() {
  const { user: _currentUser } = useAuth();
  const [lmcs, setLMCs] = useState<User[]>([]);
  const [allRetailers, setAllRetailers] = useState<User[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreateRetailerModal, setShowCreateRetailerModal] = useState(false);
  const [showTopupModal, setShowTopupModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [creatingRetailer, setCreatingRetailer] = useState(false);
  const [toppingUp, setToppingUp] = useState(false);
  const [selectedLMC, setSelectedLMC] = useState<User | null>(null);
  const [selectedRetailer, setSelectedRetailer] = useState<User | null>(null);

  // Create LMC form state
  const [createForm, setCreateForm] = useState<CreateLMCPayload>({
    email: '',
    phone_number: '',
    password: '',
    business_name: '',
    lmc_contact_number: '',
    market_id: 0,
    address: '',
    id_type: 'ghana_card',
    id_number: '',
    bank_name: '',
    bank_account_number: '',
    bank_branch: '',
    bank_sort_code: '',
    momo_number: '',
    momo_wallet_provider: '',
    full_name: '',
  });

  // Create Retailer form state
  const [retailerForm, setRetailerForm] = useState<CreateRetailerForLMCPayload>({
    email: '',
    phone_number: '',
    password: '',
    full_name: '',
    retailer_contact_number: '',
    market_id: 0,
    address: '',
    latitude: 0,
    longitude: 0,
    id_type: 'ghana_card',
    id_number: '',
    assigned_machine_number: '',
    bank_name: '',
    bank_account_number: '',
    bank_branch: '',
    bank_sort_code: '',
    momo_number: '',
    momo_wallet_provider: '',
    file_attachments: '',
    device_serial_number: '',
  });

  // Top-up form state
  const [topupForm, setTopupForm] = useState<WalletTopupPayload>({
    amount: 0,
    description: '',
  });

  // Form validation errors
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [retailerFormErrors, setRetailerFormErrors] = useState<Record<string, string>>({});
  const [topupFormErrors, setTopupFormErrors] = useState<Record<string, string>>({});

  // Password visibility
  const [showLMCPassword, setShowLMCPassword] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Payment method selection
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'momo' | ''>('');

  // Statistics
  const totalLMCs = lmcs.length;
  const activeLMCs = lmcs.filter(lmc => lmc.is_active && !lmc.is_banned).length;
  const bannedLMCs = lmcs.filter(lmc => lmc.is_banned).length;
  const inactiveLMCs = lmcs.filter(lmc => !lmc.is_active).length;

  const fetchLMCs = React.useCallback(async () => {
    try {
      setLoading(true);
      const data = await userAPI.getLMCs();
      setLMCs(data);
    } catch (error) {
      console.error('Error fetching LMCs:', error);
      const errorMessage = handleAPIError(error);
      toast.error(`Failed to fetch LMCs: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAllRetailers = React.useCallback(async () => {
    try {
      const retailers = await userAPI.getAllRetailers();
      setAllRetailers(retailers);
    } catch (error) {
      console.error('Error fetching retailers:', error);
    }
  }, []);

  const fetchMarkets = React.useCallback(async () => {
    try {
      const data = await userAPI.getMarkets({ is_active: true });
      setMarkets(data);
    } catch (error) {
      console.error('Error fetching markets:', error);
      const errorMessage = handleAPIError(error);
      toast.error(`Failed to fetch markets: ${errorMessage}`);
    }
  }, []);

  const getLMCRetailers = (lmcProfileId?: number): User[] => {
    if (!lmcProfileId) return [];
    return allRetailers.filter(retailer => 
      retailer.retailer_profile?.lmc_id === lmcProfileId
    );
  };

  useEffect(() => {
    fetchLMCs();
    fetchAllRetailers();
    fetchMarkets();
  }, [fetchLMCs, fetchAllRetailers, fetchMarkets]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Required field validation
    // Email is optional, but if provided, it must be valid
    if (!createForm.phone_number.trim()) errors.phone_number = 'Phone number is required';
    if (!createForm.password.trim()) errors.password = 'Password is required';
    if (!createForm.business_name.trim()) errors.business_name = 'Business name is required';
    if (!createForm.lmc_contact_number.trim()) errors.lmc_contact_number = 'LMC contact number is required';
    if (!createForm.market_id || createForm.market_id === 0) errors.market_id = 'Market is required';
    if (!createForm.address.trim()) errors.address = 'Address is required';
    // ID (id_type/id_number) is optional for LMCs.
    // Financial information is optional - users can provide either bank or mobile money details
    if (!createForm.full_name.trim()) errors.full_name = 'Full name is required';

    // Email validation
    if (createForm.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email)) {
      errors.email = 'Please enter a valid email address';
    }

    // Phone number validation (basic)
    if (createForm.phone_number && createForm.phone_number.length < 10) {
      errors.phone_number = 'Phone number must be at least 10 digits';
    }

    // Password validation
    if (createForm.password && createForm.password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    // Financial information validation - based on selected payment method
    if (!paymentMethod) {
      errors.bank_name = 'Please select a payment method';
    } else if (paymentMethod === 'bank') {
      if (!createForm.bank_name.trim()) errors.bank_name = 'Bank name is required';
      if (!createForm.bank_account_number.trim()) errors.bank_account_number = 'Bank account number is required';
    } else if (paymentMethod === 'momo') {
      if (!createForm.momo_number.trim()) errors.momo_number = 'Mobile money number is required';
      if (!createForm.momo_wallet_provider.trim()) errors.momo_wallet_provider = 'Mobile money wallet provider is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateRetailerForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Required field validation
    // Email is optional, but if provided, it must be valid
    if (!retailerForm.phone_number.trim()) errors.phone_number = 'Phone number is required';
    if (!retailerForm.full_name.trim()) errors.full_name = 'Full name is required';
    if (!retailerForm.retailer_contact_number.trim()) errors.retailer_contact_number = 'Retailer contact number is required';
    if (!retailerForm.market_id || retailerForm.market_id === 0) errors.market_id = 'Market is required';
    if (!retailerForm.address.trim()) errors.address = 'Address is required';
    // Retailers are created unclaimed: no admin password, and the device binds on first-login claim.

    // At least one payout channel is required (bank OR mobile money).
    const hasBank = !!retailerForm.bank_name.trim() && !!retailerForm.bank_account_number.trim();
    const hasMomo = !!retailerForm.momo_number.trim() && !!retailerForm.momo_wallet_provider.trim();
    if (!hasBank && !hasMomo) {
      errors.payout_channel = 'Provide at least one payout channel: a bank account (name + number) or mobile money (number + provider).';
    }
    // If a momo number is given, its provider is required (and vice versa).
    if (retailerForm.momo_number.trim() && !retailerForm.momo_wallet_provider.trim()) {
      errors.momo_wallet_provider = 'Select the mobile money provider.';
    }
    if (retailerForm.momo_wallet_provider.trim() && !retailerForm.momo_number.trim()) {
      errors.momo_number = 'Enter the mobile money number.';
    }

    // Email validation
    if (retailerForm.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(retailerForm.email)) {
      errors.email = 'Please enter a valid email address';
    }

    // Phone number validation (basic)
    if (retailerForm.phone_number && retailerForm.phone_number.length < 10) {
      errors.phone_number = 'Phone number must be at least 10 digits';
    }

    setRetailerFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateLMC = async () => {
    if (!validateForm()) return;

    try {
      setCreating(true);
      
      await userAPI.createLMC(createForm);
      
      toast.success(`LMC ${createForm.business_name} created successfully`);

      // Reset form and close modal
      setCreateForm({
        email: '',
        phone_number: '',
        password: '',
        business_name: '',
        lmc_contact_number: '',
        market_id: 0,
        address: '',
        id_type: 'ghana_card',
        id_number: '',
        bank_name: '',
        bank_account_number: '',
        momo_number: '',
        momo_wallet_provider: '',
        full_name: '',
      });
      setFormErrors({});
      setPaymentMethod('');
      setShowCreateModal(false);
      
      // Refresh LMCs list
      await fetchLMCs();
      await fetchAllRetailers();
    } catch (error) {
      console.error('Error creating LMC:', error);
      const errorMessage = handleAPIError(error);
      toast.error(`Failed to create LMC: ${errorMessage}`);
    } finally {
      setCreating(false);
    }
  };

    const handleInputChange = (field: string, value: string) => {
    setCreateForm(prev => ({
      ...prev,
      [field]: field === 'market_id' ? Number(value) : value
    }));
  };

  const validateTopupForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Amount validation
    if (!topupForm.amount || topupForm.amount <= 0) {
      errors.amount = 'Amount must be greater than 0';
    }

    // Description validation
    if (!topupForm.description.trim()) {
      errors.description = 'Description is required';
    }

    setTopupFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleTopupRetailer = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateTopupForm() || !selectedRetailer) return;
    
    setToppingUp(true);
    
    try {
      await financialAPI.topupWallet(selectedRetailer.id, topupForm);
      
      toast.success(`Successfully topped up ₵${topupForm.amount.toFixed(2)} to ${selectedRetailer.retailer_profile?.full_name || selectedRetailer.email}'s wallet`);
      setShowTopupModal(false);
      
      // Reset form
      setTopupForm({
        amount: 0,
        description: '',
      });
      setTopupFormErrors({});
      setSelectedRetailer(null);
      
      // Refresh retailers to get updated balance
      await fetchAllRetailers();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An error occurred while topping up the wallet';
      toast.error(`Failed to top up wallet: ${errorMessage}`);
    } finally {
      setToppingUp(false);
    }
  };

  const _openTopupModal = (retailer: User) => {
    setSelectedRetailer(retailer);
    setTopupForm({
      amount: 0,
      description: `Top-up for ${retailer.retailer_profile?.full_name || retailer.email}`,
    });
    setTopupFormErrors({});
    setShowTopupModal(true);
  };

  const handleRetailerInputChange = (field: string, value: string | number) => {
    setRetailerForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleTopupInputChange = (field: string, value: string | number) => {
    setTopupForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setCreating(true);
    
    try {
      await userAPI.createLMC(createForm);
      
      toast.success('LMC created successfully!');
      setShowCreateModal(false);

      // Reset form
      setCreateForm({
        email: '',
        phone_number: '',
        password: '',
        business_name: '',
        lmc_contact_number: '',
        market_id: 0,
        address: '',
        id_type: 'ghana_card',
        id_number: '',
        bank_name: '',
        bank_account_number: '',
        momo_number: '',
        momo_wallet_provider: '',
        full_name: '',
      });
      setFormErrors({});
      setPaymentMethod('');
      
      // Refresh LMC list
      await fetchLMCs();
      await fetchAllRetailers();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An error occurred while creating the LMC';
      toast.error(`Failed to create LMC: ${errorMessage}`);
    } finally {
      setCreating(false);
    }
  };

  const handleCreateRetailer = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateRetailerForm() || !selectedLMC?.lmc_profile?.id) return;

    setCreatingRetailer(true);

    try {
      await userAPI.createRetailerForLMC(selectedLMC.lmc_profile.id, retailerForm);

      toast.success('Retailer created successfully!');
      setShowCreateRetailerModal(false);

      // Reset form
      setRetailerForm({
        email: '',
        phone_number: '',
        password: '',
        full_name: '',
        retailer_contact_number: '',
        market_id: 0,
        address: '',
        latitude: 0,
        longitude: 0,
        id_type: 'ghana_card',
        id_number: '',
        assigned_machine_number: '',
        bank_name: '',
        bank_account_number: '',
        bank_branch: '',
        bank_sort_code: '',
        momo_number: '',
        momo_wallet_provider: '',
        file_attachments: '',
        device_serial_number: '',
      });
      setRetailerFormErrors({});
      setSelectedLMC(null);

      // Refresh LMC list and retailers to get updated retailer counts
      await fetchLMCs();
      await fetchAllRetailers();
    } catch (error) {
      console.error('Error creating retailer:', error);
      const errorMessage = handleAPIError(error);
      toast.error(`Failed to create retailer: ${errorMessage}`);
    } finally {
      setCreatingRetailer(false);
    }
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setCreateForm({
      email: '',
      phone_number: '',
      password: '',
      business_name: '',
      lmc_contact_number: '',
      market_id: 0,
      address: '',
      id_type: 'ghana_card',
      id_number: '',
      bank_name: '',
      bank_account_number: '',
      momo_number: '',
      momo_wallet_provider: '',
      full_name: '',
    });
    setFormErrors({});
    setPaymentMethod('');
  };

  const getStatusColor = (user: User) => {
    if (user.is_banned) {
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
    }
    if (user.is_active) {
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
    }
    return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
  };

  const getStatusText = (user: User) => {
    if (user.is_banned) {
      return 'Banned';
    }
    if (user.is_active) {
      return 'Active';
    }
    return 'Inactive';
  };

  const escapeCsvCell = (value: string | number | undefined | null): string => {
    if (value === undefined || value === null) return '';
    const s = String(value);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const handleExport = () => {
    if (lmcs.length === 0) {
      toast.error('No LMCs to export');
      return;
    }
    setIsExporting(true);
    try {
      const headers = [
        'Business Name',
        'LMC ID',
        'Scheme',
        'Email',
        'Phone / Contact',
        'Region',
        'Address',
        'Status',
        'Retailers Count',
        'Wallet Balance (₵)',
        'Last Login',
      ];
      const rows = lmcs.map((lmc) => {
        const lmcRetailers = getLMCRetailers(lmc.lmc_profile?.id);
        return [
          escapeCsvCell(lmc.lmc_profile?.business_name || lmc.business_name || ''),
          escapeCsvCell(lmc.lmc_profile?.public_id ?? lmc.id),
          escapeCsvCell(lmc.lmc_profile?.scheme?.name ?? ''),
          escapeCsvCell(lmc.email),
          escapeCsvCell(lmc.lmc_profile?.lmc_contact_number || lmc.phone_number),
          escapeCsvCell(lmc.lmc_profile?.region),
          escapeCsvCell(lmc.lmc_profile?.address),
          escapeCsvCell(getStatusText(lmc)),
          escapeCsvCell(lmcRetailers.length),
          escapeCsvCell(lmc.wallet != null ? Number(lmc.wallet.balance).toFixed(2) : ''),
          escapeCsvCell(lmc.last_login_at || ''),
        ];
      });
      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `lmc-management-${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${lmcs.length} LMC(s) to CSV`);
    } catch (err) {
      console.error('Export failed:', err);
      toast.error('Failed to export LMCs');
    } finally {
      setIsExporting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading && lmcs.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading LMCs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          LMC Management
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            disabled={isExporting || lmcs.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isExporting ? (
              <>
                <span className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Export CSV
              </>
            )}
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create New LMC
          </button>
        </div>
      </div>


      {/* Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Total LMCs</p>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{totalLMCs}</div>
            </div>
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0h3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Active LMCs</p>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{activeLMCs}</div>
            </div>
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 018.268-2.943 9.542 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Banned LMCs</p>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{bannedLMCs}</div>
            </div>
            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Inactive LMCs</p>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{inactiveLMCs}</div>
            </div>
            <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* LMCs Table */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        {/* <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Licensed Management Companies ({totalLMCs})
          </h2>
        </div> */}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Business Information
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Contact Information
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Retailers
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Wallet Balance
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {lmcs.map((lmc) => {
                const lmcRetailers = getLMCRetailers(lmc.lmc_profile?.id);
                
                return (
                  <tr key={lmc.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">

                      {/* Business Information */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {lmc.lmc_profile?.business_name || lmc.business_name || 'N/A'}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            ID: {lmc.lmc_profile?.public_id || lmc.id}
                          </div>
                          {lmc.lmc_profile?.scheme && (
                            <div className="text-sm text-blue-600 dark:text-blue-400">
                              Scheme: {lmc.lmc_profile.scheme.name}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Contact Information */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {lmc.email}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {lmc.lmc_profile?.lmc_contact_number || lmc.phone_number}
                        </div>
                      </td>

                      {/* Location */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {lmc.lmc_profile?.region || 'N/A'}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 max-w-48 truncate" title={lmc.lmc_profile?.address}>
                          {lmc.lmc_profile?.address || 'N/A'}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col space-y-1">
                          <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-medium w-fit ${getStatusColor(lmc)}`}>
                            {getStatusText(lmc)}
                          </span>
                          {lmc.is_banned && lmc.banned_until && (
                            <span className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-24" title={`Until: ${formatDate(lmc.banned_until)}`}>
                              Until: {formatDate(lmc.banned_until)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Retailers Count */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                            {lmcRetailers.length} retailers
                          </span>
                        </div>
                      </td>

                      {/* Wallet Balance */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {lmc.wallet ? `₵${Number(lmc.wallet.balance).toFixed(2)}` : 'N/A'}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/users/${lmc.id}`}
                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                          >
                            View Details
                          </Link>
                          <button
                            onClick={() => {
                              setSelectedLMC(lmc);
                              setShowCreateRetailerModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Add Retailer
                          </button>
                        </div>
                      </td>
                    </tr>
                );
              })}
            </tbody>
          </table>

          {lmcs.length === 0 && !loading && (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0h3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No LMCs found</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Get started by creating a new LMC.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Create LMC Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeCreateModal}
        className="max-w-3xl"
      >
        <div className="p-6">
          <h3 className="text-lg font-semibold leading-6 text-gray-900 dark:text-white mb-6 flex items-center">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 mr-3">
              <svg className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0h3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            Create New LMC
          </h3>
              
          <div className="max-h-[70vh] overflow-y-auto pr-2">
            <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Account Information */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-white">Account Information</h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="email" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Email Address
                        </label>
                        <div className="mt-2">
                          <input
                            id="email"
                            name="email"
                            type="email"
                            value={createForm.email}
                            onChange={(e) => handleInputChange('email', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.email ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.email && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.email}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="phone_number" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Phone Number <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <input
                            id="phone_number"
                            name="phone_number"
                            type="tel"
                            value={createForm.phone_number}
                            onChange={(e) => handleInputChange('phone_number', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.phone_number ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.phone_number && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.phone_number}</p>
                          )}
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="password" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Password <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2 relative">
                          <input
                            id="password"
                            name="password"
                            type={showLMCPassword ? "text" : "password"}
                            value={createForm.password}
                            onChange={(e) => handleInputChange('password', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.password ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400 pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowLMCPassword(!showLMCPassword)}
                            className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                          >
                            {showLMCPassword ? (
                              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                              </svg>
                            ) : (
                              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            )}
                          </button>
                          {formErrors.password && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.password}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Business Information */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-white">Business Information</h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label htmlFor="business_name" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Business Name <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <input
                            id="business_name"
                            name="business_name"
                            type="text"
                            value={createForm.business_name}
                            onChange={(e) => handleInputChange('business_name', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.business_name ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.business_name && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.business_name}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="lmc_contact_number" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          LMC Contact Number <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <input
                            id="lmc_contact_number"
                            name="lmc_contact_number"
                            type="tel"
                            value={createForm.lmc_contact_number}
                            onChange={(e) => handleInputChange('lmc_contact_number', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.lmc_contact_number ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.lmc_contact_number && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.lmc_contact_number}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="market_id" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Market <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <select
                            id="market_id"
                            name="market_id"
                            value={createForm.market_id}
                            onChange={(e) => handleInputChange('market_id', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.market_id ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          >
                            <option value="0">Select a market</option>
                            {markets.map((market) => (
                              <option key={market.id} value={market.id}>
                                {market.name}
                              </option>
                            ))}
                          </select>
                          {formErrors.market_id && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.market_id}</p>
                          )}
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="address" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Sales Location <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <textarea
                            id="address"
                            name="address"
                            rows={3}
                            value={createForm.address}
                            onChange={(e) => handleInputChange('address', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.address ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.address && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.address}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="id_type" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          ID Type
                        </label>
                        <div className="mt-2">
                          <select
                            id="id_type"
                            name="id_type"
                            value={createForm.id_type}
                            onChange={(e) => handleInputChange('id_type', e.target.value)}
                            className="block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400"
                          >
                            <option value="ghana_card">Ghana Card</option>
                            <option value="drivers_license">Driver&apos;s License</option>
                            <option value="voter_id">Voter ID</option>
                            <option value="passport">Passport</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="id_number" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          ID Number
                        </label>
                        <div className="mt-2">
                          <input
                            id="id_number"
                            name="id_number"
                            type="text"
                            value={createForm.id_number}
                            onChange={(e) => handleInputChange('id_number', e.target.value)}
                            placeholder="Enter ID number"
                            className="block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Financial Information */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-white">Financial Information</h4>

                    {/* Payment Method Selector */}
                    <div>
                      <label htmlFor="payment_method" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                        Payment Method <span className="text-red-500">*</span>
                      </label>
                      <div className="mt-2">
                        <select
                          id="payment_method"
                          name="payment_method"
                          value={paymentMethod}
                          onChange={(e) => {
                            const value = e.target.value as 'bank' | 'momo' | '';
                            setPaymentMethod(value);
                            // Clear fields when switching payment methods
                            if (value === 'bank') {
                              setCreateForm(prev => ({
                                ...prev,
                                momo_number: '',
                                momo_wallet_provider: '',
                              }));
                            } else if (value === 'momo') {
                              setCreateForm(prev => ({
                                ...prev,
                                bank_name: '',
                                bank_account_number: '',
                              }));
                            }
                          }}
                          className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                            formErrors.bank_name && !paymentMethod ? 'ring-red-300' : 'ring-gray-300'
                          } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                        >
                          <option value="">Select payment method</option>
                          <option value="bank">Bank Transfer</option>
                          <option value="momo">Mobile Money</option>
                        </select>
                        {formErrors.bank_name && !paymentMethod && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.bank_name}</p>
                        )}
                      </div>
                    </div>

                    {/* Bank Details - Only show if bank is selected */}
                    {paymentMethod === 'bank' && (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="bank_name" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                            Bank Name <span className="text-red-500">*</span>
                          </label>
                          <div className="mt-2">
                            <input
                              id="bank_name"
                              name="bank_name"
                              type="text"
                              value={createForm.bank_name}
                              onChange={(e) => handleInputChange('bank_name', e.target.value)}
                              placeholder="Enter bank name"
                              className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                                formErrors.bank_name ? 'ring-red-300' : 'ring-gray-300'
                              } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                            />
                            {formErrors.bank_name && (
                              <p className="mt-1 text-sm text-red-600">{formErrors.bank_name}</p>
                            )}
                          </div>
                        </div>

                        <div>
                          <label htmlFor="bank_account_number" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                            Bank Account Number <span className="text-red-500">*</span>
                          </label>
                          <div className="mt-2">
                            <input
                              id="bank_account_number"
                              name="bank_account_number"
                              type="text"
                              value={createForm.bank_account_number}
                              onChange={(e) => handleInputChange('bank_account_number', e.target.value)}
                              placeholder="Enter bank account number"
                              className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                                formErrors.bank_account_number ? 'ring-red-300' : 'ring-gray-300'
                              } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                            />
                            {formErrors.bank_account_number && (
                              <p className="mt-1 text-sm text-red-600">{formErrors.bank_account_number}</p>
                            )}
                          </div>
                        </div>
                        {/* Bank Branch */}
                        <div>
                          <label htmlFor="bank_branch" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">Bank Branch</label>
                          <div className="mt-2">
                            <input id="bank_branch" name="bank_branch" type="text" value={createForm.bank_branch || ''} onChange={(e) => handleInputChange('bank_branch', e.target.value)} placeholder="Enter bank branch" className="block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400" />
                          </div>
                        </div>
                        {/* Bank Sort Code */}
                        <div>
                          <label htmlFor="bank_sort_code" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">Bank Sort Code</label>
                          <div className="mt-2">
                            <input id="bank_sort_code" name="bank_sort_code" type="text" value={createForm.bank_sort_code || ''} onChange={(e) => handleInputChange('bank_sort_code', e.target.value)} placeholder="Enter bank sort code" className="block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400" />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Mobile Money Details - Only show if momo is selected */}
                    {paymentMethod === 'momo' && (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="momo_number" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                            Mobile Money Number <span className="text-red-500">*</span>
                          </label>
                          <div className="mt-2">
                            <input
                              id="momo_number"
                              name="momo_number"
                              type="tel"
                              value={createForm.momo_number}
                              onChange={(e) => handleInputChange('momo_number', e.target.value)}
                              placeholder="Enter mobile money number"
                              className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                                formErrors.momo_number ? 'ring-red-300' : 'ring-gray-300'
                              } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                            />
                            {formErrors.momo_number && (
                              <p className="mt-1 text-sm text-red-600">{formErrors.momo_number}</p>
                            )}
                          </div>
                        </div>

                        <div>
                          <label htmlFor="momo_wallet_provider" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                            Mobile Money Wallet Provider <span className="text-red-500">*</span>
                          </label>
                          <div className="mt-2">
                            <select
                              id="momo_wallet_provider"
                              name="momo_wallet_provider"
                              value={createForm.momo_wallet_provider}
                              onChange={(e) => handleInputChange('momo_wallet_provider', e.target.value)}
                              className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                                formErrors.momo_wallet_provider ? 'ring-red-300' : 'ring-gray-300'
                              } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                            >
                              <option value="">Select a provider</option>
                              <option value="MTN">MTN</option>
                              <option value="AIRTELTIGO">AirtelTigo</option>
                              <option value="TELECEL">Telecel</option>
                            </select>
                            {formErrors.momo_wallet_provider && (
                              <p className="mt-1 text-sm text-red-600">{formErrors.momo_wallet_provider}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Contact Person Details */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-white">Contact Person Details</h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label htmlFor="full_name" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <input
                            id="full_name"
                            name="full_name"
                            type="text"
                            value={createForm.full_name}
                            onChange={(e) => handleInputChange('full_name', e.target.value)}
                            placeholder="Enter contact person's full name"
                            className={`block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.full_name ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.full_name && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.full_name}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              </div>

          <div className="mt-5 pt-3 border-t border-gray-200 dark:border-gray-700 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={closeCreateModal}
              className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateLMC}
              disabled={creating}
              className="px-6 py-2.5 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {creating ? 'Creating...' : 'Create LMC'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Create Retailer Modal */}
      <Modal
        isOpen={showCreateRetailerModal}
        onClose={() => {
          setShowCreateRetailerModal(false);
          setSelectedLMC(null);
          setRetailerFormErrors({});
        }}
        className="max-w-4xl"
      >
        <div className="p-6">
          <h3 className="text-lg font-semibold leading-6 text-gray-900 dark:text-white mb-6">
            {/* Create Retailer for {selectedLMC?.lmc_profile?.business_name || selectedLMC?.business_name || 'LMC'} */}
            Create Retailer for {selectedLMC?.lmc_profile?.business_name || selectedLMC?.business_name || 'LMC'} ({selectedLMC?.lmc_profile?.public_id})
          </h3>
          <form onSubmit={handleCreateRetailer} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={retailerForm.email}
                  onChange={(e) => handleRetailerInputChange('email', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.email ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter retailer email"
                />
                {retailerFormErrors.email && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.email}</p>
                )}
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={retailerForm.phone_number}
                  onChange={(e) => handleRetailerInputChange('phone_number', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.phone_number ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter phone number"
                />
                {retailerFormErrors.phone_number && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.phone_number}</p>
                )}
              </div>

              {/* Password — retailers are created unclaimed; they set their own password on first-login claim */}
              <div className="sm:col-span-2">
                <div className="rounded-md bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 px-3 py-2">
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    No password is set here. The retailer claims their account on first login (using their public ID),
                    sets their own password, and binds their device at that point.
                  </p>
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={retailerForm.full_name}
                  onChange={(e) => handleRetailerInputChange('full_name', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.full_name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter full name"
                />
                {retailerFormErrors.full_name && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.full_name}</p>
                )}
              </div>

              {/* Retailer Contact Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Retailer Contact Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={retailerForm.retailer_contact_number}
                  onChange={(e) => handleRetailerInputChange('retailer_contact_number', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.retailer_contact_number ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter contact number"
                />
                {retailerFormErrors.retailer_contact_number && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.retailer_contact_number}</p>
                )}
              </div>

              {/* Market */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Market <span className="text-red-500">*</span>
                </label>
                <select
                  value={retailerForm.market_id}
                  onChange={(e) => handleRetailerInputChange('market_id', Number(e.target.value))}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.market_id ? 'border-red-500' : 'border-gray-300'
                  }`}
                >
                  <option value="0">Select a market</option>
                  {markets.map(market => (
                    <option key={market.id} value={market.id}>{market.name}</option>
                  ))}
                </select>
                {retailerFormErrors.market_id && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.market_id}</p>
                )}
              </div>

              {/* ID Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  ID Type
                </label>
                <select
                  value={retailerForm.id_type}
                  onChange={(e) => handleRetailerInputChange('id_type', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="ghana_card">Ghana Card</option>
                  <option value="drivers_license">Driver&apos;s License</option>
                  <option value="voter_id">Voter ID</option>
                  <option value="passport">Passport</option>
                </select>
              </div>

              {/* ID Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  ID Number
                </label>
                <input
                  type="text"
                  value={retailerForm.id_number}
                  onChange={(e) => handleRetailerInputChange('id_number', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Enter ID number"
                />
              </div>

              {/* Device Serial Number (optional — binds at claim if left blank) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Device Serial Number <span className="text-gray-400 text-xs">(optional)</span>
                </label>
                <input
                  type="text"
                  value={retailerForm.device_serial_number}
                  onChange={(e) => handleRetailerInputChange('device_serial_number', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.device_serial_number ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Pre-assign a device, or leave blank to bind at claim"
                />
                {retailerFormErrors.device_serial_number && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.device_serial_number}</p>
                )}
              </div>

              {/* Bank Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={retailerForm.bank_name}
                  onChange={(e) => handleRetailerInputChange('bank_name', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.bank_name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter bank name"
                />
                {retailerFormErrors.bank_name && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.bank_name}</p>
                )}
              </div>

              {/* Bank Account Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Bank Account Number
                </label>
                <input
                  type="text"
                  value={retailerForm.bank_account_number}
                  onChange={(e) => handleRetailerInputChange('bank_account_number', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.bank_account_number ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter bank account number"
                />
                {retailerFormErrors.bank_account_number && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.bank_account_number}</p>
                )}
              </div>

              {/* Bank Branch */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Bank Branch
                </label>
                <input
                  type="text"
                  value={retailerForm.bank_branch}
                  onChange={(e) => handleRetailerInputChange('bank_branch', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Enter bank branch"
                />
              </div>

              {/* Bank Sort Code */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Bank Sort Code
                </label>
                <input
                  type="text"
                  value={retailerForm.bank_sort_code}
                  onChange={(e) => handleRetailerInputChange('bank_sort_code', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Enter bank sort code"
                />
              </div>

              {/* Mobile Money Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Mobile Money Number
                </label>
                <input
                  type="tel"
                  value={retailerForm.momo_number}
                  onChange={(e) => handleRetailerInputChange('momo_number', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.momo_number ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter mobile money number"
                />
                {retailerFormErrors.momo_number && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.momo_number}</p>
                )}
              </div>

              {/* Mobile Money Provider */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Mobile Money Provider
                </label>
                <select
                  value={retailerForm.momo_wallet_provider}
                  onChange={(e) => handleRetailerInputChange('momo_wallet_provider', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.momo_wallet_provider ? 'border-red-500' : 'border-gray-300'
                  }`}
                >
                  <option value="">Select provider</option>
                  <option value="MTN">MTN</option>
                  <option value="AIRTELTIGO">AirtelTigo</option>
                  <option value="TELECEL">Telecel</option>
                </select>
                {retailerFormErrors.momo_wallet_provider && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.momo_wallet_provider}</p>
                )}
              </div>

            </div>

            {/* Payout channel requirement */}
            {retailerFormErrors.payout_channel && (
              <p className="text-xs text-red-600">{retailerFormErrors.payout_channel}</p>
            )}

            {/* Address (full width) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Sales Location <span className="text-red-500">*</span>
              </label>
              <textarea
                value={retailerForm.address}
                onChange={(e) => handleRetailerInputChange('address', e.target.value)}
                rows={3}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                  retailerFormErrors.address ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter full address"
              />
              {retailerFormErrors.address && (
                <p className="mt-1 text-xs text-red-600">{retailerFormErrors.address}</p>
              )}
            </div>

          </form>

          <div className="mt-5 pt-3 border-t border-gray-200 dark:border-gray-700 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setShowCreateRetailerModal(false);
                setSelectedLMC(null);
                setRetailerFormErrors({});
              }}
              className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateRetailer}
              disabled={creatingRetailer}
              className="px-6 py-2.5 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {creatingRetailer ? 'Creating...' : 'Create Retailer'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Top-up Retailer Wallet Modal */}
      <Modal
        isOpen={showTopupModal}
        onClose={() => {
          setShowTopupModal(false);
          setSelectedRetailer(null);
          setTopupFormErrors({});
        }}
        className="max-w-md"
      >
        <div className="p-6">
          <h3 className="text-lg font-semibold leading-6 text-gray-900 dark:text-white mb-6 flex items-center">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-green-100 mr-3">
              <svg className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            Top-up Retailer Wallet
          </h3>

          {selectedRetailer && (
            <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="text-sm font-medium text-gray-900 dark:text-white">
                {selectedRetailer.retailer_profile?.full_name || selectedRetailer.email}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Current Balance: ₵{selectedRetailer.wallet?.balance?.toFixed(2) || '0.00'}
              </div>
            </div>
          )}

          <form onSubmit={handleTopupRetailer} className="space-y-4">
            {/* Amount */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Amount (₵) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={topupForm.amount || ''}
                onChange={(e) => handleTopupInputChange('amount', parseFloat(e.target.value) || 0)}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                  topupFormErrors.amount ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter amount to top-up"
              />
              {topupFormErrors.amount && (
                <p className="mt-1 text-xs text-red-600">{topupFormErrors.amount}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                value={topupForm.description}
                onChange={(e) => handleTopupInputChange('description', e.target.value)}
                rows={3}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                  topupFormErrors.description ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter a description for this top-up"
              />
              {topupFormErrors.description && (
                <p className="mt-1 text-xs text-red-600">{topupFormErrors.description}</p>
              )}
            </div>
          </form>

          <div className="mt-5 pt-3 border-t border-gray-200 dark:border-gray-700 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setShowTopupModal(false);
                setSelectedRetailer(null);
                setTopupFormErrors({});
              }}
              className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleTopupRetailer}
              disabled={toppingUp}
              className="px-6 py-2.5 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {toppingUp ? 'Processing...' : `Top-up ₵${topupForm.amount?.toFixed(2) || '0.00'}`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
