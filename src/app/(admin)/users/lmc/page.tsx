'use client';

import React, { useState, useEffect } from 'react';
import { User, userAPI, financialAPI, handleAPIError, CreateLMCPayload, CreateRetailerPayload, WalletTopupPayload } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { GHANA_REGIONS } from '@/constants/regions';
import { GHANA_BANKS } from '@/constants/banks';
import { Modal } from '@/components/ui/modal';

export default function LMCManagementPage() {
  const { user: _currentUser } = useAuth();
  const [lmcs, setLMCs] = useState<User[]>([]);
  const [allRetailers, setAllRetailers] = useState<User[]>([]);
  const [expandedLMCs, setExpandedLMCs] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreateRetailerModal, setShowCreateRetailerModal] = useState(false);
  const [showTopupModal, setShowTopupModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [creatingRetailer, setCreatingRetailer] = useState(false);
  const [toppingUp, setToppingUp] = useState(false);
  const [selectedLMC, setSelectedLMC] = useState<User | null>(null);
  const [selectedRetailer, setSelectedRetailer] = useState<User | null>(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Create LMC form state
  const [createForm, setCreateForm] = useState<CreateLMCPayload>({
    email: '',
    phone_number: '',
    password: '',
    business_name: '',
    lmc_contact_number: '',
    region: '',
    address: '',
    ghana_card_number: '',
    bank_name: '',
    bank_account_number: '',
    momo_number: '',
    file_attachments: '',
  });

  // Create Retailer form state
  const [retailerForm, setRetailerForm] = useState<CreateRetailerPayload>({
    email: '',
    phone_number: '',
    password: '',
    full_name: '',
    retailer_contact_number: '',
    region: '',
    address: '',
    latitude: 0,
    longitude: 0,
    ghana_card_number: '',
    assigned_machine_number: '',
    bank_name: '',
    bank_account_number: '',
    momo_number: '',
    commission_rate: 0,
    file_attachments: '',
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

  // Statistics
  const totalLMCs = lmcs.length;
  const activeLMCs = lmcs.filter(lmc => lmc.is_active && !lmc.is_banned).length;
  const bannedLMCs = lmcs.filter(lmc => lmc.is_banned).length;
  const inactiveLMCs = lmcs.filter(lmc => !lmc.is_active).length;

  const fetchLMCs = React.useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const data = await userAPI.getLMCs();
      setLMCs(data);
    } catch (error) {
      console.error('Error fetching LMCs:', error);
      setErrorMessage(handleAPIError(error));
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

  const toggleLMCExpansion = async (lmcId: number, _lmcProfileId?: number) => {
    const newExpandedLMCs = new Set(expandedLMCs);
    
    if (expandedLMCs.has(lmcId)) {
      // Collapse - remove from expanded set
      newExpandedLMCs.delete(lmcId);
      setExpandedLMCs(newExpandedLMCs);
    } else {
      // Expand - add to expanded set and potentially fetch retailers if not already loaded
      newExpandedLMCs.add(lmcId);
      setExpandedLMCs(newExpandedLMCs);
      
      // If retailers haven't been loaded yet, load them
      if (allRetailers.length === 0) {
        await fetchAllRetailers();
      }
    }
  };

  const getLMCRetailers = (lmcProfileId?: number): User[] => {
    if (!lmcProfileId) return [];
    return allRetailers.filter(retailer => 
      retailer.retailer_profile?.lmc_id === lmcProfileId
    );
  };

  useEffect(() => {
    fetchLMCs();
    fetchAllRetailers();
  }, [fetchLMCs, fetchAllRetailers]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Required field validation
    if (!createForm.email.trim()) errors.email = 'Email is required';
    if (!createForm.phone_number.trim()) errors.phone_number = 'Phone number is required';
    if (!createForm.password.trim()) errors.password = 'Password is required';
    if (!createForm.business_name.trim()) errors.business_name = 'Business name is required';
    if (!createForm.lmc_contact_number.trim()) errors.lmc_contact_number = 'LMC contact number is required';
    if (!createForm.region.trim()) errors.region = 'Region is required';
    if (!createForm.address.trim()) errors.address = 'Address is required';
    if (!createForm.ghana_card_number.trim()) errors.ghana_card_number = 'Ghana Card number is required';
    if (!createForm.bank_name.trim()) errors.bank_name = 'Bank name is required';
    if (!createForm.bank_account_number.trim()) errors.bank_account_number = 'Bank account number is required';
    if (!createForm.momo_number.trim()) errors.momo_number = 'Mobile money number is required';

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

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateRetailerForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Required field validation
    if (!retailerForm.email.trim()) errors.email = 'Email is required';
    if (!retailerForm.phone_number.trim()) errors.phone_number = 'Phone number is required';
    if (!retailerForm.password.trim()) errors.password = 'Password is required';
    if (!retailerForm.full_name.trim()) errors.full_name = 'Full name is required';
    if (!retailerForm.retailer_contact_number.trim()) errors.retailer_contact_number = 'Retailer contact number is required';
    if (!retailerForm.region.trim()) errors.region = 'Region is required';
    if (!retailerForm.address.trim()) errors.address = 'Address is required';
    if (!retailerForm.ghana_card_number.trim()) errors.ghana_card_number = 'Ghana Card number is required';
    if (!retailerForm.assigned_machine_number.trim()) errors.assigned_machine_number = 'Machine number is required';
    if (!retailerForm.bank_name.trim()) errors.bank_name = 'Bank name is required';
    if (!retailerForm.bank_account_number.trim()) errors.bank_account_number = 'Bank account number is required';
    if (!retailerForm.momo_number.trim()) errors.momo_number = 'Mobile money number is required';

    // Email validation
    if (retailerForm.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(retailerForm.email)) {
      errors.email = 'Please enter a valid email address';
    }

    // Phone number validation (basic)
    if (retailerForm.phone_number && retailerForm.phone_number.length < 10) {
      errors.phone_number = 'Phone number must be at least 10 digits';
    }

    // Password validation
    if (retailerForm.password && retailerForm.password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    // Commission rate validation
    if (retailerForm.commission_rate < 0 || retailerForm.commission_rate > 100) {
      errors.commission_rate = 'Commission rate must be between 0 and 100';
    }

    setRetailerFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateLMC = async () => {
    if (!validateForm()) return;

    try {
      setCreating(true);
      setErrorMessage('');
      
      await userAPI.createLMC(createForm);
      setSuccessMessage(`LMC ${createForm.business_name} created successfully`);
      
      // Reset form and close modal
      setCreateForm({
        email: '',
        phone_number: '',
        password: '',
        business_name: '',
        lmc_contact_number: '',
        region: '',
        address: '',
        ghana_card_number: '',
        bank_name: '',
        bank_account_number: '',
        momo_number: '',
        file_attachments: '',
      });
      setFormErrors({});
      setShowCreateModal(false);
      
      // Refresh LMCs list
      await fetchLMCs();
      await fetchAllRetailers();
    } catch (error) {
      console.error('Error creating LMC:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setCreating(false);
    }
  };

    const handleInputChange = (field: string, value: string) => {
    setCreateForm(prev => ({
      ...prev,
      [field]: value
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
    setErrorMessage('');
    setSuccessMessage('');
    
    try {
      await financialAPI.topupWallet(selectedRetailer.id, topupForm);
      setSuccessMessage(`Successfully topped up ₵${topupForm.amount.toFixed(2)} to ${selectedRetailer.retailer_profile?.full_name || selectedRetailer.email}'s wallet`);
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
      setErrorMessage(error instanceof Error ? error.message : 'An error occurred while topping up the wallet');
    } finally {
      setToppingUp(false);
    }
  };

  const openTopupModal = (retailer: User) => {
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
    setErrorMessage('');
    setSuccessMessage('');
    
    try {
      await userAPI.createLMC(createForm);
      setSuccessMessage('LMC created successfully!');
      setShowCreateModal(false);
      
      // Reset form
      setCreateForm({
        email: '',
        phone_number: '',
        password: '',
        business_name: '',
        lmc_contact_number: '',
        region: '',
        address: '',
        ghana_card_number: '',
        bank_name: '',
        bank_account_number: '',
        momo_number: '',
        file_attachments: '',
      });
      setFormErrors({});
      
      // Refresh LMC list
      await fetchLMCs();
      await fetchAllRetailers();
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'An error occurred while creating the LMC');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateRetailer = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateRetailerForm() || !selectedLMC?.lmc_profile?.id) return;
    
    setCreatingRetailer(true);
    setErrorMessage('');
    setSuccessMessage('');
    
    try {
      await userAPI.createRetailer(selectedLMC.lmc_profile.id, retailerForm);
      setSuccessMessage('Retailer created successfully!');
      setShowCreateRetailerModal(false);
      
      // Reset form
      setRetailerForm({
        email: '',
        phone_number: '',
        password: '',
        full_name: '',
        retailer_contact_number: '',
        region: '',
        address: '',
        latitude: 0,
        longitude: 0,
        ghana_card_number: '',
        assigned_machine_number: '',
        bank_name: '',
        bank_account_number: '',
        momo_number: '',
        commission_rate: 0,
        file_attachments: '',
      });
      setRetailerFormErrors({});
      setSelectedLMC(null);
      
      // Refresh LMC list and retailers to get updated retailer counts
      await fetchLMCs();
      await fetchAllRetailers();
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'An error occurred while creating the retailer');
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
      region: '',
      address: '',
      ghana_card_number: '',
      bank_name: '',
      bank_account_number: '',
      momo_number: '',
      file_attachments: '',
    });
    setFormErrors({});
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            LMC Management
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage Licensed Management Companies (LMCs)
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            Create New LMC
          </button>
        </div>
      </div>

      {/* Success/Error Messages */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-green-800">{successMessage}</p>
            </div>
            <div className="ml-auto pl-3">
              <button
                onClick={() => setSuccessMessage('')}
                className="inline-flex text-green-400 hover:text-green-600"
              >
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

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
            <div className="ml-auto pl-3">
              <button
                onClick={() => setErrorMessage('')}
                className="inline-flex text-red-400 hover:text-red-600"
              >
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Total LMCs
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {totalLMCs}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Active LMCs
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {activeLMCs}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Banned LMCs
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {bannedLMCs}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Inactive LMCs
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {inactiveLMCs}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LMCs Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">
            Licensed Management Companies ({totalLMCs})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {/* Empty header for expand/collapse arrow */}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Business Information
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Contact Information
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Retailers
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Wallet Balance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {lmcs.map((lmc) => {
                const lmcRetailers = getLMCRetailers(lmc.lmc_profile?.id);
                const isExpanded = expandedLMCs.has(lmc.id);
                
                return (
                  <React.Fragment key={lmc.id}>
                    {/* Main LMC Row */}
                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      {/* Expand/Collapse Arrow */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => toggleLMCExpansion(lmc.id, lmc.lmc_profile?.id)}
                          className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        >
                          <svg
                            className={`w-4 h-4 text-gray-500 dark:text-gray-400 transition-transform duration-200 ${
                              isExpanded ? 'transform rotate-90' : ''
                            }`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </td>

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
                        {lmc.wallet ? `₵${lmc.wallet.balance.toFixed(2)}` : 'N/A'}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => {
                            setSelectedLMC(lmc);
                            setShowCreateRetailerModal(true);
                          }}
                          className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-blue-500 dark:hover:bg-blue-600 transition-colors duration-200"
                        >
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          Add Retailer
                        </button>
                      </td>
                    </tr>

                    {/* Retailers Dropdown Row */}
                    {isExpanded && (
                      <tr>
                        <td colSpan={8} className="px-6 py-0 bg-gray-50 dark:bg-gray-900">
                          <div className="py-4">
                            {lmcRetailers.length > 0 ? (
                              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                                <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                                  <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                                    Retailers under {lmc.lmc_profile?.business_name || 'this LMC'} ({lmcRetailers.length})
                                  </h4>
                                </div>
                                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                                  {lmcRetailers.map((retailer) => (
                                    <div key={retailer.id} className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700">
                                      <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                          <div className="flex items-center space-x-3">
                                            <div className="flex-1">
                                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                {retailer.retailer_profile?.full_name || 'N/A'}
                                              </div>
                                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                                {retailer.email} • {retailer.retailer_profile?.retailer_contact_number || retailer.phone_number}
                                              </div>
                                              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                ID: {retailer.retailer_profile?.public_id || retailer.id} • 
                                                Machine: {retailer.retailer_profile?.assigned_machine_number || 'N/A'} • 
                                                Region: {retailer.retailer_profile?.region || 'N/A'}
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                        <div className="flex items-center space-x-4">
                                          <div className="text-right">
                                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                                              ₵{retailer.wallet?.balance?.toFixed(2) || '0.00'}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                              Commission: {retailer.retailer_profile?.commission_rate || 0}%
                                            </div>
                                          </div>
                                          <div className="flex items-center space-x-2">
                                            <button
                                              onClick={() => openTopupModal(retailer)}
                                              className="inline-flex items-center px-2.5 py-1.5 border border-transparent text-xs font-medium rounded text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-blue-900/20 transition-colors duration-200"
                                              title="Top-up wallet"
                                            >
                                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                              </svg>
                                              Top-up
                                            </button>
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(retailer)}`}>
                                              {getStatusText(retailer)}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <div className="text-center py-6">
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                  No retailers found for this LMC
                                </div>
                                <button
                                  onClick={() => {
                                    setSelectedLMC(lmc);
                                    setShowCreateRetailerModal(true);
                                  }}
                                  className="mt-2 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                                >
                                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                  </svg>
                                  Add First Retailer
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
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
                          Email Address <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <input
                            id="email"
                            name="email"
                            type="email"
                            value={createForm.email}
                            onChange={(e) => handleInputChange('email', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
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
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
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
                        <div className="mt-2">
                          <input
                            id="password"
                            name="password"
                            type="password"
                            value={createForm.password}
                            onChange={(e) => handleInputChange('password', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.password ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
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
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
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
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.lmc_contact_number ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.lmc_contact_number && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.lmc_contact_number}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="region" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Region <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <select
                            id="region"
                            name="region"
                            value={createForm.region}
                            onChange={(e) => handleInputChange('region', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.region ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          >
                            <option value="">Select a region</option>
                            {GHANA_REGIONS.map((region) => (
                              <option key={region} value={region}>
                                {region}
                              </option>
                            ))}
                          </select>
                          {formErrors.region && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.region}</p>
                          )}
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="address" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Address <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <textarea
                            id="address"
                            name="address"
                            rows={3}
                            value={createForm.address}
                            onChange={(e) => handleInputChange('address', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.address ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.address && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.address}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="ghana_card_number" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Ghana Card Number <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <input
                            id="ghana_card_number"
                            name="ghana_card_number"
                            type="text"
                            value={createForm.ghana_card_number}
                            onChange={(e) => handleInputChange('ghana_card_number', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.ghana_card_number ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.ghana_card_number && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.ghana_card_number}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Financial Information */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-white">Financial Information</h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="bank_name" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          Bank Name <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-2">
                          <select
                            id="bank_name"
                            name="bank_name"
                            value={createForm.bank_name}
                            onChange={(e) => handleInputChange('bank_name', e.target.value)}
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.bank_name ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          >
                            <option value="">Select a bank</option>
                            {GHANA_BANKS.map((bank) => (
                              <option key={bank} value={bank}>
                                {bank}
                              </option>
                            ))}
                          </select>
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
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.bank_account_number ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.bank_account_number && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.bank_account_number}</p>
                          )}
                        </div>
                      </div>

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
                            className={`block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                              formErrors.momo_number ? 'ring-red-300' : 'ring-gray-300'
                            } placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400`}
                          />
                          {formErrors.momo_number && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.momo_number}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="file_attachments" className="block text-sm font-medium leading-6 text-gray-900 dark:text-white">
                          File Attachments
                        </label>
                        <div className="mt-2">
                          <input
                            id="file_attachments"
                            name="file_attachments"
                            type="text"
                            value={createForm.file_attachments}
                            onChange={(e) => handleInputChange('file_attachments', e.target.value)}
                            placeholder="File URL or reference"
                            className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6 dark:bg-gray-700 dark:text-white dark:ring-gray-600 dark:placeholder:text-gray-400"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              </div>

          <div className="mt-5 pt-3 border-t border-gray-200 dark:border-gray-700 flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-3">
            <button
              type="button"
              onClick={closeCreateModal}
              className="mt-3 sm:mt-0 inline-flex justify-center rounded-md bg-white px-4 py-2 text-sm font-medium text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:w-auto dark:bg-gray-700 dark:text-gray-300 dark:ring-gray-600 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateLMC}
              disabled={creating}
              className="inline-flex justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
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
            Create Retailer for {selectedLMC?.lmc_profile?.business_name || selectedLMC?.business_name || 'LMC'}
          </h3>
          <form onSubmit={handleCreateRetailer} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Email <span className="text-red-500">*</span>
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

              {/* Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={retailerForm.password}
                  onChange={(e) => handleRetailerInputChange('password', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.password ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter password"
                />
                {retailerFormErrors.password && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.password}</p>
                )}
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

              {/* Region */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Region <span className="text-red-500">*</span>
                </label>
                <select
                  value={retailerForm.region}
                  onChange={(e) => handleRetailerInputChange('region', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.region ? 'border-red-500' : 'border-gray-300'
                  }`}
                >
                  <option value="">Select region</option>
                  {GHANA_REGIONS.map(region => (
                    <option key={region} value={region}>{region}</option>
                  ))}
                </select>
                {retailerFormErrors.region && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.region}</p>
                )}
              </div>

              {/* Ghana Card Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Ghana Card Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={retailerForm.ghana_card_number}
                  onChange={(e) => handleRetailerInputChange('ghana_card_number', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.ghana_card_number ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter Ghana Card number"
                />
                {retailerFormErrors.ghana_card_number && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.ghana_card_number}</p>
                )}
              </div>

              {/* Assigned Machine Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Assigned Machine Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={retailerForm.assigned_machine_number}
                  onChange={(e) => handleRetailerInputChange('assigned_machine_number', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.assigned_machine_number ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter machine number"
                />
                {retailerFormErrors.assigned_machine_number && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.assigned_machine_number}</p>
                )}
              </div>

              {/* Bank Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Bank Name <span className="text-red-500">*</span>
                </label>
                <select
                  value={retailerForm.bank_name}
                  onChange={(e) => handleRetailerInputChange('bank_name', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.bank_name ? 'border-red-500' : 'border-gray-300'
                  }`}
                >
                  <option value="">Select bank</option>
                  {GHANA_BANKS.map(bank => (
                    <option key={bank} value={bank}>{bank}</option>
                  ))}
                </select>
                {retailerFormErrors.bank_name && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.bank_name}</p>
                )}
              </div>

              {/* Bank Account Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Bank Account Number <span className="text-red-500">*</span>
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

              {/* Mobile Money Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Mobile Money Number <span className="text-red-500">*</span>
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

              {/* Commission Rate */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Commission Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={retailerForm.commission_rate}
                  onChange={(e) => handleRetailerInputChange('commission_rate', parseFloat(e.target.value) || 0)}
                  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    retailerFormErrors.commission_rate ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter commission rate"
                />
                {retailerFormErrors.commission_rate && (
                  <p className="mt-1 text-xs text-red-600">{retailerFormErrors.commission_rate}</p>
                )}
              </div>
            </div>

            {/* Address (full width) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Address <span className="text-red-500">*</span>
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

            {/* Location coordinates (optional) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Latitude (Optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={retailerForm.latitude || ''}
                  onChange={(e) => handleRetailerInputChange('latitude', parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Enter latitude"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Longitude (Optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={retailerForm.longitude || ''}
                  onChange={(e) => handleRetailerInputChange('longitude', parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Enter longitude"
                />
              </div>
            </div>
          </form>

          <div className="mt-5 pt-3 border-t border-gray-200 dark:border-gray-700 flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-3">
            <button
              type="button"
              onClick={() => {
                setShowCreateRetailerModal(false);
                setSelectedLMC(null);
                setRetailerFormErrors({});
              }}
              className="mt-3 sm:mt-0 inline-flex justify-center rounded-md bg-white px-4 py-2 text-sm font-medium text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:w-auto dark:bg-gray-700 dark:text-gray-300 dark:ring-gray-600 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateRetailer}
              disabled={creatingRetailer}
              className="inline-flex justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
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

          <div className="mt-5 pt-3 border-t border-gray-200 dark:border-gray-700 flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-3">
            <button
              type="button"
              onClick={() => {
                setShowTopupModal(false);
                setSelectedRetailer(null);
                setTopupFormErrors({});
              }}
              className="mt-3 sm:mt-0 inline-flex justify-center rounded-md bg-white px-4 py-2 text-sm font-medium text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:w-auto dark:bg-gray-700 dark:text-gray-300 dark:ring-gray-600 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleTopupRetailer}
              disabled={toppingUp}
              className="inline-flex justify-center rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {toppingUp ? 'Processing...' : `Top-up ₵${topupForm.amount?.toFixed(2) || '0.00'}`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
