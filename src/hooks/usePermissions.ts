import { useState, useEffect, useCallback } from 'react';
import { Privilege } from '@/context/AuthContext';

export interface Permission {
  id: number;
  name: string;
  description: string | null;
  route?: string | null;
}

interface User {
  role: string;
  privileges?: Privilege[];
}

export const usePermissions = () => {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [privileges, setPrivileges] = useState<Privilege[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPermissionsFromPrivileges = () => {
      try {
        const storedUser = localStorage.getItem('auth_user');
        if (storedUser) {
          const user: User = JSON.parse(storedUser);

          if (user.privileges && Array.isArray(user.privileges)) {
            setPrivileges(user.privileges);

            // Flatten all permissions from all privileges
            const allPermissions: Permission[] = user.privileges.flatMap(
              privilege => privilege.permissions || []
            );

            setPermissions(allPermissions);
          } else {
            setPrivileges([]);
            setPermissions([]);
          }
        } else {
          setPrivileges([]);
          setPermissions([]);
        }
      } catch (error) {
        console.error('Error loading permissions from user privileges:', error);
        setPrivileges([]);
        setPermissions([]);
      } finally {
        setLoading(false);
      }
    };

    loadPermissionsFromPrivileges();

    // Listen for storage changes (e.g., when user data is updated after login)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'auth_user') {
        loadPermissionsFromPrivileges();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Also create a custom event listener for same-window updates
    const handleCustomPermissionUpdate = () => {
      loadPermissionsFromPrivileges();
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

  const hasPrivilege = useCallback((privilegeKey: string): boolean => {
    return privileges.some(p => p.key === privilegeKey);
  }, [privileges]);

  const hasRouteAccess = useCallback((route: string): boolean => {
    // Super admin has access to everything
    const storedUser = localStorage.getItem('auth_user');
    if (storedUser) {
      try {
        const user: User = JSON.parse(storedUser);
        if (user.role === 'super_admin') {
          return true;
        }
      } catch (error) {
        console.error('Error parsing user:', error);
      }
    }

    // Map routes to required privileges
    // This determines which privilege is needed for each route pattern
    const routePrivilegeMap: Record<string, string> = {
      '/': 'dashboard',
      '/games/templates': 'game_management',
      '/game-configurations': 'game_management',
      '/games/manage': 'game_management',
      '/draws/winning-numbers': 'game_management',
      '/users': 'user_management',
      '/users/pending-approval': 'user_management',
      '/users/create-admin': 'user_management',
      '/users/lmc': 'user_management',
      '/financial/topup': 'financial_management',
      '/financial/payouts': 'financial_management',
      '/broadcasts/send': 'broadcast_messages',
      '/broadcasts/view': 'broadcast_messages',
      '/apk-management': 'apk_management',
      '/apk-management/upload': 'apk_management',
      '/system-settings': 'system_settings',
      '/access-control/roles': 'access_control',
      '/access-control/privileges': 'access_control',
      '/access-control/permissions': 'access_control',
      '/reports/live-game-sales-report': 'reports',
      '/reports/detailed-draw-accounting': 'reports',
      '/reports/active-retailers': 'reports',
      '/reports/games': 'reports',
      '/reports/winning-numbers': 'reports',
    };

    // Check if user has the required privilege for this route
    const requiredPrivilege = routePrivilegeMap[route];
    if (requiredPrivilege) {
      return hasPrivilege(requiredPrivilege);
    }

    // If route not in map, try to infer from parent routes
    // For example: /apk-management/some-new-page should check for apk_management privilege
    const routeSegments = route.split('/').filter(Boolean);
    for (let i = routeSegments.length; i > 0; i--) {
      const parentRoute = '/' + routeSegments.slice(0, i).join('/');
      const parentPrivilege = routePrivilegeMap[parentRoute];
      if (parentPrivilege && hasPrivilege(parentPrivilege)) {
        return true;
      }
    }

    // Fallback: deny access
    return false;
  }, [privileges, hasPrivilege]);

  const hasAnyPermission = useCallback((permissionNames: string[]): boolean => {
    return permissionNames.some(name => hasPermission(name));
  }, [hasPermission]);

  return {
    permissions,
    privileges,
    loading,
    hasPermission,
    hasPrivilege,
    hasRouteAccess,
    hasAnyPermission,
  };
};
