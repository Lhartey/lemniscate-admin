"use client";

import React, { useState, useEffect } from "react";
import { accessControlAPI, handleAPIError, Role, Privilege, CreateRolePayload } from "@/lib/api";
import { Modal } from "@/components/ui/modal";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import toast from "react-hot-toast";

const RolesManagementPage: React.FC = () => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [privileges, setPrivileges] = useState<Privilege[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  // Form states
  const [newRole, setNewRole] = useState<CreateRolePayload>({
    name: "",
    description: "",
    privilege_keys: [],
  });
  const [editPrivilegeKeys, setEditPrivilegeKeys] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [rolesData, privilegesData] = await Promise.all([
        accessControlAPI.listRoles(),
        accessControlAPI.listPrivileges()
      ]);
      setRoles(rolesData);
      setPrivileges(privilegesData);
    } catch (err) {
      toast.error(`Failed to fetch data: ${handleAPIError(err)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateRole = async () => {
    try {
      setIsSubmitting(true);
      const createdRole = await accessControlAPI.createRole(newRole);
      setRoles([...roles, createdRole]);
      toast.success("Role created successfully!");
      setShowCreateModal(false);
      setNewRole({ name: "", description: "", privilege_keys: [] });
    } catch (err) {
      toast.error(`Failed to create role: ${handleAPIError(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdatePrivileges = async () => {
    if (!selectedRole) return;

    try {
      setIsSubmitting(true);
      const updatedRole = await accessControlAPI.updateRolePrivileges(selectedRole.id, {
        privilege_keys: editPrivilegeKeys
      });
      setRoles(roles.map(r => r.id === selectedRole.id ? updatedRole : r));
      toast.success("Role privileges updated successfully!");
      setShowEditModal(false);
      setSelectedRole(null);
      setEditPrivilegeKeys([]);
    } catch (err) {
      toast.error(`Failed to update privileges: ${handleAPIError(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!selectedRole) return;

    try {
      setIsSubmitting(true);
      await accessControlAPI.deleteRole(selectedRole.id);
      setRoles(roles.filter(r => r.id !== selectedRole.id));
      toast.success("Role deleted successfully!");
      setShowDeleteModal(false);
      setSelectedRole(null);
    } catch (err) {
      toast.error(`Failed to delete role: ${handleAPIError(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (role: Role) => {
    setSelectedRole(role);
    // Extract privilege keys from role's privileges
    const privilegeKeys = role.privileges?.map(p => p.key) || [];
    setEditPrivilegeKeys(privilegeKeys);
    setShowEditModal(true);
  };

  const openDeleteModal = (role: Role) => {
    setSelectedRole(role);
    setShowDeleteModal(true);
  };

  const togglePrivilegeInNewRole = (privilegeKey: string) => {
    setNewRole(prev => ({
      ...prev,
      privilege_keys: prev.privilege_keys.includes(privilegeKey)
        ? prev.privilege_keys.filter(p => p !== privilegeKey)
        : [...prev.privilege_keys, privilegeKey]
    }));
  };

  const togglePrivilegeInEdit = (privilegeKey: string) => {
    setEditPrivilegeKeys(prev =>
      prev.includes(privilegeKey)
        ? prev.filter(p => p !== privilegeKey)
        : [...prev, privilegeKey]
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
    <PermissionGuard requiredRoute="/access-control/roles">
      <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Role Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage system roles and their permissions
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
        >
          Create New Role
        </button>
      </div>

      {/* Roles List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {roles.map((role) => (
          <div
            key={role.id}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {role.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {role.description}
                </p>
              </div>
              <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs font-medium rounded-full">
                {role.privileges?.length || 0} privileges
              </span>
            </div>

            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Privileges:
              </h4>
              {role.privileges && role.privileges.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {role.privileges.map((privilege) => (
                    <span
                      key={privilege.id}
                      className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs rounded"
                      title={privilege.description || undefined}
                    >
                      {privilege.display_name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">No privileges assigned</p>
              )}
            </div>

            <div className="flex gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => openEditModal(role)}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 text-sm"
              >
                Edit Privileges
              </button>
              <button
                onClick={() => openDeleteModal(role)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors duration-200 text-sm"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {roles.length === 0 && (
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
          <p className="text-gray-500 dark:text-gray-400">No roles found. Create your first role to get started.</p>
        </div>
      )}

      {/* Create Role Modal */}
      <Modal isOpen={showCreateModal} onClose={() => {
        setShowCreateModal(false);
        setNewRole({ name: "", description: "", privilege_keys: [] });
      }}>
        <div className="p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Create New Role</h2>
            <p className="text-gray-600 dark:text-gray-400">
              Create a new role and assign high-level privileges
            </p>
          </div>

          <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Role Name
                </label>
                <input
                  type="text"
                  value={newRole.name}
                  onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Game Manager"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={newRole.description}
                  onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Describe the role..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Privileges
                </label>
                <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-4">
                  {privileges.map((privilege) => (
                    <label key={privilege.id} className="flex items-start space-x-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 p-2 rounded">
                      <input
                        type="checkbox"
                        checked={newRole.privilege_keys.includes(privilege.key)}
                        onChange={() => togglePrivilegeInNewRole(privilege.key)}
                        className="mt-1 h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {privilege.display_name}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {privilege.description || `Route: ${privilege.frontend_route}`}
                        </div>
                        <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          {privilege.permissions.length} permission(s) included
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
            <button
              onClick={() => {
                setShowCreateModal(false);
                setNewRole({ name: "", description: "", privilege_keys: [] });
              }}
              disabled={isSubmitting}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateRole}
              disabled={isSubmitting || !newRole.name || !newRole.description}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Creating..." : "Create Role"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Edit Privileges Modal */}
      <Modal isOpen={showEditModal && selectedRole !== null} onClose={() => {
        setShowEditModal(false);
        setSelectedRole(null);
        setEditPrivilegeKeys([]);
      }}>
        <div className="p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Edit Privileges: {selectedRole?.name}
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              {selectedRole?.description}
            </p>
          </div>

          <div>
              <div className="space-y-2 max-h-96 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-4">
                {privileges.map((privilege) => (
                  <label key={privilege.id} className="flex items-start space-x-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 p-2 rounded">
                    <input
                      type="checkbox"
                      checked={editPrivilegeKeys.includes(privilege.key)}
                      onChange={() => togglePrivilegeInEdit(privilege.key)}
                      className="mt-1 h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {privilege.display_name}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {privilege.description || `Route: ${privilege.frontend_route}`}
                      </div>
                      <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {privilege.permissions.length} permission(s) included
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
                setSelectedRole(null);
                setEditPrivilegeKeys([]);
              }}
              disabled={isSubmitting}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdatePrivileges}
              disabled={isSubmitting}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Updating..." : "Update Privileges"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal && selectedRole !== null}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedRole(null);
        }}
        className="max-w-md"
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 dark:bg-red-900 rounded-full mb-4">
            <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white text-center mb-2">
            Delete Role
          </h3>
          <p className="text-gray-600 dark:text-gray-400 text-center mb-6">
            Are you sure you want to delete the role <strong>{selectedRole?.name}</strong>? This action cannot be undone.
            {selectedRole && selectedRole.privileges && selectedRole.privileges.length > 0 && (
              <span className="block mt-2 text-sm text-red-600 dark:text-red-400">
                This role has {selectedRole.privileges.length} privilege(s) assigned.
              </span>
            )}
          </p>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => {
                setShowDeleteModal(false);
                setSelectedRole(null);
              }}
              disabled={isSubmitting}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteRole}
              disabled={isSubmitting}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Deleting..." : "Delete Role"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
    </PermissionGuard>
  );
};

export default RolesManagementPage;
