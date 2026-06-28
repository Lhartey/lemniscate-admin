"use client";
import React, { useRef, useState, useCallback, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import { useAuth } from "../context/AuthContext";
import { generateMenuFromPrivileges, privilegeMenuMapping } from "../config/privilegeMenuMapping";
import {
  ChevronDownIcon,
  HorizontaLDots,
} from "../icons/index";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
};

// Minimal privilege shape used for sidebar runtime checks / injection
type PrivilegeLike = { id: number; key: string; display_name: string; description: string | null; frontend_route: string | null; permissions: unknown[] };

const othersItems: NavItem[] = [];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const { user, isLoading } = useAuth();
  const pathname = usePathname();

  // Memoize filtered navigation items to prevent constant re-rendering
  const navItems = useMemo(() => {
    // If auth is still loading, return empty array
    if (isLoading || !user) {
      return [];
    }

    // Generate menu items from user's privileges
    // If the user is a super_admin (or has no explicit privileges), show the full menu
  const rawRole = typeof user.role === 'object' && user.role !== null ? (user.role as unknown as { name?: string }).name : (user.role as string | undefined);
  // Normalize role name into a compact lowercase string to handle variations like
  // 'Super Admin', 'super-admin', 'super_admin', or 'SuperAdmin'
  const roleName = rawRole ? String(rawRole).toLowerCase().replace(/[^a-z0-9]/g, '') : undefined;
  let privilegesToUse = user.privileges;
  if ((!privilegesToUse || privilegesToUse.length === 0) && roleName && roleName.includes('super') && roleName.includes('admin')) {
      // Build a full privileges list from the privilegeMenuMapping so super admins see everything
      // Construct objects matching the `Privilege` shape used across the app
      privilegesToUse = Object.keys(privilegeMenuMapping).map((key, idx) => ({
        id: idx + 1,
        key,
  display_name: (privilegeMenuMapping as unknown as Record<string, { name?: string; path?: string }>)[key].name || key,
        description: null,
  frontend_route: (privilegeMenuMapping as unknown as Record<string, { name?: string; path?: string }>)[key].path || null,
        permissions: [],
  })) as unknown as typeof user.privileges;
    }

    if (privilegesToUse && privilegesToUse.length > 0) {
      // Debug: print role and privilege keys so it's easy to see why menu items may be hidden
      try {
        // eslint-disable-next-line no-console
        console.debug('[AppSidebar] roleName:', roleName, 'privilege keys:', (privilegesToUse || []).map(p => p.key));
      } catch {}

      // Developer override: if NEXT_PUBLIC_FORCE_SHOW_BONUS is 'true', add the financial_bonus privilege locally
      // This is a dev/test helper only and requires restarting the dev server with the env var set.
      if (process.env.NEXT_PUBLIC_FORCE_SHOW_BONUS === 'true') {
        try {
          if (!privilegesToUse.some((p: PrivilegeLike) => p.key === 'financial_bonus')) {
            (privilegesToUse as unknown as PrivilegeLike[]).push({ id: 999999, key: 'financial_bonus', display_name: 'Retailer Commission Payout', description: null, frontend_route: '/financial/bonus', permissions: [] });
            // eslint-disable-next-line no-console
            console.debug('[AppSidebar] NEXT_PUBLIC_FORCE_SHOW_BONUS enabled — injected financial_bonus into privileges');
          }
        } catch {
          // ignore
        }
      }

      const privilegeMenuItems = generateMenuFromPrivileges(privilegesToUse);

      // Convert MenuItem[] to NavItem[] format
      const convertedItems: NavItem[] = privilegeMenuItems.map(item => ({
        name: item.name,
        icon: item.icon,
        path: item.path,
        subItems: item.subItems,
      }));

      return convertedItems;
    }

    // Fallback: If no privileges, return empty array
    // Super admins should also have privileges assigned
    return [];
  }, [user, isLoading]);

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

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 text-white h-screen transition-all duration-300 ease-in-out z-50 border-r border-[#163057]
        ${
          isExpanded || isMobileOpen
            ? "w-[290px]"
            : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      style={{ backgroundColor: '#1e3a70' }}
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
              src="/images/logo.png"
              alt="Logo"
              width={isExpanded || isHovered || isMobileOpen ? 130 : 60}
              height={isExpanded || isHovered || isMobileOpen ? 130 : 60}
              className="rounded-xl"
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
