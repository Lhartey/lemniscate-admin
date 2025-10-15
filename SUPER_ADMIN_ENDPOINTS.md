# Super Admin Endpoints Documentation

**Lottery Management System - Admin Portal**

**Base API URL:** `https://infinity.nla-fidelity.org/api`

---

## Table of Contents
1. [Dashboard](#1-dashboard)
2. [Game Management](#2-game-management)
3. [User Management](#3-user-management)
4. [Financial Management](#4-financial-management)
5. [Broadcast Messages](#5-broadcast-messages)
6. [APK Management](#6-apk-management)
7. [System Settings](#7-system-settings)
8. [Access Control](#8-access-control)
9. [Reports](#9-reports)

---

## 1. Dashboard

### **Dashboard Page**
**Path:** `/`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/dashboard/active-games-count` | Get count of active games | - |
| GET | `/admin/dashboard/total-users-count` | Get total users count | - |
| GET | `/admin/dashboard/pending-draws-count` | Get pending draws count | - |
| GET | `/admin/dashboard/revenue-this-month` | Get current month revenue | - |
| GET | `/admin/dashboard/total-winnings` | Get total winnings | `start_date`, `end_date` |
| GET | `/admin/dashboard/user-registration-analytics` | Get user registration analytics | `start_date`, `end_date` |
| GET | `/admin/dashboard/revenue-analytics` | Get revenue analytics | `start_date`, `end_date` |
| GET | `/admin/dashboard/game-performance-analytics` | Get game performance analytics | `limit` |
| GET | `/admin/dashboard/recent-activities` | Get recent admin activities | `limit` |
| GET | `/admin/users?role=retailer&limit=100` | Get all retailers (for map) | `limit` |

---

## 2. Game Management

### 2.1 Templates

#### **Templates List Page**
**Path:** `/games/templates`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/templates/` | List all game templates | - |
| DELETE | `/admin/templates/{templateId}` | Delete a specific template | `templateId` |

---

#### **Create Template Page**
**Path:** `/games/templates/create`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| POST | `/admin/templates/` | Create a new game template | Body: template data (JSON) |
| POST | `/admin/templates/{templateId}/upload-image` | Upload template image | `templateId`, Body: FormData with image |

---

#### **Edit Template Page**
**Path:** `/games/templates/edit/{id}`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/templates/{templateId}` | Get template details | `templateId` |
| PUT | `/admin/templates/{templateId}` | Update template | `templateId`, Body: template data |
| POST | `/admin/templates/{templateId}/upload-image` | Upload/update template image | `templateId`, Body: FormData with image |

---

### 2.2 Game Configurations

#### **Game Configurations List Page**
**Path:** `/game-configurations`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/game-configurations/` | List all game configurations | - |
| POST | `/admin/game-configurations/{configId}/launch` | Launch game from configuration | `configId`, Body: `{ end_time, draw_id }` |
| DELETE | `/admin/game-configurations/{configId}` | Delete configuration | `configId` |

---

#### **Create Game Configuration Page**
**Path:** `/game-configurations/create`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/templates/` | List templates (for selection) | - |
| POST | `/admin/game-configurations/` | Create game configuration | Body: configuration data |
| POST | `/admin/game-configurations/{configId}/upload-image` | Upload configuration image | `configId`, Body: FormData with image |

---

### 2.3 View Games Closing Time

#### **Manage Games Page**
**Path:** `/games/manage`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/games/` | List all games | `is_active` (optional) |
| GET | `/admin/game-configurations/` | List configurations | - |
| POST | `/admin/game-configurations/{configId}/launch` | Launch game from configuration | `configId`, Body: `{ end_time, draw_id }` |
| PUT | `/admin/games/{gameId}` | Update game (toggle active status) | `gameId`, Body: `{ is_active }` |
| DELETE | `/admin/games/{gameId}` | Delete game | `gameId` |

---

### 2.4 Enter Winning Numbers

#### **Winning Numbers Entry Page**
**Path:** `/draws/winning-numbers`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/games/active` | Get all active games | - |
| GET | `/admin/games/{gameId}/winning-numbers-status` | Check if winning numbers already entered | `gameId` |
| POST | `/admin/games/{gameId}/winning-numbers/` | Submit winning numbers | `gameId`, Body: `{ winning_numbers: [1, 2, 3, 4, 5] }` |

---

## 3. User Management

### 3.1 All Users

#### **All Users Page**
**Path:** `/users`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/users` | List all users with filters | `role`, `is_active`, `is_banned`, `limit`, `offset`, `skip`, `include_deleted` |
| POST | `/admin/users/{userId}/ban` | Ban a user | `userId` |
| POST | `/admin/users/{userId}/unban` | Unban a user | `userId` |
| PUT | `/admin/users/{userId}/status` | Activate/deactivate user | `userId`, Body: `{ is_active }` |
| GET | `/admin/users/{userId}` | Get user details | `userId` |

**Query Parameters Examples:**
- Get all retailers: `?role=retailer`
- Get active users only: `?is_active=true`
- Get banned users: `?is_banned=true`
- Pagination: `?skip=0&limit=50`

---

### 3.2 Pending Approvals

#### **Pending Approval Page**
**Path:** `/users/pending-approval`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/unapproved-users` | Get list of unapproved users | `skip`, `limit` |
| POST | `/admin/users/{userId}/approve` | Approve a user | `userId` |
| POST | `/admin/users/{userId}/reject` | Reject a user | `userId` |

---

### 3.3 Create System Users

#### **Create Admin Page**
**Path:** `/users/create-admin`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/super-admin/access-control/roles` | Get available roles | - |
| POST | `/super-admin/users?role_name={role_name}` | Create system user | Query: `role_name`, Body: user data |

---

### 3.4 LMC Management

#### **LMC Management Page**
**Path:** `/users/lmc`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/users?role=lmc` | Get all LMCs | - |
| GET | `/admin/users?role=retailer` | Get all retailers | - |
| POST | `/auth/signup/lmc` | Create new LMC | Body: LMC data |
| POST | `/admin/lmc/{lmcProfileId}/retailers` | Create retailer for LMC | `lmcProfileId`, Body: retailer data |
| POST | `/admin/users/{userId}/wallet/topup` | Top-up LMC/Retailer wallet | `userId`, Body: `{ amount }` |

---

## 4. Financial Management

### 4.1 Top-Up Wallet

#### **Top-Up Wallet Page**
**Path:** `/financial/topup`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/users?limit=1000` | Get all users for selection | `limit` |
| POST | `/admin/users/{userId}/wallet/topup` | Top-up user wallet | `userId`, Body: `{ amount, description }` |

---

### 4.2 Commission Payouts

#### **Commission Payouts Page**
**Path:** `/financial/payouts`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| POST | `/admin/commissions/trigger-payout-job` | Trigger commission payout processing | - |
| GET | `/admin/reports/lmc-commissions` | Get LMC commission payouts report | `skip`, `limit`, `start_date`, `end_date`, `export_csv`, `export_xlsx` |

**Query Parameters for Report:**
- Pagination: `skip=0&limit=50`
- Date range: `start_date=2024-01-01&end_date=2024-12-31`
- Export: `export_csv=true` or `export_xlsx=true`

---

## 5. Broadcast Messages

### 5.1 Send Broadcast

#### **Send Broadcast Page**
**Path:** `/broadcasts/send`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| POST | `/super-admin/broadcasts` | Send broadcast message | Body: broadcast data (target_role: 'lmc', 'retailer', 'all') |

---

### 5.2 View Messages

#### **View Broadcasts Page**
**Path:** `/broadcasts/view`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/super-admin/broadcasts` | Get all broadcast messages | `target_role`, `start_date`, `end_date`, `skip`, `limit` |

**Query Parameters:**
- Filter by role: `target_role=lmc`
- Date range: `start_date=2024-01-01&end_date=2024-12-31`
- Pagination: `skip=0&limit=50`

---

## 6. APK Management

### 6.1 Manage APKs

#### **APK Management Page**
**Path:** `/apk-management`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/pos-apks/` | List all APK versions | `skip`, `limit` |
| POST | `/admin/pos-apks/{versionId}/set-active` | Set APK version as active | `versionId` |
| DELETE | `/admin/pos-apks/{versionId}` | Delete APK version | `versionId` |

---

### 6.2 Upload New APK

#### **Upload APK Page**
**Path:** `/apk-management/upload`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| POST | `/admin/pos-apks/upload` | Upload new APK file | Body: FormData (file, version_name, version_code, release_notes, is_active) |

---

## 7. System Settings

### **System Settings Page**
**Path:** `/system-settings`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/super-admin/system-settings` | Get current system settings | - |
| PUT | `/super-admin/system-settings` | Update system settings | Body: settings data |

---

## 8. Access Control

### 8.1 Manage Roles

#### **Roles Management Page**
**Path:** `/access-control/roles`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/super-admin/access-control/roles` | List all roles | - |
| GET | `/super-admin/access-control/permissions` | List all permissions | - |
| POST | `/super-admin/access-control/roles` | Create new role | Body: `{ name, description }` |
| PUT | `/super-admin/access-control/roles/{roleId}/permissions` | Update role permissions | `roleId`, Body: `{ permission_ids: [] }` |
| DELETE | `/super-admin/access-control/roles/{roleId}` | Delete role | `roleId` |

---

### 8.2 Manage Permissions

#### **Permissions Management Page**
**Path:** `/access-control/permissions`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/super-admin/access-control/permissions` | List all permissions | - |
| GET | `/super-admin/access-control/actions` | Get all securable API actions | - |
| POST | `/super-admin/access-control/permissions` | Create new permission | Body: permission data |

---

## 9. Reports

### 9.1 Live Game Sales Report

#### **Live Game Sales Page**
**Path:** `/reports/live-game-sales-report`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/reports/live-game-sales` | Get real-time game sales data | `skip`, `limit` |

---

### 9.2 Detailed Draw Accounting

#### **Detailed Draw Accounting Page**
**Path:** `/reports/detailed-draw-accounting`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/game-configurations/` | List configurations (for filter) | - |
| GET | `/admin/reports/detailed-draw-accounting` | Get detailed draw accounting | `skip`, `limit`, `template_id`, `date`, `closing_date`, `export_csv` |

**Query Parameters:**
- Filter by template: `template_id=1`
- Filter by date: `date=2024-01-15`
- Filter by closing date: `closing_date=2024-01-15`
- Export: `export_csv=true`
- Pagination: `skip=0&limit=50`

---

### 9.3 Active Retailers

#### **Active Retailers Page**
**Path:** `/reports/active-retailers`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/reports/active-retailers` | Get active retailers report | `skip`, `limit`, `export_csv`, `export_xlsx` |

**Query Parameters:**
- Pagination: `skip=0&limit=50`
- Export CSV: `export_csv=true`
- Export Excel: `export_xlsx=true`

---

### 9.4 Game Statistics

#### **Game Statistics Page**
**Path:** `/reports/games`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/admin/reports/games/{gameId}/statistics` | Get detailed game statistics | `gameId` |

---

### 9.5 Winning Numbers

#### **Winning Numbers Report Page**
**Path:** `/reports/winning-numbers`

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/api/public/game-configurations` | Get game configurations | `skip`, `limit` |
| GET | `/api/public/result` | Get winning numbers results | `template_id`, `date` |

**Query Parameters:**
- Filter by template: `template_id=1`
- Filter by date: `date=2024-01-15`

---

## Authentication

All endpoints (except public endpoints) require authentication using Bearer token:

```
Authorization: Bearer {access_token}
```

### Token Management

**Endpoints:**

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| POST | `/auth/login` | Login and get access token | Body: `{ email, password }` |
| POST | `/auth/refresh` | Refresh access token | Body: `{ refresh_token }` |
| POST | `/auth/logout` | Logout and invalidate tokens | - |

---

## HTTP Status Codes

- **200 OK** - Request successful
- **201 Created** - Resource created successfully
- **400 Bad Request** - Invalid request parameters
- **401 Unauthorized** - Authentication required or token expired
- **403 Forbidden** - Insufficient permissions
- **404 Not Found** - Resource not found
- **422 Unprocessable Entity** - Validation error
- **500 Internal Server Error** - Server error

---

## Notes

1. **Pagination**: Most list endpoints support `skip` and `limit` parameters
2. **Filtering**: Report endpoints support date ranges and role filters
3. **Export**: Report endpoints support CSV and Excel export formats
4. **File Uploads**: Use `multipart/form-data` content type
5. **Token Refresh**: System automatically refreshes tokens on 401 errors
6. **Permissions**: Access to endpoints is controlled by role-based permissions

---

**Document Version:** 1.0
**Last Updated:** 2025-10-15
**Base URL:** `https://infinity.nla-fidelity.org/api`
