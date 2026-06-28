"use client";

import React, { useState, useEffect } from "react";
import { accessControlAPI, handleAPIError, Permission, CreatePermissionPayload, APIAction } from "@/lib/api";
import { Modal } from "@/components/ui/modal";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import toast from "react-hot-toast";

// Define available routes from super admin menu
const AVAILABLE_ROUTES = [
  { path: "/", label: "Dashboard" },
  // Game Management
  { path: "/games/templates", label: "Game Management > Templates" },
  { path: "/game-configurations", label: "Game Management > Games" },
  { path: "/games/manage", label: "Game Management > View Games Closing Time" },
  { path: "/draws/winning-numbers", label: "Game Management > Enter Winning Numbers" },
  // User Management
  { path: "/users", label: "User Management > All Users" },
  { path: "/users/pending-approval", label: "User Management > Pending Approvals" },
  { path: "/users/create-admin", label: "User Management > Create System Users" },
  { path: "/users/lmc", label: "User Management > LMC Management" },
  // Financial Management
  { path: "/financial/topup", label: "Financial Management > Top-Up Wallet" },
  { path: "/financial/payouts", label: "Financial Management > LMC Commission Payouts" },
  { path: "/financial/bonus", label: "Financial Management > Retailer Commission Payouts" },
  // Broadcast Messages
  { path: "/broadcasts/send", label: "Broadcast Messages > Send Broadcast" },
  { path: "/broadcasts/view", label: "Broadcast Messages > View Messages" },
  // APK Management
  { path: "/apk-management", label: "APK Management > Manage APKs" },
  { path: "/apk-management/upload", label: "APK Management > Upload New APK" },
  // System Settings
  { path: "/system-settings", label: "System Settings" },
  // Access Control
  { path: "/access-control/roles", label: "Access Control > Manage Roles" },
  { path: "/access-control/permissions", label: "Access Control > Manage Permissions" },
  // Reports
  { path: "/reports/live-game-sales-report", label: "Reports > Live Game Sales Report" },
  { path: "/reports/detailed-draw-accounting", label: "Reports > Detailed Draw Accounting" },
  { path: "/reports/active-retailers", label: "Reports > Active Retailers" },
  { path: "/reports/games", label: "Reports > Game Statistics" },
  { path: "/reports/winning-numbers", label: "Reports > Winning Numbers" },
];

const PermissionsManagementPage: React.FC = () => {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiActions, setApiActions] = useState<APIAction[]>([]);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form states
  const [newPermission, setNewPermission] = useState<CreatePermissionPayload>({
    name: "",
    description: "",
    route: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchPermissions();
    fetchApiActions();
  }, []);

  const fetchPermissions = async () => {
    try {
      setIsLoading(true);
      const data = await accessControlAPI.listPermissions();
      setPermissions(data);
    } catch (err) {
      toast.error(`Failed to fetch permissions: ${handleAPIError(err)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchApiActions = async () => {
    try {
      const data = await accessControlAPI.getActions();
      setApiActions(data);
    } catch (err) {
      toast.error(`Failed to fetch API actions: ${handleAPIError(err)}`);
    }
  };

  const handleCreatePermission = async () => {
    try {
      setIsSubmitting(true);
      const createdPermission = await accessControlAPI.createPermission(newPermission);
      setPermissions([...permissions, createdPermission]);
      toast.success("Permission created successfully!");
      setShowCreateModal(false);
      setNewPermission({ name: "", description: "", route: "" });
    } catch (err) {
      toast.error(`Failed to create permission: ${handleAPIError(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <PermissionGuard requiredRoute="/access-control/permissions">
      <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Permission Management (Legacy)
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            View all low-level system permissions
          </p>
          <p className="text-sm text-amber-600 dark:text-amber-400 mt-2">
            Note: Permissions are now managed through Privileges. This page is for reference and custom permission creation only.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
        >
          Create Custom Permission
        </button>
      </div>

      {/* Permissions List */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Route
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Description
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {permissions.map((permission) => (
                <tr key={permission.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    {permission.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                      {permission.name}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                    <code className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                      {permission.route || 'N/A'}
                    </code>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {permission.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {permissions.length === 0 && (
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <p className="text-gray-500 dark:text-gray-400">No permissions found. Create your first permission to get started.</p>
        </div>
      )}

      {/* Create Permission Modal */}
      <Modal isOpen={showCreateModal} onClose={() => {
        setShowCreateModal(false);
        setNewPermission({ name: "", description: "", route: "" });
      }}>
        <div className="p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Create New Permission</h2>
            <p className="text-gray-600 dark:text-gray-400">
              Create a custom permission in the system. The permission name should typically be prefixed with &apos;action:&apos; and correspond to an endpoint name.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Route *
              </label>
              <select
                value={newPermission.route}
                onChange={(e) => setNewPermission({ ...newPermission, route: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select a route</option>
                {AVAILABLE_ROUTES.map((route) => (
                  <option key={route.path} value={route.path}>
                    {route.label} ({route.path})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Select the page/route this permission controls access to
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Permission Name *
              </label>
              <select
                value={newPermission.name}
                onChange={(e) => setNewPermission({ ...newPermission, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select a permission</option>
                {apiActions.map((action, index) => (
                  <option key={index} value={action.required_permission}>
                    {action.required_permission}
                  </option>
                ))}
              </select>

            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Description *
              </label>
              <textarea
                value={newPermission.description}
                onChange={(e) => setNewPermission({ ...newPermission, description: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Describe what this permission allows..."
              />
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
            <button
              onClick={() => {
                setShowCreateModal(false);
                setNewPermission({ name: "", description: "", route: "" });
              }}
              disabled={isSubmitting}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleCreatePermission}
              disabled={isSubmitting || !newPermission.name || !newPermission.description || !newPermission.route}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Creating..." : "Create Permission"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
    </PermissionGuard>
  );
};

export default PermissionsManagementPage;
