"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { getFirstAccessibleRoute } from "@/utils/privilegeRoutes";

interface PermissionGuardProps {
  children: React.ReactNode;
  requiredRoute?: string;
  fallbackPath?: string;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  children,
  requiredRoute,
  fallbackPath,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { hasRouteAccess, loading } = usePermissions();

  useEffect(() => {
    if (loading) return;

    const routeToCheck = requiredRoute || pathname;

    console.warn(`PermissionGuard checking route: ${routeToCheck}`);

    if (!hasRouteAccess(routeToCheck)) {
      // Smart fallback: use specified fallback or find first accessible route based on privileges
      let redirectTo = fallbackPath;

      if (!redirectTo) {
        // Use the user's privileges to determine where to redirect
        redirectTo = getFirstAccessibleRoute(user?.privileges);
        console.warn(`PermissionGuard: Using first accessible route from privileges: ${redirectTo}`);
      }

      console.warn(`PermissionGuard: Access denied to ${routeToCheck}, redirecting to ${redirectTo}`);
      router.push(redirectTo);
    } else {
      console.warn(`PermissionGuard: Access granted to ${routeToCheck}`);
    }
  }, [hasRouteAccess, loading, requiredRoute, pathname, router, fallbackPath, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const routeToCheck = requiredRoute || pathname;

  if (!hasRouteAccess(routeToCheck)) {
    return null;
  }

  return <>{children}</>;
};

// HOC version for wrapping page components
export const withPermission = <P extends object>(
  Component: React.ComponentType<P>,
  requiredRoute?: string
) => {
  const PermissionWrappedComponent: React.FC<P> = (props) => {
    return (
      <PermissionGuard requiredRoute={requiredRoute}>
        <Component {...props} />
      </PermissionGuard>
    );
  };

  PermissionWrappedComponent.displayName = `withPermission(${
    Component.displayName || Component.name
  })`;

  return PermissionWrappedComponent;
};
