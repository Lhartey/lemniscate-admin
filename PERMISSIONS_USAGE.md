# Permissions System Usage Guide

This guide explains how to use the permissions system to restrict access to pages and menu items.

## Overview

The permissions system automatically:
- Fetches user permissions on login
- Filters sidebar menu items based on permissions
- Protects routes from unauthorized access
- Intelligently redirects users after login to a page they have access to

Super admins always have full access to all routes.

## How It Works

1. **On Login**: When a user logs in, their role's permissions are fetched and stored in localStorage
2. **Smart Redirect**: After login, if the user doesn't have access to the dashboard ("/"), they are automatically redirected to the first page they have permission to access
3. **Sidebar Filtering**: The sidebar automatically hides menu items the user doesn't have access to
4. **Route Protection**: Pages can be protected using the `PermissionGuard` component

## Smart Login Redirect

The system intelligently determines where to redirect users after login:

- **Super Admins**: Always redirected to the dashboard ("/")
- **Users with Dashboard Access**: Redirected to the dashboard ("/")
- **Users without Dashboard Access**: Redirected to their first accessible route

**Example**: If a user only has access to `/reports/games` and `/users`, they will be redirected to `/reports/games` after login instead of seeing an "Access Denied" page.

## Using Permission Guards on Pages

### Method 1: Component Wrapper (Recommended)

Wrap your page component with the `PermissionGuard`:

```tsx
"use client";

import { PermissionGuard } from "@/components/auth/PermissionGuard";

export default function MyProtectedPage() {
  return (
    <PermissionGuard requiredRoute="/my-route">
      <div>
        {/* Your page content */}
      </div>
    </PermissionGuard>
  );
}
```

### Method 2: HOC (Higher-Order Component)

Use the `withPermission` HOC to wrap your component:

```tsx
"use client";

import { withPermission } from "@/components/auth/PermissionGuard";

function MyProtectedPage() {
  return (
    <div>
      {/* Your page content */}
    </div>
  );
}

export default withPermission(MyProtectedPage, "/my-route");
```

### Auto-Detection (No Route Specified)

If you don't specify a `requiredRoute`, the guard will automatically use the current pathname:

```tsx
<PermissionGuard>
  <div>
    {/* Content is protected by current route */}
  </div>
</PermissionGuard>
```

## Using the Permissions Hook

You can also use the `usePermissions` hook directly in your components:

```tsx
import { usePermissions } from "@/hooks/usePermissions";

export default function MyComponent() {
  const { hasRouteAccess, hasPermission, permissions } = usePermissions();

  if (!hasRouteAccess("/some-route")) {
    return <div>Access Denied</div>;
  }

  return (
    <div>
      {hasPermission("action:create_game") && (
        <button>Create Game</button>
      )}
    </div>
  );
}
```

## Sidebar Menu Filtering

The sidebar automatically filters menu items based on permissions. No additional code is needed!

For super admins, all menu items are visible. For other users, only menu items with routes they have permission to access are shown.

## Creating Permissions

1. Go to **Access Control > Manage Permissions**
2. Click **Create New Permission**
3. Fill in:
   - **Route**: Select the page route from the dropdown
   - **Permission Name**: e.g., `action:view_reports`
   - **Description**: Describe what this permission allows
4. Click **Create Permission**

## Assigning Permissions to Roles

1. Go to **Access Control > Manage Roles**
2. Click **Edit Permissions** on a role
3. Check the permissions you want to assign
4. Click **Update Permissions**

## Example: Protecting the Financial Management Pages

```tsx
// /financial/topup/page.tsx
"use client";

import { PermissionGuard } from "@/components/auth/PermissionGuard";

export default function TopUpWalletPage() {
  return (
    <PermissionGuard requiredRoute="/financial/topup">
      <div>
        {/* Top-up wallet functionality */}
      </div>
    </PermissionGuard>
  );
}
```

## Testing Permissions

1. Create a test role (e.g., "Report Viewer")
2. Assign only specific permissions (e.g., view reports permissions)
3. Create a user with that role
4. Login with that user
5. Verify that:
   - Only permitted menu items appear in the sidebar
   - Direct navigation to unauthorized pages redirects to home
   - The user can access their permitted pages

## Important Notes

- **Super Admin**: Always has full access, bypassing all permission checks
- **Logout**: User permissions are cleared on logout
- **Route Format**: Route paths must match exactly (e.g., `/users`, not `/users/`)
- **Loading State**: Permission checks show a loading spinner during initialization
