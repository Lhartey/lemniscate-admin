'use client';

import React, { useState } from 'react';
import { User, userAPI, handleAPIError } from '@/lib/api';
import toast from 'react-hot-toast';

interface UserApprovalActionsProps {
  user: User;
  onApproved?: (user: User) => void;
  size?: 'sm' | 'md' | 'lg';
}

const UserApprovalActions: React.FC<UserApprovalActionsProps> = ({
  user,
  onApproved,
  size = 'md'
}) => {
  const [isApproving, setIsApproving] = useState(false);

  const handleApproval = async () => {
    if (!user.id) return;

    setIsApproving(true);
    try {
      const approvedUser = await userAPI.approveUser(user.id);
      toast.success(`${user.lmc_profile?.business_name || user.retailer_profile?.full_name || user.email} has been approved successfully!`);

      if (onApproved) {
        onApproved(approvedUser);
      }
    } catch (err) {
      console.error('Error approving user:', err);
      const errorMessage = handleAPIError(err);
      toast.error(`Failed to approve user: ${errorMessage}`);
    } finally {
      setIsApproving(false);
    }
  };

  // Check if user needs approval (inactive and not banned)
  const needsApproval = !user.is_active && !user.is_banned;

  if (!needsApproval) {
    return null;
  }

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base'
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  return (
    <div className="flex items-center space-x-2">
      <button
        onClick={handleApproval}
        disabled={isApproving}
        className={`bg-green-600 hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed text-white rounded-md font-medium flex items-center space-x-1 transition-colors ${sizeClasses[size]}`}
      >
        {isApproving ? (
          <>
            <div className={`animate-spin rounded-full border-b-2 border-white ${iconSizes[size]}`}></div>
            <span>Approving...</span>
          </>
        ) : (
          <>
            <svg className={iconSizes[size]} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Approve</span>
          </>
        )}
      </button>

      <div className={`inline-flex items-center px-2 py-1 rounded-full ${sizeClasses[size]} bg-yellow-100 text-yellow-800`}>
        <svg className={`mr-1 ${iconSizes[size]}`} fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
        </svg>
        Pending Approval
      </div>
    </div>
  );
};

export default UserApprovalActions;