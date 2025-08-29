'use client';

import React, { useState, useEffect } from 'react';
import { User, userAPI, handleAPIError, CreateLMCPayload } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { GHANA_REGIONS } from '@/constants/regions';
import { GHANA_BANKS } from '@/constants/banks';
import { Modal } from '@/components/ui/modal';

export default function LMCManagementPage() {
  const { user: currentUser } = useAuth();
  const [lmcs, setLMCs] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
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

  // Form validation errors
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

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

  useEffect(() => {
    fetchLMCs();
  }, [fetchLMCs]);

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

  const handleCreateLMC = async () => {
    console.log('creating lmc')
    if (!validateForm()) return;
    console.log('creating lmc2')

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
    } catch (error) {
      console.error('Error creating LMC:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setCreating(false);
    }
  };

  const handleInputChange = (field: keyof CreateLMCPayload, value: string) => {
    setCreateForm(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }));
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
                  Wallet Balance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Created
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {lmcs.map((lmc) => (
                <tr key={lmc.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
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
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {lmc.email}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {lmc.lmc_profile?.lmc_contact_number || lmc.phone_number}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {lmc.lmc_profile?.region || 'N/A'}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400 max-w-48 truncate" title={lmc.lmc_profile?.address}>
                      {lmc.lmc_profile?.address || 'N/A'}
                    </div>
                  </td>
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
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {lmc.wallet ? `₵${lmc.wallet.balance.toFixed(2)}` : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    <span title={new Date(lmc.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}>
                      {formatDate(lmc.created_at)}
                    </span>
                  </td>
                </tr>
              ))}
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
        className="max-w-4xl mx-auto my-4 max-h-[95vh] overflow-y-auto"
      >
        <div className="p-6">
          <div className="sm:flex sm:items-start w-full">
            <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 sm:mx-0 sm:h-10 sm:w-10">
              <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0h3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left w-full">
              <h3 className="text-base font-semibold leading-6 text-gray-900 dark:text-white mb-6">
                Create New LMC
              </h3>
              
              <div className="max-h-[65vh] overflow-y-auto pr-2">
                <form className="space-y-6">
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
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 sm:flex sm:flex-row-reverse">
            <button
              type="button"
              onClick={handleCreateLMC}
              disabled={creating}
              className="inline-flex w-full justify-center rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 disabled:cursor-not-allowed sm:ml-3 sm:w-auto"
            >
              {creating ? 'Creating...' : 'Create LMC'}
            </button>
            <button
              type="button"
              onClick={closeCreateModal}
              className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:mt-0 sm:w-auto dark:bg-gray-700 dark:text-gray-300 dark:ring-gray-600 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
