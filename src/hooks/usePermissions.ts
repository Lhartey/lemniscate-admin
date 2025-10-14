import { useState, useEffect, useCallback } from 'react';

export interface Permission {
  id: number;
  name: string;
  description: string;
  route?: string;
}

export const usePermissions = () => {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPermissions = () => {
      try {
        const storedPermissions = localStorage.getItem('user-permissions');
        if (storedPermissions) {
          const parsedPermissions = JSON.parse(storedPermissions);
          setPermissions(parsedPermissions);
        } else {
          setPermissions([]);
        }
      } catch (error) {
        console.error('Error loading permissions:', error);
        setPermissions([]);
      } finally {
        setLoading(false);
      }
    };

    loadPermissions();

    // Listen for storage changes (e.g., when permissions are updated after login)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'user-permissions') {
        loadPermissions();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Also create a custom event listener for same-window updates
    const handleCustomPermissionUpdate = () => {
      loadPermissions();
    };

    window.addEventListener('permissions-updated', handleCustomPermissionUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('permissions-updated', handleCustomPermissionUpdate);
    };
  }, []);

  const hasPermission = useCallback((permissionName: string): boolean => {
    return permissions.some(p => p.name === permissionName);
  }, [permissions]);

  const hasRouteAccess = useCallback((route: string): boolean => {
    // Super admin has access to everything
    const storedUser = localStorage.getItem('auth_user');
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        if (user.role === 'super_admin') {
          return true;
        }
      } catch (error) {
        console.error('Error parsing user:', error);
      }
    }

    // Check if user has permission for this route
    return permissions.some(p => p.route === route);
  }, [permissions]);

  const hasAnyPermission = useCallback((permissionNames: string[]): boolean => {
    return permissionNames.some(name => hasPermission(name));
  }, [hasPermission]);

  return {
    permissions,
    loading,
    hasPermission,
    hasRouteAccess,
    hasAnyPermission,
  };
};
