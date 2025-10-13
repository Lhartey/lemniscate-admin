# Access Control API Implementation

This document describes the implementation of the Access Control API endpoints for managing roles and permissions in the lottery admin application.

## API Endpoints Implemented

### 1. List All Roles
**GET** `/api/super-admin/access-control/roles`

Lists all roles in the system with their assigned permissions.

```typescript
import { accessControlAPI } from '@/lib/api';

// Usage
const roles = await accessControlAPI.listRoles();
```

**Response:**
```typescript
[
  {
    "id": 0,
    "name": "string",
    "description": "string",
    "permissions": []
  }
]
```

---

### 2. Create a New Role
**POST** `/api/super-admin/access-control/roles`

Creates a new user role.

```typescript
import { accessControlAPI, CreateRolePayload } from '@/lib/api';

// Usage
const payload: CreateRolePayload = {
  name: "moderator",
  description: "Moderator role with limited permissions",
  permissions: ["view_users", "view_reports"]
};

const newRole = await accessControlAPI.createRole(payload);
```

**Request Body:**
```typescript
{
  "name": "string",
  "description": "string",
  "permissions": []
}
```

**Response:**
```typescript
{
  "id": 0,
  "name": "string",
  "description": "string",
  "permissions": []
}
```

---

### 3. Delete a Role
**DELETE** `/api/super-admin/access-control/roles/{role_id}`

Deletes a role. This will fail if the role is currently assigned to any users.

```typescript
import { accessControlAPI } from '@/lib/api';

// Usage
await accessControlAPI.deleteRole(roleId);
```

**Parameters:**
- `role_id` (integer, path): The ID of the role to delete

**Response:** `204 No Content`

---

### 4. List All Available Permissions
**GET** `/api/super-admin/access-control/permissions`

Retrieves a list of all defined permissions in the system.

```typescript
import { accessControlAPI } from '@/lib/api';

// Usage
const permissions = await accessControlAPI.listPermissions();
```

**Response:**
```typescript
[
  {
    "id": 0,
    "name": "string",
    "description": "string"
  }
]
```

---

### 5. Update Permissions for a Role
**PUT** `/api/super-admin/access-control/roles/{role_id}/permissions`

Sets the complete list of permissions for a specific role. Any permissions the role currently has that are not in the request list will be removed.

```typescript
import { accessControlAPI, UpdateRolePermissionsPayload } from '@/lib/api';

// Usage
const payload: UpdateRolePermissionsPayload = {
  permission_names: ["view_users", "edit_users", "view_reports"]
};

const updatedRole = await accessControlAPI.updateRolePermissions(roleId, payload);
```

**Parameters:**
- `role_id` (integer, path): The ID of the role to update

**Request Body:**
```typescript
{
  "permission_names": [
    "string"
  ]
}
```

**Response:**
```typescript
{
  "id": 0,
  "name": "string",
  "description": "string",
  "permissions": []
}
```

---

## TypeScript Types

All necessary TypeScript types have been added to `/src/lib/api.ts`:

```typescript
// Permission type
export interface Permission {
  id: number;
  name: string;
  description: string;
}

// Role type
export interface Role {
  id: number;
  name: string;
  description: string;
  permissions: string[];
}

// Payload for creating a new role
export interface CreateRolePayload {
  name: string;
  description: string;
  permissions: string[];
}

// Payload for updating role permissions
export interface UpdateRolePermissionsPayload {
  permission_names: string[];
}
```

---

## Complete Example: Role Management Component

Here's a complete example of how to use these APIs in a React component:

```typescript
"use client";
import React, { useState, useEffect } from 'react';
import { accessControlAPI, Role, Permission, handleAPIError } from '@/lib/api';

export default function RoleManagement() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load roles and permissions
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [rolesData, permissionsData] = await Promise.all([
        accessControlAPI.listRoles(),
        accessControlAPI.listPermissions()
      ]);
      setRoles(rolesData);
      setPermissions(permissionsData);
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  };

  // Create a new role
  const handleCreateRole = async () => {
    try {
      const newRole = await accessControlAPI.createRole({
        name: "moderator",
        description: "Moderator with limited permissions",
        permissions: ["view_users"]
      });
      setRoles([...roles, newRole]);
    } catch (err) {
      setError(handleAPIError(err));
    }
  };

  // Update role permissions
  const handleUpdatePermissions = async (roleId: number) => {
    try {
      const updatedRole = await accessControlAPI.updateRolePermissions(roleId, {
        permission_names: ["view_users", "edit_users"]
      });
      setRoles(roles.map(r => r.id === roleId ? updatedRole : r));
    } catch (err) {
      setError(handleAPIError(err));
    }
  };

  // Delete a role
  const handleDeleteRole = async (roleId: number) => {
    try {
      await accessControlAPI.deleteRole(roleId);
      setRoles(roles.filter(r => r.id !== roleId));
    } catch (err) {
      setError(handleAPIError(err));
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div>
      <h1>Role Management</h1>

      <div>
        <h2>Roles</h2>
        {roles.map(role => (
          <div key={role.id}>
            <h3>{role.name}</h3>
            <p>{role.description}</p>
            <p>Permissions: {role.permissions.join(', ')}</p>
            <button onClick={() => handleUpdatePermissions(role.id)}>
              Update Permissions
            </button>
            <button onClick={() => handleDeleteRole(role.id)}>
              Delete Role
            </button>
          </div>
        ))}
        <button onClick={handleCreateRole}>Create New Role</button>
      </div>

      <div>
        <h2>Available Permissions</h2>
        {permissions.map(permission => (
          <div key={permission.id}>
            <strong>{permission.name}</strong>: {permission.description}
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## Error Handling

All API functions use the existing `handleAPIError` utility for consistent error handling:

```typescript
import { accessControlAPI, handleAPIError } from '@/lib/api';

try {
  const roles = await accessControlAPI.listRoles();
  // Handle success
} catch (err) {
  const errorMessage = handleAPIError(err);
  console.error('Failed to load roles:', errorMessage);
  // Handle error
}
```

---

## Notes

1. **Backend Integration**: These API functions are configured to call the backend API at the base URL specified in `NEXT_PUBLIC_API_URL` environment variable (default: `https://infinity.nla-fidelity.org/api`).

2. **Authentication**: All requests automatically include the authentication token from localStorage via the axios interceptor.

3. **Super Admin Only**: All access control endpoints are prefixed with `/super-admin/` indicating they require super admin privileges.

4. **Role Deletion**: The delete role endpoint will fail if the role is assigned to any users. You should handle this case in your UI by either reassigning users first or displaying an appropriate error message.

5. **Permission Updates**: When updating role permissions, the entire permission list must be provided. Permissions not in the list will be removed from the role.

---

## Integration Checklist

- [x] TypeScript types added to `src/lib/api.ts`
- [x] API functions added to `src/lib/api.ts`
- [x] All endpoints properly typed
- [x] Error handling configured
- [x] Authentication handled via axios interceptor
- [x] Documentation created
- [x] UI page created at `src/app/(admin)/access-control/roles/page.tsx`

## UI Implementation

A complete role management page has been created at:

**`src/app/(admin)/access-control/roles/page.tsx`**

### Features Included:

- ✅ List all roles with their permissions
- ✅ Create new roles with permission selection
- ✅ Edit role permissions
- ✅ Delete roles with confirmation dialog
- ✅ View all available permissions
- ✅ Real-time data fetching and updates
- ✅ Loading states and error handling
- ✅ Success notifications
- ✅ Responsive design with Tailwind CSS
- ✅ Dark mode support
- ✅ Form validation
- ✅ Modal dialogs for all operations

### Accessing the Page:

Navigate to: **`/access-control/roles`** in your browser

The page will be accessible to super admins (as all endpoints are prefixed with `/super-admin/`)
