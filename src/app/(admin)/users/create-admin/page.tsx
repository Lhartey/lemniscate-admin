'use client';

import React, { useState } from 'react';
import { userAPI, handleAPIError, CreateAdminPayload, CreateSuperAdminPayload, CreateSupportPayload } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import Form from '@/components/form/Form';
import Input from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import Select from '@/components/form/Select';
import { ChevronDownIcon, EyeIcon, EyeCloseIcon } from '@/icons';

type UserType = 'admin' | 'super_admin' | 'support';

interface CreateUserForm {
  email: string;
  phone_number: string;
  password: string;
  user_type: UserType;
}

const USER_TYPE_OPTIONS = [
  { value: 'admin', label: 'Admin User' },
  { value: 'super_admin', label: 'Super Admin User' },
  { value: 'support', label: 'Support User' },
];

export default function CreateAdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [creating, setCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  
  const [form, setForm] = useState<CreateUserForm>({
    email: '',
    phone_number: '',
    password: '',
    user_type: 'admin',
  });

  // Only super admins can access this page
  if (currentUser?.role !== 'super_admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only Super Admins can create system users.</p>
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

  const handleUserTypeChange = (value: string) => {
    setForm(prev => ({
      ...prev,
      user_type: value as UserType
    }));
  };

  const validateForm = (): string | null => {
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
        email: form.email.trim(),
        phone_number: form.phone_number.trim(),
        password: form.password,
      };

      const newUser = await userAPI.createSystemUser(
        payload as CreateAdminPayload,
        form.user_type
      );
      
      // switch (form.user_type) {
      //   case 'admin':
      //     newUser = await userAPI.createAdmin(payload as CreateAdminPayload);
      //     break;
      //   case 'super_admin':
      //     newUser = await userAPI.createSuperAdmin(payload as CreateSuperAdminPayload);
      //     break;
      //   case 'support':
      //     newUser = await userAPI.createSupport(payload as CreateSupportPayload);
      //     break;
      //   default:
      //     throw new Error('Invalid user type');
      // }

      setSuccessMessage(
        `${USER_TYPE_OPTIONS.find(opt => opt.value === form.user_type)?.label} created successfully! User ID: ${newUser.id || ""}`
      );
      
      // Reset form
      setForm({
        email: '',
        phone_number: '',
        password: '',
        user_type: 'admin',
      });
      
    } catch (error) {
      console.error('Error creating user:', error);
      setErrorMessage(handleAPIError(error));
    } finally {
      setCreating(false);
    }
  };

  const getUserTypeDescription = (userType: UserType): string => {
    switch (userType) {
      case 'admin':
        return 'Admin users can manage game schedules, view reports, and send broadcast messages. They have limited access compared to Super Admins.';
      case 'super_admin':
        return 'Super Admin users have full system access including user management, game creation, financial operations, and all administrative functions.';
      case 'support':
        return 'Support users can assist with customer inquiries and basic system operations. They have read-only access to most features.';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Create System Users
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Create new Admin, Super Admin, or Support users for the system
          </p>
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

      {/* Create User Form */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <Form onSubmit={handleSubmit} className="space-y-6">
            
            {/* User Type Selection */}
            <div>
              <Label>User Type *</Label>
              <div className="relative">
                <Select
                  options={USER_TYPE_OPTIONS}
                  placeholder="Select user type"
                  onChange={handleUserTypeChange}
                  defaultValue={form.user_type}
                  className="dark:bg-gray-700"
                />
                <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
                  <ChevronDownIcon />
                </span>
              </div>
              
              {/* User Type Description */}
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                {getUserTypeDescription(form.user_type)}
              </p>
            </div>

            {/* Email */}
            <div>
              <Label>Email Address *</Label>
              <Input
                type="email"
                placeholder="user@example.com"
                defaultValue={form.email}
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
                defaultValue={form.phone_number}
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
                  defaultValue={form.password}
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
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => {
                  setForm({
                    email: '',
                    phone_number: '',
                    password: '',
                    user_type: 'admin',
                  });
                  setErrorMessage('');
                  setSuccessMessage('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {creating ? (
                  <div className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating User...
                  </div>
                ) : (
                  `Create ${USER_TYPE_OPTIONS.find(opt => opt.value === form.user_type)?.label}`
                )}
              </button>
            </div>
          </Form>
        </div>
      </div>

      {/* Information Card */}
      <div className="bg-blue-50 border border-blue-200 rounded-md p-4 dark:bg-blue-900 dark:border-blue-700">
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
      </div>
    </div>
  );
}
