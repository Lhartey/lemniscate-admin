import { useState, useEffect } from 'react';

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
        console.log('Loading permissions from localStorage:', storedPermissions);
        if (storedPermissions) {
          const parsedPermissions = JSON.parse(storedPermissions);
          console.log('Parsed permissions:', parsedPermissions);
          setPermissions(parsedPermissions);
        } else {
          console.log('No permissions found in localStorage');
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
        console.log('Permissions changed in localStorage, reloading...');
        loadPermissions();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Also create a custom event listener for same-window updates
    const handleCustomPermissionUpdate = () => {
      console.log('Custom permission update event received');
      loadPermissions();
    };

    window.addEventListener('permissions-updated', handleCustomPermissionUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('permissions-updated', handleCustomPermissionUpdate);
    };
  }, []);

  const hasPermission = (permissionName: string): boolean => {
    return permissions.some(p => p.name === permissionName);
  };

  const hasRouteAccess = (route: string): boolean => {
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
    const hasAccess = permissions.some(p => {
      const match = p.route === route;
      if (match) {
        console.log(`✓ Route match found: ${route}`);
      }
      return match;
    });

    if (!hasAccess) {
      console.log(`✗ No permission for route: ${route}. Available routes:`, permissions.map(p => p.route));
    }

    return hasAccess;
  };

  const hasAnyPermission = (permissionNames: string[]): boolean => {
    return permissionNames.some(name => hasPermission(name));
  };

  return {
    permissions,
    loading,
    hasPermission,
    hasRouteAccess,
    hasAnyPermission,
  };
};
