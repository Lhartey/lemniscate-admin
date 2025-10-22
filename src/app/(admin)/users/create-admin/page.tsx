'use client';

import React, { useState, useEffect } from 'react';
import { userAPI, handleAPIError, CreateAdminPayload, accessControlAPI, Role } from '@/lib/api';
import { usePermissions } from '@/hooks/usePermissions';
import Form from '@/components/form/Form';
import Input from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import Select from '@/components/form/Select';
import { ChevronDownIcon, EyeIcon, EyeCloseIcon } from '@/icons';

interface CreateUserForm {
  full_name: string;
  email: string;
  phone_number: string;
  password: string;
  role_name: string;
}

export default function CreateAdminUsersPage() {
  const { hasPrivilege, loading: permissionsLoading } = usePermissions();
  const [creating, setCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [roles, setRoles] = useState<Role[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(true);

  const [form, setForm] = useState<CreateUserForm>({
    full_name: '',
    email: '',
    phone_number: '',
    password: '',
    role_name: '',
  });

  // Fetch roles on mount
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const fetchedRoles = await accessControlAPI.listRoles();
        setRoles(fetchedRoles);
        // Set default role to first role if available
        if (fetchedRoles.length > 0) {
          setForm(prev => ({ ...prev, role_name: fetchedRoles[0].name }));
        }
      } catch (error) {
        console.error('Error fetching roles:', error);
        setErrorMessage('Failed to load user roles');
      } finally {
        setLoadingRoles(false);
      }
    };

    fetchRoles();
  }, []);

  // Check if user has user management privilege
  if (permissionsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!hasPrivilege('users_create-admin')) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600">You don&apos;t have permission to create system users.</p>
        </div>
      </div>
    );
  }

  const handleInputChange = (field: keyof CreateUserForm, value: string) => {
    setForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleRoleChange = (value: string) => {
    setForm(prev => ({
      ...prev,
      role_name: value
    }));
  };

  // Convert roles to select options
  const roleOptions = roles.map(role => ({
    value: role.name,
    label: role.name
  }));

  const validateForm = (): string | null => {
    if (!form.full_name.trim()) return 'Full name is required';
    if (!form.email.trim()) return 'Email is required';
    if (!form.phone_number.trim()) return 'Phone number is required';
    if (!form.password.trim()) return 'Password is required';
    if (form.password.length < 8) return 'Password must be at least 8 characters';

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) return 'Please enter a valid email address';

    // Phone number validation (basic)
    const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
    if (!phoneRegex.test(form.phone_number)) return 'Please enter a valid phone number';

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setCreating(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const payload = {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone_number: form.phone_number.trim(),
        password: form.password,
      };

      const newUser = await userAPI.createSystemUser(
        payload as CreateAdminPayload,
        form.role_name
      );

      setSuccessMessage(
        `User with role '${form.role_name}' created successfully! User ID: ${newUser.id || ""}`
      );

      // Reset form
      setForm({
        full_name: '',
        email: '',
        phone_number: '',
        password: '',
        role_name: roles[0]?.name || '',
      });
      setShowPassword(false);
      
    } catch (error) {
      console.error('Error creating user:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setCreating(false);
    }
  };

  const getRoleDescription = (roleName: string): string => {
    const role = roles.find(r => r.name === roleName);
    return role?.description || '';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Create System User
        </h1>
      </div>

      {/* Success/Error Messages */}
      {successMessage && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <svg className="h-5 w-5 text-green-500 dark:text-green-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium text-green-800 dark:text-green-200">{successMessage}</p>
            </div>
            <button
              onClick={() => setSuccessMessage('')}
              className="text-green-400 hover:text-green-600 dark:hover:text-green-300 transition-colors"
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <svg className="h-5 w-5 text-red-500 dark:text-red-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium text-red-800 dark:text-red-200">{errorMessage}</p>
            </div>
            <button
              onClick={() => setErrorMessage('')}
              className="text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors"
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Create User Form */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 rounded-xl">
        <div className="px-6 py-5">
          <Form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Role Selection */}
            <div>
              <Label>User Role *</Label>
              {loadingRoles ? (
                <div className="flex items-center justify-center py-3">
                  <svg className="animate-spin h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="ml-2 text-sm text-gray-500">Loading roles...</span>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Select
                      options={roleOptions}
                      placeholder="Select user role"
                      onChange={handleRoleChange}
                      value={form.role_name}
                      className="dark:bg-gray-700"
                    />
                    <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
                      <ChevronDownIcon />
                    </span>
                  </div>

                  {/* Role Description */}
                  {form.role_name && (
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                      {getRoleDescription(form.role_name)}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Full Name */}
            <div>
              <Label>Full Name *</Label>
              <Input
                type="text"
                placeholder="Enter full name"
                value={form.full_name}
                onChange={(e) => handleInputChange('full_name', e.target.value)}
                className="dark:bg-gray-700"
              />
            </div>

            {/* Email */}
            <div>
              <Label>Email Address *</Label>
              <Input
                type="email"
                placeholder="user@example.com"
                value={form.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="dark:bg-gray-700"
              />
            </div>

            {/* Phone Number */}
            <div>
              <Label>Phone Number *</Label>
              <Input
                type="tel"
                placeholder="+233 XX XXX XXXX"
                value={form.phone_number}
                onChange={(e) => handleInputChange('phone_number', e.target.value)}
                className="dark:bg-gray-700"
              />
            </div>

            {/* Password */}
            <div>
              <Label>Password *</Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter secure password"
                  value={form.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  className="dark:bg-gray-700 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeCloseIcon /> : <EyeIcon />}
                </button>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Password must be at least 8 characters long
              </p>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setForm({
                    full_name: '',
                    email: '',
                    phone_number: '',
                    password: '',
                    role_name: roles[0]?.name || '',
                  });
                  setErrorMessage('');
                  setSuccessMessage('');
                  setShowPassword(false);
                }}
                className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={creating || loadingRoles}
                className="px-6 py-2.5 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                {creating ? (
                  <div className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Creating User...</span>
                  </div>
                ) : (
                  `Create User${form.role_name ? ` (${form.role_name})` : ''}`
                )}
              </button>
            </div>
          </Form>
        </div>
      </div>

      {/* Information Card */}
      {/* <div className="bg-blue-50 border border-blue-200 rounded-md p-4 dark:bg-blue-900 dark:border-blue-700">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200">
              Important Notes
            </h3>
            <div className="mt-2 text-sm text-blue-700 dark:text-blue-300">
              <ul className="list-disc list-inside space-y-1">
                <li>Only Super Admins can create other system users</li>
                <li>All created users will receive an email notification with their credentials</li>
                <li>Users must change their password on first login</li>
                <li>Super Admin creation requires additional approval in production environments</li>
              </ul>
            </div>
          </div>
        </div>
      </div> */}
    </div>
  );
}
