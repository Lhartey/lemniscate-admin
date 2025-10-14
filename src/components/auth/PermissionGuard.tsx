"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { usePermissions } from "@/hooks/usePermissions";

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
  const { hasRouteAccess, loading, permissions } = usePermissions();

  useEffect(() => {
    if (loading) return;

    const routeToCheck = requiredRoute || pathname;

    console.log(`PermissionGuard checking route: ${routeToCheck}`);

    if (!hasRouteAccess(routeToCheck)) {
      // Smart fallback: if no fallbackPath specified, find first accessible route
      let redirectTo = fallbackPath;

      if (!redirectTo) {
        const firstAccessibleRoute = permissions.find(p => p.route && p.route !== routeToCheck);
        if (firstAccessibleRoute?.route) {
          redirectTo = firstAccessibleRoute.route;
          console.log(`PermissionGuard: Using first accessible route as fallback: ${redirectTo}`);
        } else {
          redirectTo = "/"; // Default fallback
          console.log(`PermissionGuard: No accessible routes found, using default fallback: ${redirectTo}`);
        }
      }

      console.log(`PermissionGuard: Access denied to ${routeToCheck}, redirecting to ${redirectTo}`);
      router.push(redirectTo);
    } else {
      console.log(`PermissionGuard: Access granted to ${routeToCheck}`);
    }
  }, [hasRouteAccess, loading, requiredRoute, pathname, router, fallbackPath, permissions]);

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
