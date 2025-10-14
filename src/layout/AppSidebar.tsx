"use client";
import React, { useRef, useState, useCallback, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import { useAuth } from "../context/AuthContext";
import { usePermissions } from "../hooks/usePermissions";
import {
  ChevronDownIcon,
  GridIcon,
  HorizontaLDots,
  PieChartIcon,
  // UserCircleIcon,
  // CedisLineIcon,
  TaskIcon,
  GroupIcon,
  DownloadIcon,
} from "../icons/index";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
};

// Super admin menu items (everything including admin-only items)
const superAdminNavItems: NavItem[] = [
  {
    icon: <GridIcon />,
    name: "Dashboard",
    path: "/",
  },
  {
    name: "Game Management",
    icon: <TaskIcon />,
    subItems: [
      // { name: "Create Game", path: "/games/create", pro: false }, // Games are now created from templates
      { name: "Templates", path: "/games/templates", pro: false },
      { name: "Games", path: "/game-configurations", pro: false },
      { name: "View Games Closing Time", path: "/games/manage", pro: false },
      { name: "Enter Winning Numbers", path: "/draws/winning-numbers", pro: false },
      // { name: "Clone Game", path: "/games/clone", pro: false }, // Replaced by template system
      // { name: "Set Closing Times", path: "/games/schedule", pro: false },
      // { name: "View Games Closing Time", path: "/games/closing-times", pro: false },
    ],
  },
  // {
  //   name: "Game Setup",
  //   icon: <TaskIcon />,
  //   subItems: [
  //     { name: "Set Closing Times", path: "/games/schedule", pro: false },
  //     { name: "View Games Closing Time", path: "/games/closing-times", pro: false },
  //   ],
  // },
  // {
  //   name: "Draw Management",
  //   icon: <CalenderIcon />,
  //   subItems: [
  //     // { name: "Manage Draws", path: "/draws", pro: false },
  //     { name: "View All Draws", path: "/draws/list", pro: false },
  //     { name: "Create Draw ID", path: "/draws/create", pro: false },
  //     { name: "Enter Winning Numbers", path: "/draws/winning-numbers", pro: false },
  //   ],
  // },
  {
    name: "User Management",
    icon: <GroupIcon />,
    subItems: [
      { name: "All Users", path: "/users", pro: false },
      { name: "Pending Approvals", path: "/users/pending-approval", pro: false },
      { name: "Create System Users", path: "/users/create-admin", pro: false },
      { name: "LMC Management", path: "/users/lmc", pro: false },
    ],
  },
  {
    name: "Financial Management",
    icon: <PieChartIcon />,
    subItems: [
      { name: "Top-Up Wallet", path: "/financial/topup", pro: false },
      { name: "Commission Payouts", path: "/financial/payouts", pro: false },
    ],
  },
  {
    name: "Broadcast Messages",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
      </svg>
    ),
    subItems: [
      { name: "Send Broadcast", path: "/broadcasts/send", pro: false },
      { name: "View Messages", path: "/broadcasts/view", pro: false },
    ],
  },
  {
    name: "APK Management",
    icon: <DownloadIcon />,
    subItems: [
      { name: "Manage APKs", path: "/apk-management", pro: false },
      { name: "Upload New APK", path: "/apk-management/upload", pro: false },
    ],
  },
  {
    name: "System Settings",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
      </svg>
    ),
    path: "/system-settings",
  },
  {
    name: "Access Control",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
      </svg>
    ),
    subItems: [
      { name: "Manage Roles", path: "/access-control/roles", pro: false },
      { name: "Manage Permissions", path: "/access-control/permissions", pro: false },
    ],
  },
  {
    name: "Reports",
    icon: <PieChartIcon />,
    subItems: [
      // { name: "Reports Dashboard", path: "/reports", pro: false },
      // { name: "Game Activity", path: "/reports/game-activity", pro: false },
      // { name: "LMC Performance", path: "/reports/lmc-performance", pro: false },
      // { name: "Financial Activity", path: "/reports/financial-activity", pro: false },
      // { name: "Banned Tickets", path: "/reports/banned-tickets", pro: false },
      // { name: "Monetary Transactions", path: "/reports/monetary-transactions", pro: false },
      // { name: "Payout Reconciliation", path: "/reports/payout-reconciliation", pro: false },
      // { name: "Cash Top-ups", path: "/reports/cash-topups", pro: false },
      { name: "Live Game Sales Report", path: "/reports/live-game-sales-report", pro: false },
      { name: "Detailed Draw Accounting", path: "/reports/detailed-draw-accounting", pro: false },
      { name: "Active Retailers", path: "/reports/active-retailers", pro: false },
      { name: "Game Statistics", path: "/reports/games", pro: false },
      { name: "Winning Numbers", path: "/reports/winning-numbers", pro: false },
    ],
  },
];

// Admin menu items (only Set Closing Times and View Games Closing Time under "Game Setup")
const adminNavItems: NavItem[] = [
  {
    icon: <GridIcon />,
    name: "Dashboard",
    path: "/",
  },
  {
    name: "Game Setup",
    icon: <TaskIcon />,
    subItems: [
      { name: "Set Closing Times", path: "/games/schedule", pro: false },
      { name: "View Games Closing Time", path: "/games/closing-times", pro: false },
    ],
  },
  {
    name: "Broadcast Messages",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
      </svg>
    ),
    subItems: [
      { name: "View Messages", path: "/broadcasts/view", pro: false },
    ],
  },
  {
    name: "Reports",
    icon: <PieChartIcon />,
    subItems: [
      { name: "Reports Dashboard", path: "/reports", pro: false },
      { name: "Game Activity", path: "/reports/game-activity", pro: false },
      { name: "LMC Performance", path: "/reports/lmc-performance", pro: false },
      { name: "Financial Activity", path: "/reports/financial-activity", pro: false },
      { name: "Banned Tickets", path: "/reports/banned-tickets", pro: false },
      { name: "Monetary Transactions", path: "/reports/monetary-transactions", pro: false },
      { name: "Payout Reconciliation", path: "/reports/payout-reconciliation", pro: false },
      { name: "Cash Top-ups", path: "/reports/cash-topups", pro: false },
      { name: "Live Game Sales", path: "/reports/live-game-sales", pro: false },
      { name: "Detailed Draw Info", path: "/reports/detailed-draw-info", pro: false },
      { name: "Game Statistics", path: "/reports/games", pro: false },
      { name: "Winning Numbers", path: "/reports/winning-numbers", pro: false },
    ],
  },
];

const othersItems: NavItem[] = [];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const { user, isLoading } = useAuth();
  const { hasRouteAccess, loading: permissionsLoading } = usePermissions();
  const pathname = usePathname();

  // Filter navigation items based on user permissions
  const getNavItems = (): NavItem[] => {
    // Super admin sees everything
    if (user?.role === 'super_admin') {
      return superAdminNavItems;
    }

    // If permissions are still loading, return empty array to prevent showing incorrect menu
    if (permissionsLoading) {
      return [];
    }

    // For other users, filter based on permissions
    const filtered = superAdminNavItems.map(item => {
      // If item has subItems, filter them
      if (item.subItems) {
        const filteredSubItems = item.subItems.filter(subItem => {
          const hasAccess = hasRouteAccess(subItem.path);
          console.log(`Checking access for ${subItem.path}:`, hasAccess);
          return hasAccess;
        });

        console.log(`${item.name} has ${filteredSubItems.length} accessible subitems`);

        // Only return the parent item if it has accessible sub-items
        if (filteredSubItems.length > 0) {
          return { ...item, subItems: filteredSubItems };
        }
        return null;
      }

      // For items with direct paths, check permission
      if (item.path && !hasRouteAccess(item.path)) {
        return null;
      }

      return item;
    }).filter((item): item is NavItem => item !== null);

    console.log('Filtered nav items:', filtered);
    return filtered;
  };

  const navItems = getNavItems();

  const renderMenuItems = (
    navItems: NavItem[],
    menuType: "main" | "others"
  ) => (
    <ul className="flex flex-col gap-4">
      {navItems.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, menuType)}
              className={`menu-item group  ${
                openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
              } cursor-pointer ${
                !isExpanded && !isHovered
                  ? "lg:justify-center"
                  : "lg:justify-start"
              }`}
            >
              <span
                className={` ${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <span className={`menu-item-text`}>{nav.name}</span>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDownIcon
                  className={`ml-auto w-5 h-5 transition-transform duration-200  ${
                    openSubmenu?.type === menuType &&
                    openSubmenu?.index === index
                      ? "rotate-180 text-white"
                      : ""
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                href={nav.path}
                className={`menu-item group ${
                  isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                }`}
              >
                <span
                  className={`${
                    isActive(nav.path)
                      ? "menu-item-icon-active"
                      : "menu-item-icon-inactive"
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className={`menu-item-text`}>{nav.name}</span>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${menuType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : "0px",
              }}
            >
              <ul className="mt-2 space-y-1 ml-9">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    <Link
                      href={subItem.path}
                      className={`menu-dropdown-item ${
                        isActive(subItem.path)
                          ? "menu-dropdown-item-active"
                          : "menu-dropdown-item-inactive"
                      }`}
                    >
                      {subItem.name}
                      <span className="flex items-center gap-1 ml-auto">
                        {subItem.new && (
                          <span
                            className={`ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            } menu-dropdown-badge `}
                          >
                            new
                          </span>
                        )}
                        {subItem.pro && (
                          <span
                            className={`ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            } menu-dropdown-badge `}
                          >
                            pro
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: "main" | "others";
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>(
    {}
  );
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // const isActive = (path: string) => path === pathname;
   const isActive = useCallback((path: string) => path === pathname, [pathname]);

  useEffect(() => {
    // Check if the current path matches any submenu item
    let submenuMatched = false;
    ["main", "others"].forEach((menuType) => {
      const items = menuType === "main" ? navItems : othersItems;
      items.forEach((nav: NavItem, index: number) => {
        if (nav.subItems) {
          nav.subItems.forEach((subItem) => {
            if (isActive(subItem.path)) {
              setOpenSubmenu({
                type: menuType as "main" | "others",
                index,
              });
              submenuMatched = true;
            }
          });
        }
      });
    });

    // If no submenu item matches, close the open submenu
    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [pathname, isActive, navItems]); // Added navItems as dependency

  useEffect(() => {
    // Set the height of the submenu items when the submenu is opened
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (
        prevOpenSubmenu &&
        prevOpenSubmenu.type === menuType &&
        prevOpenSubmenu.index === index
      ) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  // Show loading state if auth is still loading
  if (isLoading) {
    return (
      <aside
        className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-orange-700 dark:bg-orange-800 dark:border-orange-600 text-white h-screen transition-all duration-300 ease-in-out z-50 border-r border-orange-600 w-[90px] lg:translate-x-0 -translate-x-full`}
      >
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-orange-700 dark:bg-orange-800 dark:border-orange-600 text-white h-screen transition-all duration-300 ease-in-out z-50 border-r border-orange-600 
        ${
          isExpanded || isMobileOpen
            ? "w-[290px]"
            : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`py-8 flex  ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
        <Link href="/">
          <div className="flex flex-col items-center gap-3">
            <Image
              src="/images/logo/nla-logo.png"
              alt="NLA"
              width={isExpanded || isHovered || isMobileOpen ? 130 : 60}
              height={isExpanded || isHovered || isMobileOpen ? 130 : 60}
            />
          </div>
        </Link>
      </div>
      <div className="flex flex-col flex-1 overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-white/60 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Menu"
                ) : (
                  <HorizontaLDots />
                )}
              </h2>
              {renderMenuItems(navItems, "main")}
            </div>

            {othersItems.length > 0 && (
              <div className="">
                <h2
                  className={`mb-4 text-xs uppercase flex leading-[20px] text-white/60 ${
                    !isExpanded && !isHovered
                      ? "lg:justify-center"
                      : "justify-start"
                  }`}
                >
                  {isExpanded || isHovered || isMobileOpen ? (
                    "Others"
                  ) : (
                    <HorizontaLDots />
                  )}
                </h2>
                {renderMenuItems(othersItems, "others")}
              </div>
            )}
          </div>
        </nav>
        {/* {isExpanded || isHovered || isMobileOpen ? <SidebarWidget /> : null} */}
      </div>
      <div className={`pb-8 px-5 mt-auto flex ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
        <Link href="/">
          {isExpanded || isHovered || isMobileOpen ? (
            <>
              <Image
                className="dark:hidden"
                src="/images/logo/infinity-logo.svg"
                alt="Infinity Lottery"
                width={120}
                height={28}
              />
              <Image
                className="hidden dark:block"
                src="/images/logo/infinity-logo-dark.svg"
                alt="Infinity Lottery"
                width={120}
                height={28}
              />
            </>
          ) : (
            <Image
              src="/images/logo/infinity-icon.svg"
              alt="Infinity Lottery"
              width={32}
              height={32}
            />
          )}
        </Link>
      </div>
    </aside>
  );
};

export default AppSidebar;
