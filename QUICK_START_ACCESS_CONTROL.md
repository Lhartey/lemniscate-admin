# Quick Start: Access Control Implementation

## What Was Implemented?

A complete Role-Based Access Control (RBAC) system for managing user roles and permissions in your lottery admin application.

## 📍 Where to Find It?

### Admin Page (UI)
**Location:** `/access-control/roles`

**File:** `src/app/(admin)/access-control/roles/page.tsx`

This is a fully functional page where super admins can:
- View all roles
- Create new roles
- Edit role permissions
- Delete roles

### API Functions
**File:** `src/lib/api.ts`

Added the `accessControlAPI` object with these methods:
```typescript
accessControlAPI.listRoles()
accessControlAPI.createRole(payload)
accessControlAPI.deleteRole(roleId)
accessControlAPI.listPermissions()
accessControlAPI.updateRolePermissions(roleId, payload)
```

## 🚀 How to Use It

### 1. Access the Page

**Option A: Via Sidebar Menu (Recommended)**
1. Start your development server: `npm run dev`
2. Login as a super admin
3. In the sidebar menu, find "Access Control"
4. Click "Manage Roles"

**Option B: Direct URL**
1. Start your development server: `npm run dev`
2. Login as a super admin
3. Navigate to: `http://localhost:3000/access-control/roles`

**Note:** The "Access Control" menu is only visible to **Super Admins**. Regular admins will not see this option.

### 2. Create a Role
1. Click "Create New Role" button
2. Enter role name (e.g., "moderator")
3. Enter description
4. Select permissions from the checklist
5. Click "Create Role"

### 3. Edit Role Permissions
1. Find the role card in the list
2. Click "Edit Permissions"
3. Check/uncheck permissions as needed
4. Click "Update Permissions"

### 4. Delete a Role
1. Find the role card in the list
2. Click "Delete"
3. Confirm the deletion

## 🔧 API Endpoints (Backend)

The page calls these backend endpoints:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/super-admin/access-control/roles` | List all roles |
| POST | `/api/super-admin/access-control/roles` | Create new role |
| DELETE | `/api/super-admin/access-control/roles/{role_id}` | Delete a role |
| GET | `/api/super-admin/access-control/permissions` | List all permissions |
| PUT | `/api/super-admin/access-control/roles/{role_id}/permissions` | Update role permissions |

## 💻 Code Examples

### Use in Another Component

```typescript
import { accessControlAPI, handleAPIError } from '@/lib/api';

// List all roles
const roles = await accessControlAPI.listRoles();

// Create a role
const newRole = await accessControlAPI.createRole({
  name: "content_moderator",
  description: "Can moderate content",
  permissions: ["view_content", "edit_content"]
});

// Update permissions
await accessControlAPI.updateRolePermissions(roleId, {
  permission_names: ["view_content", "edit_content", "delete_content"]
});

// Delete a role
await accessControlAPI.deleteRole(roleId);

// Get all available permissions
const permissions = await accessControlAPI.listPermissions();
```

## 📋 Features

✅ **List Roles** - View all roles with their permissions
✅ **Create Roles** - Add new roles with custom permissions
✅ **Edit Permissions** - Modify which permissions a role has
✅ **Delete Roles** - Remove roles (if not assigned to users)
✅ **View Permissions** - See all available system permissions
✅ **Responsive Design** - Works on all screen sizes
✅ **Dark Mode** - Automatically adapts to theme
✅ **Error Handling** - Clear error messages
✅ **Success Feedback** - Confirmation messages for actions
✅ **Loading States** - Smooth loading indicators

## 🎨 UI Components

The page uses:
- Modal dialogs for create/edit/delete operations
- Checkbox lists for permission selection
- Card layout for displaying roles
- Badge indicators for permission counts
- Toast notifications for feedback

## 🔐 Security Notes

1. **Super Admin Only**: All endpoints require super admin privileges
2. **Authentication**: Automatically includes auth tokens via axios interceptor
3. **Role Protection**: Cannot delete roles assigned to users (backend validation)
4. **System Roles**: Be careful deleting default roles (super_admin, admin, etc.)

## 🐛 Troubleshooting

### Error: "Failed to fetch roles"
- Check if backend API is running
- Verify `NEXT_PUBLIC_API_URL` in your `.env` file
- Ensure you're logged in as a super admin

### Error: "Cannot delete role"
- The role is assigned to users
- Reassign users to different roles first
- Then retry deletion

### Permissions not showing
- Check backend API response
- Ensure permissions endpoint returns data
- Check browser console for errors

## 📚 Documentation

For detailed API documentation, see:
- `ACCESS_CONTROL_IMPLEMENTATION.md` - Complete technical documentation
- `src/lib/api.ts` - TypeScript types and API functions
- `src/app/(admin)/access-control/roles/page.tsx` - Full UI implementation

## 🎯 Next Steps

To integrate role-based access control further:

1. **Add Navigation Menu Item**
   - Add link to `/access-control/roles` in your sidebar
   - Restrict visibility to super admins only

2. **Implement Role Assignment**
   - Update user management pages
   - Add role selection when creating/editing users

3. **Add Permission Checks**
   - Use roles and permissions in your components
   - Implement guards/middleware for route protection

4. **Create More Granular Permissions**
   - Define specific permissions for your features
   - Update backend to enforce these permissions

## ✅ Testing Checklist

Before deploying:
- [ ] Can list all roles
- [ ] Can create a new role
- [ ] Can edit role permissions
- [ ] Can delete a role (not assigned to users)
- [ ] Error shown when deleting role assigned to users
- [ ] Loading states work correctly
- [ ] Success messages appear
- [ ] Error messages are clear
- [ ] Dark mode works properly
- [ ] Responsive on mobile devices
- [ ] All modals can be closed
- [ ] Form validation works

---

**Implementation Date:** October 2025
**Status:** ✅ Complete and ready to use
