import React from "react";
import {
  GridIcon,
  PieChartIcon,
  TaskIcon,
  GroupIcon,
  DownloadIcon,
} from "../icons/index";

export interface MenuSubItem {
  name: string;
  path: string;
  privilegeKey?: string;
}

export interface MenuItem {
  privilegeKey: string;
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: MenuSubItem[];
  order: number; // For ordering menu items
}

/**
 * Maps privilege keys to menu items with their icons and structure
 * This centralizes the mapping between backend privileges and frontend menu display
 *
 * NOTE: Privileges are now page-specific. Each page has its own privilege key.
 * Menu grouping is handled by the generateMenuFromPrivileges function.
 */
export const privilegeMenuMapping: Record<string, MenuItem> = {
  // Dashboard
  dashboard_page: {
    privilegeKey: "dashboard_page",
    name: "Dashboard",
    icon: <GridIcon />,
    path: "/",
    order: 1,
  },

  // Game Management - Individual page privileges
  games_templates: {
    privilegeKey: "games_templates",
    name: "Templates",
    icon: <TaskIcon />,
    path: "/games/templates",
    order: 2,
  },
  games_templates_create: {
    privilegeKey: "games_templates_create",
    name: "Create Template",
    icon: <TaskIcon />,
    path: "/games/templates/create",
    order: 3,
  },
  // games_templates_edit_id: {
  //   privilegeKey: "games_templates_edit_id",
  //   name: "Edit Template",
  //   icon: <TaskIcon />,
  //   path: "/games/templates/edit",
  //   order: 4,
  // },
  "game-configurations": {
    privilegeKey: "game-configurations",
    name: "Games",
    icon: <TaskIcon />,
    path: "/game-configurations",
    order: 5,
  },
  "game-configurations_create": {
    privilegeKey: "game-configurations_create",
    name: "Create Game Configuration",
    icon: <TaskIcon />,
    path: "/game-configurations/create",
    order: 6,
  },
  games_manage: {
    privilegeKey: "games_manage",
    name: "View Games Closing Time",
    icon: <TaskIcon />,
    path: "/games/manage",
    order: 7,
  },
  "draws_winning-numbers": {
    privilegeKey: "draws_winning-numbers",
    name: "Enter Winning Numbers",
    icon: <TaskIcon />,
    path: "/draws/winning-numbers",
    order: 8,
  },

  // User Management - Individual page privileges
  users: {
    privilegeKey: "users",
    name: "All Users",
    icon: <GroupIcon />,
    path: "/users",
    order: 9,
  },
  "users_pending-approval": {
    privilegeKey: "users_pending-approval",
    name: "Pending Approvals",
    icon: <GroupIcon />,
    path: "/users/pending-approval",
    order: 10,
  },
  "users_create-admin": {
    privilegeKey: "users_create-admin",
    name: "Create System Users",
    icon: <GroupIcon />,
    path: "/users/create-admin",
    order: 11,
  },
  users_lmc: {
    privilegeKey: "users_lmc",
    name: "LMC Management",
    icon: <GroupIcon />,
    path: "/users/lmc",
    order: 12,
  },

  // Financial Management - Individual page privileges
  financial_topup: {
    privilegeKey: "financial_topup",
    name: "Top-Up Wallet",
    icon: <PieChartIcon />,
    path: "/financial/topup",
    order: 13,
  },
  financial_payouts: {
    privilegeKey: "financial_payouts",
    name: "LMC Commission Payouts",
    icon: <PieChartIcon />,
    path: "/financial/payouts",
    order: 14,
  },
  financial_bonus: {
    privilegeKey: "financial_bonus",
    name: "Retailer Commission Payouts",
    icon: <PieChartIcon />,
    path: "/financial/bonus",
    order: 14.5,
  },
  financial_payslips: {
    privilegeKey: "financial_payslips",
    name: "Commission Payslips",
    icon: <PieChartIcon />,
    path: "/financial/payslips",
    order: 14.7,
  },
  "financial_cash-payouts": {
    privilegeKey: "financial_cash-payouts",
    name: "Cash Payouts",
    icon: <PieChartIcon />,
    path: "/financial/cash-payouts",
    order: 15,
  },

  // Broadcast Messages - Individual page privileges
  broadcasts_send: {
    privilegeKey: "broadcasts_send",
    name: "Send Broadcast",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z"
          clipRule="evenodd"
        />
      </svg>
    ),
    path: "/broadcasts/send",
    order: 17,
  },
  broadcasts_view: {
    privilegeKey: "broadcasts_view",
    name: "View Messages",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z"
          clipRule="evenodd"
        />
      </svg>
    ),
    path: "/broadcasts/view",
    order: 18,
  },

  // APK Management - Individual page privileges
  "apk-management": {
    privilegeKey: "apk-management",
    name: "Manage APKs",
    icon: <DownloadIcon />,
    path: "/apk-management",
    order: 19,
  },
  "apk-management_upload": {
    privilegeKey: "apk-management_upload",
    name: "Upload New APK",
    icon: <DownloadIcon />,
    path: "/apk-management/upload",
    order: 20,
  },

  // System Settings
  "system-settings": {
    privilegeKey: "system-settings",
    name: "System Settings",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z"
          clipRule="evenodd"
        />
      </svg>
    ),
    path: "/system-settings",
    order: 19,
  },

  // Access Control - Individual page privileges
  "access-control_roles": {
    privilegeKey: "access-control_roles",
    name: "Manage Roles",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
          clipRule="evenodd"
        />
      </svg>
    ),
    path: "/access-control/roles",
    order: 20,
  },
  "access-control_permissions": {
    privilegeKey: "access-control_permissions",
    name: "Manage Permissions",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
          clipRule="evenodd"
        />
      </svg>
    ),
    path: "/access-control/permissions",
    order: 21,
  },

  // Reports - Individual page privileges
  "reports_live-game-sales-report": {
    privilegeKey: "reports_live-game-sales-report",
    name: "Live Game Sales Report",
    icon: <PieChartIcon />,
    path: "/reports/live-game-sales-report",
    order: 22,
  },
  "reports_detailed-draw-accounting": {
    privilegeKey: "reports_detailed-draw-accounting",
    name: "Detailed Draw Accounting",
    icon: <PieChartIcon />,
    path: "/reports/detailed-draw-accounting",
    order: 23,
  },
  "reports_multi-draw-accounting": {
    privilegeKey: "reports_multi-draw-accounting",
    name: "Multi-Draw Accounting",
    icon: <PieChartIcon />,
    path: "/reports/multi-draw-accounting",
    order: 24,
  },
  "reports_active-retailers": {
    privilegeKey: "reports_active-retailers",
    name: "Active Retailers",
    icon: <PieChartIcon />,
    path: "/reports/active-retailers",
    order: 25,
  },
  reports_games: {
    privilegeKey: "reports_games",
    name: "Game Statistics",
    icon: <PieChartIcon />,
    path: "/reports/games",
    order: 26,
  },
  "reports_winning-numbers": {
    privilegeKey: "reports_winning-numbers",
    name: "Winning Numbers",
    icon: <PieChartIcon />,
    path: "/reports/winning-numbers",
    order: 27,
  },
  "reports_company-report": {
    privilegeKey: "reports_company-report",
    name: "Company Report",
    icon: <PieChartIcon />,
    path: "/reports/company-report",
    order: 28,
  },
  "reports_wins-report": {
    privilegeKey: "reports_wins-report",
    name: "Wins Report",
    icon: <PieChartIcon />,
    path: "/reports/win-report",
    order: 29,
  },
  "reports_sales-report": {
    privilegeKey: "reports_sales-report",
    name: "Sales Report",
    icon: <PieChartIcon />,
    path: "/reports/sales-report",
    order: 30,
  },
  "reports_draw-analysis-report": {
    privilegeKey: "reports_draw-analysis-report",
    name: "Draw Analysis Report",
    icon: <PieChartIcon />,
    path: "/reports/draw-analysis-report",
    order: 31,
  },
  "reports_unclaimed-prizes-report": {
    privilegeKey: "reports_unclaimed-prizes-report",
    name: "Unclaimed Prizes Report",
    icon: <PieChartIcon />,
    path: "/reports/unclaimed-prizes-report",
    order: 32,
  },
  "admin_reports_collection_lmc-wise": {
    privilegeKey: "admin_reports_collection_lmc-wise",
    name: "Bank Intake Report",
    icon: <PieChartIcon />,
    path: "/reports/collection-report",
    order: 33,
  },
  "admin_reports_collection_bank-wise": {
    privilegeKey: "admin_reports_collection_bank-wise",
    name: "Bank Intake Report",
    icon: <PieChartIcon />,
    path: "/reports/collection-report",
    order: 33,
  },
  "admin_reports_collection_detailed": {
    privilegeKey: "admin_reports_collection_detailed",
    name: "Bank Intake Report",
    icon: <PieChartIcon />,
    path: "/reports/collection-report",
    order: 33,
  },
  "reports_payment_per-period": {
    privilegeKey: "reports_payment_per-period",
    name: "Payment Report",
    icon: <PieChartIcon />,
    path: "/reports/payment",
    order: 34,
  },
  admin_deposits: {
    privilegeKey: "admin_deposits",
    name: "Intake Report",
    icon: <PieChartIcon />,
    path: "/reports/deposits-report",
    order: 35,
  },
  "financial_shika-transaction-fees": {
    privilegeKey: "financial_shika-transaction-fees",
    name: "Transaction Fees",
    icon: <PieChartIcon />,
    path: "/financial/shika-transaction-fees",
    order: 36,
  },

  "reports_reloaded-wins": {
    privilegeKey: "reports_reloaded-wins",
    name: "Reloaded Wins",
    icon: <PieChartIcon />,
    path: "/reports/reloaded-wins",
    order: 37,
  },

  // Ticket Management
  "admin_tickets_ban-management": {
    privilegeKey: "admin_tickets_ban-management",
    name: "Ban/Unban Tickets",
    icon: <TaskIcon />,
    path: "/tickets/banned",
    order: 38,
  },
};

/**
 * Category definitions for grouping related privileges into submenus
 */
const privilegeCategories = {
  game_management: {
    name: "Game Management",
    icon: <TaskIcon />,
    order: 2,
    prefixes: ["games_", "game-", "draws_"],
  },
  user_management: {
    name: "User Management",
    icon: <GroupIcon />,
    order: 9,
    prefixes: ["users"],
  },
  financial_management: {
    name: "Financial Management",
    icon: <PieChartIcon />,
    order: 13,
    prefixes: ["financial_"],
  },
  broadcasts: {
    name: "Broadcast Messages",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z"
          clipRule="evenodd"
        />
      </svg>
    ),
    order: 15,
    prefixes: ["broadcasts_"],
  },
  apk_management: {
    name: "APK Management",
    icon: <DownloadIcon />,
    order: 17,
    prefixes: ["apk-"],
  },
  access_control: {
    name: "Access Control",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
          clipRule="evenodd"
        />
      </svg>
    ),
    order: 20,
    prefixes: ["access-control_"],
  },
  reports: {
    name: "Reports",
    icon: <PieChartIcon />,
    order: 22,
    prefixes: ["reports_", "admin_reports_", "admin_deposits"],
  },
};

/**
 * Determines which category a privilege belongs to based on its key
 */
const getCategoryForPrivilege = (privilegeKey: string): string | null => {
  for (const [categoryKey, category] of Object.entries(privilegeCategories)) {
    if (category.prefixes.some(prefix => privilegeKey.startsWith(prefix))) {
      return categoryKey;
    }
  }
  return null;
};

/**
 * Converts user privileges into menu items with intelligent grouping
 * @param privileges - Array of privileges from user object
 * @returns Sorted array of menu items that the user has access to
 *
 * Behavior:
 * - Single privileges appear as top-level menu items
 * - Multiple related privileges are grouped under a parent section with subItems
 * - Categories with only one privilege show as top-level item (no submenu)
 */
export const generateMenuFromPrivileges = (
  privileges: Array<{ key: string; display_name: string }> | undefined
): MenuItem[] => {
  if (!privileges || privileges.length === 0) {
    return [];
  }

  const menuItems: MenuItem[] = [];
  const categorizedPrivileges: Record<string, MenuItem[]> = {};
  const standalonePrivileges: MenuItem[] = [];

  // Track paths to avoid duplicates (e.g., multiple collection report privileges)
  const seenPaths = new Set<string>();

  // First pass: categorize all privileges
  for (const privilege of privileges) {
    const menuItem = privilegeMenuMapping[privilege.key];
    if (!menuItem) continue;

    const category = getCategoryForPrivilege(privilege.key);

    if (category) {
      if (!categorizedPrivileges[category]) {
        categorizedPrivileges[category] = [];
      }
      // Only add if we haven't seen this path before (prevents duplicate menu items)
      const itemPath = menuItem.path || menuItem.privilegeKey;
      if (!seenPaths.has(itemPath)) {
        categorizedPrivileges[category].push(menuItem);
        seenPaths.add(itemPath);
      }
      // If the privilege is cash-payouts, also expose the bonus menu item so they share the same privilege
      if (privilege.key === 'financial_cash-payouts' || privilege.key === 'financial_cash_payouts') {
        const bonusItem = privilegeMenuMapping['financial_bonus'];
        if (bonusItem) {
          const bonusPath = bonusItem.path || bonusItem.privilegeKey;
          if (!seenPaths.has(bonusPath)) {
            categorizedPrivileges[category].push(bonusItem);
            seenPaths.add(bonusPath);
          }
        }
      }
    } else {
      // Standalone privileges (like dashboard, system_settings)
      const itemPath = menuItem.path || menuItem.privilegeKey;
      if (!seenPaths.has(itemPath)) {
        standalonePrivileges.push(menuItem);
        seenPaths.add(itemPath);
      }
      // Also handle case where a cash-payouts standalone privilege should expose bonus
      if (privilege.key === 'financial_cash-payouts' || privilege.key === 'financial_cash_payouts') {
        const bonusItem = privilegeMenuMapping['financial_bonus'];
        if (bonusItem) {
          const bonusPath = bonusItem.path || bonusItem.privilegeKey;
          if (!seenPaths.has(bonusPath)) {
            standalonePrivileges.push(bonusItem);
            seenPaths.add(bonusPath);
          }
        }
      }
    }
  }

  // Second pass: create menu structure
  // Add standalone items as-is
  menuItems.push(...standalonePrivileges);

  // Process categorized items
  for (const [categoryKey, items] of Object.entries(categorizedPrivileges)) {
    const category = privilegeCategories[categoryKey as keyof typeof privilegeCategories];

    if (items.length === 1) {
      // Single item in category - show as top-level menu item
      menuItems.push(items[0]);
    } else {
      // Multiple items - create parent menu with subitems
      const parentMenuItem: MenuItem = {
        privilegeKey: categoryKey,
        name: category.name,
        icon: category.icon,
        order: category.order,
        subItems: items.map(item => ({
          name: item.name,
          path: item.path || "",
          privilegeKey: item.privilegeKey,
        })),
      };
      menuItems.push(parentMenuItem);
    }
  }

  // Sort by order
  return menuItems.sort((a, b) => a.order - b.order);
};
