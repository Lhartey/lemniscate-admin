"use client";

import React, { useState, useEffect } from "react";
import { accessControlAPI, handleAPIError, Privilege, APIAction } from "@/lib/api";
import { Modal } from "@/components/ui/modal";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import toast from "react-hot-toast";

const PrivilegesManagementPage: React.FC = () => {
  const [privileges, setPrivileges] = useState<Privilege[]>([]);
  const [apiActions, setApiActions] = useState<APIAction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPrivilege, setSelectedPrivilege] = useState<Privilege | null>(null);

  // Form states
  const [editPermissions, setEditPermissions] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [privilegesData, actionsData] = await Promise.all([
        accessControlAPI.listPrivileges(),
        accessControlAPI.getActions()
      ]);
      setPrivileges(privilegesData);
      setApiActions(actionsData);
    } catch (err) {
      toast.error(`Failed to fetch data: ${handleAPIError(err)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePrivilegePermissions = async () => {
    if (!selectedPrivilege) return;

    try {
      setIsSubmitting(true);
      const updatedPrivilege = await accessControlAPI.updatePrivilegePermissions(selectedPrivilege.id, {
        permission_names: editPermissions
      });
      setPrivileges(privileges.map(p => p.id === selectedPrivilege.id ? updatedPrivilege : p));
      toast.success("Privilege permissions updated successfully!");
      setShowEditModal(false);
      setSelectedPrivilege(null);
      setEditPermissions([]);
    } catch (err) {
      toast.error(`Failed to update privilege permissions: ${handleAPIError(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (privilege: Privilege) => {
    setSelectedPrivilege(privilege);
    // Extract permission names from the privilege
    const permissionNames = privilege.permissions.map(p => p.name);
    setEditPermissions(permissionNames);
    setShowEditModal(true);
  };

  const togglePermissionInEdit = (permissionName: string) => {
    setEditPermissions(prev =>
      prev.includes(permissionName)
        ? prev.filter(p => p !== permissionName)
        : [...prev, permissionName]
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <PermissionGuard requiredRoute="/access-control/privileges">
      <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Privilege Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage high-level privileges and their associated low-level permissions
          </p>
          <p className="text-sm text-amber-600 dark:text-amber-400 mt-2">
            Super Admin Only: These privileges are automatically created from privilege_map.json
          </p>
        </div>
      </div>

      {/* Privileges List */}
      <div className="grid grid-cols-1 gap-6">
        {privileges.map((privilege) => (
          <div
            key={privilege.id}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {privilege.display_name}
                  </h3>
                  <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded">
                    {privilege.key}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {privilege.description || 'No description'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                  Frontend Route: <code className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">{privilege.frontend_route}</code>
                </p>
              </div>
              <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs font-medium rounded-full">
                {privilege.permissions.length} permissions
              </span>
            </div>

            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Associated Permissions:
              </h4>
              {privilege.permissions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {privilege.permissions.map((permission) => (
                    <span
                      key={permission.id}
                      className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 text-xs rounded font-mono"
                      title={permission.description}
                    >
                      {permission.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">No permissions assigned</p>
              )}
            </div>

            <div className="flex gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => openEditModal(privilege)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 text-sm"
              >
                Edit Permissions
              </button>
            </div>
          </div>
        ))}
      </div>

      {privileges.length === 0 && (
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <p className="text-gray-500 dark:text-gray-400">No privileges found. Privileges are automatically created from privilege_map.json on server startup.</p>
        </div>
      )}

      {/* Edit Privilege Permissions Modal */}
      <Modal isOpen={showEditModal && selectedPrivilege !== null} onClose={() => {
        setShowEditModal(false);
        setSelectedPrivilege(null);
        setEditPermissions([]);
      }}>
        <div className="p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Edit Permissions: {selectedPrivilege?.display_name}
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              {selectedPrivilege?.description || `Route: ${selectedPrivilege?.frontend_route}`}
            </p>
            <p className="text-sm text-amber-600 dark:text-amber-400 mt-2">
              Select the low-level API permissions that this privilege should include
            </p>
          </div>

          <div>
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search actions..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onChange={(e) => {
                  const _searchTerm = e.target.value.toLowerCase();
                  // This is just UI - you could implement actual filtering if needed
                }}
              />
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-4">
              {apiActions.map((action, idx) => (
                <label key={idx} className="flex items-start space-x-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 p-2 rounded">
                  <input
                    type="checkbox"
                    checked={editPermissions.includes(action.required_permission)}
                    onChange={() => togglePermissionInEdit(action.required_permission)}
                    className="mt-1 h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded font-medium">
                        {action.method}
                      </span>
                      <code className="text-xs text-gray-600 dark:text-gray-400">
                        {action.path}
                      </code>
                    </div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white mt-1">
                      {action.summary || action.name}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1">
                      Permission: {action.required_permission}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
            <button
              onClick={() => {
                setShowEditModal(false);
                setSelectedPrivilege(null);
                setEditPermissions([]);
              }}
              disabled={isSubmitting}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdatePrivilegePermissions}
              disabled={isSubmitting}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Updating..." : "Update Permissions"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
    </PermissionGuard>
  );
};

export default PrivilegesManagementPage;
