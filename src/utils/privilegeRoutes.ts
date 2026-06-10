/**
 * Centralized mapping of privilege keys to their default routes
 * Used for login redirects and privilege-based navigation
 *
 * NOTE: Each privilege now maps to a specific page/route
 * Update this mapping when new privileges are added in the backend
 */
export const privilegeRouteMap: Record<string, string> = {
  // Dashboard
  'dashboard_page': '/',

  // Game Management - page-specific
  'games_templates': '/games/templates',
  'games_templates_create': '/games/templates/create',
  'games_templates_edit_id': '/games/templates/edit',
  'game-configurations': '/game-configurations',
  'game-configurations_create': '/game-configurations/create',
  'games_manage': '/games/manage',
  'draws_winning-numbers': '/draws/winning-numbers',

  // User Management - page-specific
  'users': '/users',
  'users_pending-approval': '/users/pending-approval',
  'users_create-admin': '/users/create-admin',
  'users_lmc': '/users/lmc',

  // Financial Management - page-specific
  'financial_topup': '/financial/topup',
  'financial_payouts': '/financial/payouts',
  'financial_bonus': '/financial/bonus',
  'financial_cash-payouts': '/financial/cash-payouts',

  // Broadcast Messages - page-specific
  'broadcasts_send': '/broadcasts/send',
  'broadcasts_view': '/broadcasts/view',

  // APK Management - page-specific
  'apk-management': '/apk-management',
  'apk-management_upload': '/apk-management/upload',

  // System Settings
  'system-settings': '/system-settings',

  // Access Control - page-specific
  'access-control_roles': '/access-control/roles',
  'access-control_permissions': '/access-control/permissions',

  // Reports - page-specific
  'reports_live-game-sales-report': '/reports/live-game-sales-report',
  'reports_detailed-draw-accounting': '/reports/detailed-draw-accounting',
  'reports_active-retailers': '/reports/active-retailers',
  'reports_games': '/reports/games',
  'reports_winning-numbers': '/reports/winning-numbers',
  'reports_company-report': '/reports/company-report',
  'reports_wins-report': '/reports/win-report',
  'reports_sales-report': '/reports/sales-report',
  'reports_draw-analysis-report': '/reports/draw-analysis-report',
  'reports_unclaimed-prizes-report': '/reports/unclaimed-prizes-report',
  'admin_reports_collection_lmc-wise': '/reports/collection-report',
  'admin_reports_collection_bank-wise': '/reports/collection-report',
  'admin_reports_collection_detailed': '/reports/collection-report',

  // Reports
  'reports_reloaded-wins': '/reports/reloaded-wins',

  // Ticket Management
  'admin_tickets_ban-management': '/tickets/banned',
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

  console.warn('📍 Getting first accessible route from privileges:', privileges);

  // Check if user has dashboard privilege first
  const hasDashboard = privileges.some(p => p.key === 'dashboard_page');
  if (hasDashboard) {
    console.warn('✅ User has dashboard privilege, redirecting to /');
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

  console.warn(`✅ Redirecting to first privilege route: ${route} (${firstPrivilege.key})`);
  return route;
}
