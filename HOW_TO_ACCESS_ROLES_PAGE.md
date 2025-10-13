# How to Access the Roles Management Page

## ✅ THE MENU IS NOW ADDED!

The **Access Control** menu item has been successfully added to your sidebar navigation.

---

## 📍 Where to Find It in the Menu

### Super Admin Menu (Only visible to super_admin role)

Look for the menu item in this order:

```
Dashboard
├─ Game Management
│  ├─ Templates
│  ├─ Games
│  ├─ View Games Closing Time
│  └─ Enter Winning Numbers
│
├─ User Management
│  ├─ All Users
│  ├─ Pending Approvals
│  ├─ Create System Users
│  └─ LMC Management
│
├─ Financial Management
│  ├─ Top-Up Wallet
│  └─ Commission Payouts
│
├─ Broadcast Messages
│  ├─ Send Broadcast
│  └─ View Messages
│
├─ APK Management
│  ├─ Manage APKs
│  └─ Upload New APK
│
├─ System Settings
│
├─ Access Control  ← 🎯 HERE IT IS!
│  └─ Manage Roles  ← Click this!
│
└─ Reports
   ├─ Live Game Sales Report
   ├─ Detailed Draw Accounting
   ├─ Active Retailers
   └─ Game Statistics
```

---

## 🚀 Step-by-Step Access Instructions

### Step 1: Start Your Server
```bash
npm run dev
```

### Step 2: Login as Super Admin
- Make sure you're logged in with a **super_admin** account
- Regular admins **will NOT** see this menu item

### Step 3: Find the Menu
- Look at the **left sidebar**
- Scroll down if needed
- Find **"Access Control"** (it's between "System Settings" and "Reports")

### Step 4: Click to Access
- Click on **"Access Control"** to expand the menu
- Click on **"Manage Roles"** to open the page

---

## 🎨 Visual Location

The menu appears in the sidebar with this icon:
```
👤 Access Control
```

**Position:**
- Below "System Settings" ⚙️
- Above "Reports" 📊

---

## 🔐 Access Restrictions

### Who Can See It?
- ✅ **Super Admin** - Can see and access
- ❌ **Regular Admin** - Cannot see this menu item
- ❌ **Other roles** - Cannot see this menu item

### Why?
The access control endpoints are restricted to `/super-admin/` routes, so only super admins should manage roles and permissions.

---

## ✨ What You'll See on the Page

When you click "Manage Roles", you'll land on a page with:

1. **Header Section**
   - Title: "Role Management"
   - "Create New Role" button (top right)

2. **Roles Grid**
   - All roles displayed as cards
   - Each card shows:
     - Role name
     - Description
     - Number of permissions
     - List of assigned permissions
     - "Edit Permissions" button
     - "Delete" button

3. **Action Modals**
   - Create Role modal (with permission checkboxes)
   - Edit Permissions modal
   - Delete confirmation modal

---

## 🐛 Troubleshooting

### I don't see "Access Control" in the menu

**Possible Reasons:**

1. **Not logged in as Super Admin**
   - Solution: Login with a super admin account
   - Check your role in the user profile

2. **Cache Issue**
   - Solution: Hard refresh your browser (Ctrl+Shift+R or Cmd+Shift+R)
   - Or clear browser cache

3. **Code not updated**
   - Solution: Make sure you pulled the latest changes
   - Restart your development server

4. **Still on old branch**
   - Solution: Pull latest changes from your repository
   - Check `src/layout/AppSidebar.tsx` has the Access Control menu

---

## 📱 Mobile Access

On mobile devices:
1. Tap the **hamburger menu** (☰) in the top left
2. The sidebar will slide out
3. Find and tap **"Access Control"**
4. Tap **"Manage Roles"**

---

## 🎯 Quick Test

To verify everything is working:

1. **Start server:** `npm run dev`
2. **Login** as super admin
3. **Look at sidebar** - Do you see "Access Control"? ✅
4. **Click "Access Control"** - Does it expand? ✅
5. **Click "Manage Roles"** - Does the page load? ✅

If all 5 steps work, **you're all set!** 🎉

---

## 📞 Need Help?

If you're still having trouble:
- Check the browser console for errors (F12)
- Verify `NEXT_PUBLIC_API_URL` is set correctly in `.env`
- Make sure the backend API is running
- Check that your super admin account is properly configured

---

## ✅ Summary

**Menu Location:** Sidebar → Access Control → Manage Roles

**URL:** `/access-control/roles`

**File:** `src/app/(admin)/access-control/roles/page.tsx`

**Sidebar Config:** `src/layout/AppSidebar.tsx` (line 113-123)

**Access:** Super Admin Only

**Status:** ✅ Ready to Use

---

**Everything is set up and ready to go!** 🚀

Just look for **"Access Control"** in your sidebar menu!
