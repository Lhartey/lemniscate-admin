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
 */
export const privilegeMenuMapping: Record<string, MenuItem> = {
  dashboard: {
    privilegeKey: "dashboard",
    name: "Dashboard",
    icon: <GridIcon />,
    path: "/",
    order: 1,
  },
  game_management: {
    privilegeKey: "game_management",
    name: "Game Management",
    icon: <TaskIcon />,
    order: 2,
    subItems: [
      { name: "Templates", path: "/games/templates" },
      { name: "Games", path: "/game-configurations" },
      { name: "View Games Closing Time", path: "/games/manage" },
      { name: "Enter Winning Numbers", path: "/draws/winning-numbers" },
    ],
  },
  user_management: {
    privilegeKey: "user_management",
    name: "User Management",
    icon: <GroupIcon />,
    order: 3,
    subItems: [
      { name: "All Users", path: "/users" },
      { name: "Pending Approvals", path: "/users/pending-approval" },
      { name: "Create System Users", path: "/users/create-admin" },
      { name: "LMC Management", path: "/users/lmc" },
    ],
  },
  financial_management: {
    privilegeKey: "financial_management",
    name: "Financial Management",
    icon: <PieChartIcon />,
    order: 4,
    subItems: [
      { name: "Top-Up Wallet", path: "/financial/topup" },
      { name: "Commission Payouts", path: "/financial/payouts" },
    ],
  },
  broadcast_messages: {
    privilegeKey: "broadcast_messages",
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
    order: 5,
    subItems: [
      { name: "Send Broadcast", path: "/broadcasts/send" },
      { name: "View Messages", path: "/broadcasts/view" },
    ],
  },
  apk_management: {
    privilegeKey: "apk_management",
    name: "APK Management",
    icon: <DownloadIcon />,
    order: 6,
    subItems: [
      { name: "Manage APKs", path: "/apk-management" },
      { name: "Upload New APK", path: "/apk-management/upload" },
    ],
  },
  system_settings: {
    privilegeKey: "system_settings",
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
    order: 7,
  },
  access_control: {
    privilegeKey: "access_control",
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
    order: 8,
    subItems: [
      { name: "Manage Roles", path: "/access-control/roles" },
      { name: "Manage Privileges", path: "/access-control/privileges" },
      // { name: "Manage Permissions", path: "/access-control/permissions" },
    ],
  },
  reports: {
    privilegeKey: "reports",
    name: "Reports",
    icon: <PieChartIcon />,
    order: 9,
    subItems: [
      { name: "Live Game Sales Report", path: "/reports/live-game-sales-report" },
      { name: "Detailed Draw Accounting", path: "/reports/detailed-draw-accounting" },
      { name: "Active Retailers", path: "/reports/active-retailers" },
      { name: "Game Statistics", path: "/reports/games" },
      { name: "Winning Numbers", path: "/reports/winning-numbers" },
    ],
  },
};

/**
 * Converts user privileges into menu items
 * @param privileges - Array of privileges from user object
 * @returns Sorted array of menu items that the user has access to
 */
export const generateMenuFromPrivileges = (
  privileges: Array<{ key: string; display_name: string }> | undefined
): MenuItem[] => {
  if (!privileges || privileges.length === 0) {
    return [];
  }

  const menuItems: MenuItem[] = [];

  // Map each privilege to its corresponding menu item
  for (const privilege of privileges) {
    const menuItem = privilegeMenuMapping[privilege.key];
    if (menuItem) {
      menuItems.push(menuItem);
    }
  }

  // Sort by order
  return menuItems.sort((a, b) => a.order - b.order);
};
