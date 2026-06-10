'use client';

import React from 'react';
import Link from 'next/link';
import { User } from '@/lib/api';
import UserApprovalActions from './UserApprovalActions';

interface UserCardProps {
  user: User;
  onStatusToggle?: (user: User) => void;
  onBan?: (user: User) => void;
  onTopup?: (user: User) => void;
  onApproved?: (user: User) => void;
  showApprovalActions?: boolean;
}

const UserCard: React.FC<UserCardProps> = ({ user, onStatusToggle, onBan, onTopup, onApproved, showApprovalActions = true }) => {
  const getRoleBadge = (role: string) => {
    const normalizeRole = (r: unknown): string => {
      if (!r) return '';

      if (Array.isArray(r)) {
        const first = r[0];
        if (typeof first === 'string') return first;
        if (first && typeof first === 'object' && 'name' in first) {
          return (first as { name?: string }).name || '';
        }
        return '';
      }

      if (typeof r === 'object' && r !== null) {
        if ('name' in r) return (r as { name?: string }).name || '';
        return '';
      }

      return String(r);
    };
    const normalized = normalizeRole(role);
    const roleConfig = {
      'super_admin': { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Super Admin' },
      'admin': { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Admin' },
      'lmc': { bg: 'bg-green-100', text: 'text-green-800', label: 'LMC' },
      'retailer': { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Retailer' },
      'support': { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Support' },
    };
    
  const config = roleConfig[normalized as keyof typeof roleConfig] || { bg: 'bg-gray-100', text: 'text-gray-800', label: normalized };
    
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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
    }).format(amount);
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex-shrink-0">
            <div className="h-12 w-12 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center">
              <span className="text-lg font-medium text-gray-700 dark:text-gray-300">
                {(user.email ?? user.phone_number ?? '?').charAt(0).toUpperCase()}
              </span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white truncate">
              {user.lmc_profile?.business_name || user.retailer_profile?.full_name || user.email}
            </h3>
            {(user.lmc_public_id || user.retailer_public_id) && (
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                ID: {user.lmc_public_id || user.retailer_public_id}
              </p>
            )}
            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
              {user.email ?? '—'}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {user.phone_number ?? '—'}
            </p>
            <div className="flex items-center space-x-2 mt-2">
              {getRoleBadge(user.role ?? '')}
              {getStatusBadge(user)}
            </div>
          </div>
        </div>
        
        <div className="flex-shrink-0">
          <div className="flex items-center space-x-2">
            <Link
              href={`/users/${user.id}`}
              className="text-orange-600 hover:text-orange-900 dark:text-orange-400 dark:hover:text-orange-300 text-sm font-medium"
            >
              View Details
            </Link>
          </div>
        </div>
      </div>

      {/* Additional Info */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        {user.wallet && (
          <div>
            <span className="text-gray-500 dark:text-gray-400">Wallet Balance:</span>
            <span className="ml-2 font-medium text-green-600 dark:text-green-400">
              {formatCurrency(user.wallet.balance)}
            </span>
          </div>
        )}
        <div>
          <span className="text-gray-500 dark:text-gray-400">Last Login:</span>
          <span className="ml-2 text-gray-900 dark:text-white">
            {formatDate(user.last_login_at)}
          </span>
        </div>
        {user.retailer_profile?.commission_rate && (
          <div>
            <span className="text-gray-500 dark:text-gray-400">Commission Rate:</span>
            <span className="ml-2 text-gray-900 dark:text-white">
              {user.retailer_profile.commission_rate}%
            </span>
          </div>
        )}
        {user.lmc_profile?.scheme && (
          <div>
            <span className="text-gray-500 dark:text-gray-400">Scheme:</span>
            <span className="ml-2 text-gray-900 dark:text-white">
              {user.lmc_profile.scheme.name} ({user.lmc_profile.scheme.commission_rate}%)
            </span>
          </div>
        )}
      </div>

      {/* Ban Info */}
      {user.is_banned && (
        <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
          <div className="text-sm">
            <span className="text-red-800 dark:text-red-200 font-medium">Banned:</span>
            <span className="ml-2 text-red-700 dark:text-red-300">{user.ban_reason}</span>
          </div>
          {user.banned_until && (
            <div className="text-xs text-red-600 dark:text-red-400 mt-1">
              Until: {formatDate(user.banned_until)}
            </div>
          )}
        </div>
      )}

      {/* Approval Actions */}
      {showApprovalActions && (
        <div className="mt-4">
          <UserApprovalActions
            user={user}
            onApproved={onApproved}
            size="sm"
          />
        </div>
      )}

      {/* Quick Actions */}
      <div className="mt-4 flex items-center justify-end space-x-2">
        {onStatusToggle && !user.is_banned && (
          <button
            onClick={() => onStatusToggle(user)}
            className={`px-3 py-1 rounded-md text-xs font-medium ${
              user.is_active
                ? 'bg-red-100 text-red-800 hover:bg-red-200'
                : 'bg-green-100 text-green-800 hover:bg-green-200'
            }`}
          >
            {user.is_active ? 'Deactivate' : 'Activate'}
          </button>
        )}

        {onTopup && user.wallet && (
          <button
            onClick={() => onTopup(user)}
            className="px-3 py-1 bg-green-100 text-green-800 hover:bg-green-200 rounded-md text-xs font-medium"
          >
            Top Up
          </button>
        )}

        {onBan && !user.is_banned && (
          <button
            onClick={() => onBan(user)}
            className="px-3 py-1 bg-red-100 text-red-800 hover:bg-red-200 rounded-md text-xs font-medium"
          >
            Ban
          </button>
        )}
      </div>
    </div>
  );
};

export default UserCard;
