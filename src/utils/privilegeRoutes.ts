/**
 * Centralized mapping of privilege keys to their default routes
 * Used for login redirects and privilege-based navigation
 */
export const privilegeRouteMap: Record<string, string> = {
  'dashboard': '/',
  'game_management': '/games/templates',
  'user_management': '/users',
  'financial_management': '/financial/topup',
  'broadcast_messages': '/broadcasts/send',
  'apk_management': '/apk-management',
  'system_settings': '/system-settings',
  'access_control': '/access-control/roles',
  'reports': '/reports/live-game-sales-report',
};

/**
 * Get the default route for a privilege key
 * @param privilegeKey - The privilege key
 * @returns The route path or '/' as fallback
 */
export function getPrivilegeRoute(privilegeKey: string): string {
  return privilegeRouteMap[privilegeKey] || '/';
}

/**
 * Get the first accessible route for a user based on their privileges
 * @param privileges - Array of user privileges
 * @returns The first accessible route
 */
export function getFirstAccessibleRoute(
  privileges: Array<{ key: string }> | undefined
): string {
  if (!privileges || privileges.length === 0) {
    console.warn('⚠️ No privileges found for user, defaulting to /');
    return '/';
  }

  console.log('📍 Getting first accessible route from privileges:', privileges);

  // Check if user has dashboard privilege first
  const hasDashboard = privileges.some(p => p.key === 'dashboard');
  if (hasDashboard) {
    console.log('✅ User has dashboard privilege, redirecting to /');
    return '/';
  }

  // Otherwise return first privilege's route
  const firstPrivilege = privileges[0];
  const route = privilegeRouteMap[firstPrivilege.key];

  if (!route) {
    console.error('❌ No route found for privilege:', firstPrivilege.key);
    console.error('Available privilege keys:', Object.keys(privilegeRouteMap));
    console.error('Falling back to first privilege in map');
    // Fallback to first available mapped route
    const firstMappedPrivilege = privileges.find(p => privilegeRouteMap[p.key]);
    if (firstMappedPrivilege) {
      return privilegeRouteMap[firstMappedPrivilege.key];
    }
    return '/'; // Last resort fallback
  }

  console.log(`✅ Redirecting to first privilege route: ${route} (${firstPrivilege.key})`);
  return route;
}
