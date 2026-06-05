import { useState, useEffect, useCallback } from 'react';
import { Privilege } from '@/context/AuthContext';

export interface Permission {
  id: number;
  name: string;
  description: string | null;
  route?: string | null;
}

interface User {
  role: string | { name: string; privileges?: Privilege[] };
  privileges?: Privilege[];
}

function getRoleName(role: string | { name: string }): string {
  return typeof role === 'object' && role !== null ? role.name : role;
}

function getUserPrivileges(user: User): Privilege[] {
  if (user.privileges && Array.isArray(user.privileges)) {
    return user.privileges;
  }
  if (typeof user.role === 'object' && user.role?.privileges) {
    return user.role.privileges;
  }
  return [];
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

          const userPrivileges = getUserPrivileges(user);
          if (userPrivileges.length > 0) {
            setPrivileges(userPrivileges);

            const allPermissions: Permission[] = userPrivileges.flatMap(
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
        if (getRoleName(user.role) === 'super_admin') {
          return true;
        }
      } catch (error) {
        console.error('Error parsing user:', error);
      }
    }

    // Map routes to required privileges (now page-specific)
    // This determines which privilege is needed for each route
    const routePrivilegeMap: Record<string, string> = {
      // Dashboard
      '/': 'dashboard_page',

      // Game Management - each page has its own privilege
      '/games/templates': 'games_templates',
      '/games/templates/create': 'games_templates_create',
      '/games/templates/edit': 'games_templates_edit_id',
      '/game-configurations': 'game-configurations',
      '/game-configurations/create': 'game-configurations_create',
      '/games/manage': 'games_manage',
      '/draws/winning-numbers': 'draws_winning-numbers',

      // User Management - each page has its own privilege
      '/users': 'users',
      '/users/pending-approval': 'users_pending-approval',
      '/users/create-admin': 'users_create-admin',
      '/users/lmc': 'users_lmc',

      // Financial Management - each page has its own privilege
      '/financial/topup': 'financial_topup',
      '/financial/payouts': 'financial_payouts',
  '/financial/bonus': 'financial_bonus',
      '/financial/cash-payouts': 'financial_cash_payouts',

      // Broadcast Messages - each page has its own privilege
      '/broadcasts/send': 'broadcasts_send',
      '/broadcasts/view': 'broadcasts_view',

      // APK Management - each page has its own privilege
      '/apk-management': 'apk-management',
      '/apk-management/upload': 'apk-management_upload',

      // System Settings
      '/system-settings': 'system-settings',

      // Access Control - each page has its own privilege
      '/access-control/roles': 'access-control_roles',
      '/access-control/permissions': 'access-control_permissions',

      // Reports - each page has its own privilege
      '/reports/live-game-sales-report': 'reports_live-game-sales-report',
      '/reports/detailed-draw-accounting': 'reports_detailed-draw-accounting',
      '/reports/active-retailers': 'reports_active-retailers',
      '/reports/games': 'reports_games',
      '/reports/winning-numbers': 'reports_winning-numbers',
      '/reports/company-report': 'reports_company-report',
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
