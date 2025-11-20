# Lottery Admin Application - User Manual

## Table of Contents

1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [Dashboard](#dashboard)
4. [Game Management](#game-management)
5. [User Management](#user-management)
6. [Financial Management](#financial-management)
7. [Broadcast Messages](#broadcast-messages)
8. [Reports](#reports)
9. [APK Management](#apk-management)
10. [Access Control](#access-control)
11. [System Settings](#system-settings)
12. [FAQs & Troubleshooting](#faqs--troubleshooting)

---

## Introduction

### About the Application

The **Lottery Admin Application** is a comprehensive administrative dashboard for managing the Infinity Lottery system. It provides a centralized platform for administrators to manage games, users, financial operations, reports, and system configurations.

### Who is this manual for?

This manual is designed for:
- System Administrators
- Super Admins
- LMC (Lottery Marketing Company) Managers
- Support Staff
- Anyone with administrative access to the lottery system

### Key Features

- Real-time game and sales monitoring
- Comprehensive user management
- Financial operations and reporting
- Broadcast messaging system
- Advanced analytics and reporting
- Role-based access control
- Mobile-responsive design

### User Roles

The system supports five user roles:

1. **Super Admin** - Full system access
2. **Admin** - Administrative privileges
3. **LMC** - Manages retailers and sales
4. **Retailer** - Sells lottery tickets
5. **Support** - Provides customer support

---

## Getting Started

### Logging In

1. Navigate to the application URL in your web browser
2. You will be redirected to the Sign In page
3. Enter your **Email or Username**
4. Enter your **Password**
5. Click the **Sign In** button

**Note:** If your credentials are incorrect, you'll see an error message. Contact your system administrator if you've forgotten your password.

### First Login

On your first login:
- You'll be redirected to the first page you have access to based on your privileges
- The sidebar menu will display only the sections you have permission to access
- Your user profile will appear in the top-right corner

### Navigation

**Sidebar Menu:**
- The left sidebar contains all available menu items based on your permissions
- Click on any menu item to navigate to that section
- Menu items are grouped into categories (e.g., Game Management, Reports)
- Hover over icons to see full menu labels
- Click the hamburger icon (☰) on mobile to open/close the sidebar

**Top Navigation Bar:**
- User profile and logout option in the top-right
- Breadcrumb navigation showing your current location
- Notifications (if available)

### Understanding Your Dashboard

After logging in, you'll see your personalized dashboard with:
- Key metrics relevant to your role
- Recent activity
- Quick access to common tasks
- Analytics charts and graphs

---

## Dashboard

**URL:** `/`
**Required Privilege:** `dashboard_page`

### Overview

The Dashboard is the central hub of the application, providing a comprehensive overview of system activity, key metrics, and analytics.

### Key Metrics

At the top of the dashboard, you'll find four key statistics cards:

1. **Active Games** - Number of currently active lottery games
2. **Total Users** - Total registered users in the system
3. **Pending Draws** - Number of draws awaiting processing
4. **Revenue** - Total revenue generated
5. **Total Winnings** - Total prize money paid out

### Date Range Filtering

**Located at:** Top of the dashboard

**How to use:**
1. Click on the date range selector
2. Choose from preset options:
   - Last 7 Days
   - Last 30 Days
   - Last 90 Days
3. Or select a custom date range
4. Click **Apply** to update all dashboard metrics

### User Registration Analytics

**Chart Type:** Line/Area Chart

Shows the trend of new user registrations over your selected time period. Use this to:
- Monitor user growth
- Identify registration patterns
- Track marketing campaign effectiveness

### Revenue Trend Analytics

**Chart Type:** Line Chart

Displays revenue trends over time, helping you:
- Track financial performance
- Identify peak revenue periods
- Compare revenue across different time ranges

### Retailer Location Map

**Interactive Map Feature**

Displays the geographical distribution of active retailers.

**How to use:**
- View retailer locations as markers on the map
- Click on a marker to see retailer details
- Zoom in/out to focus on specific regions
- Use the map to identify underserved areas

### Top Performing Games

**Table Display**

Shows games ranked by revenue generation.

**Columns:**
- Game Name
- Total Sales
- Number of Draws
- Revenue
- Win Percentage

Use this to identify which games are most popular and profitable.

### Recent Activity Log

Displays the latest system activities, including:
- New user registrations
- Game launches
- Draw completions
- Major transactions

**Activity Icons:**
- User icon: User-related activities
- Game icon: Game-related activities
- Money icon: Financial transactions

---

## Game Management

Game Management encompasses all functionality related to creating, configuring, and managing lottery games.

---

### 4.1 Game Templates

**URL:** `/games/templates`
**Required Privilege:** `games_templates`

#### Overview

Game Templates are reusable blueprints for creating lottery games. They define the structure, rules, and prize configurations for different game types.

#### Viewing Game Templates

1. Navigate to **Game Management > Game Templates** from the sidebar
2. You'll see a list of all available game templates
3. Use the search bar to find specific templates
4. Filter by status (Active/Inactive)

#### Template List Columns

- **Template Name** - Identifier for the template
- **Game Type** - Type of lottery game (e.g., 5/90, 6/49)
- **Prize Structure** - How prizes are distributed
- **Status** - Active or Inactive
- **Actions** - Edit, View, Delete buttons

---

### 4.2 Create Game Template

**URL:** `/games/templates/create`
**Required Privilege:** `games_templates_create`

#### How to Create a New Template

1. Navigate to **Game Management > Game Templates**
2. Click the **Create New Template** button
3. Fill in the following required fields:

**Basic Information:**
- **Template Name** - Unique identifier for the template
- **Game Type** - Select from dropdown (e.g., 5/90, 6/49, Lotto)
- **Description** - Brief description of the game

**Game Rules:**
- **Number Pool** - Range of numbers available (e.g., 1-90)
- **Numbers to Pick** - How many numbers players select
- **Minimum Stake** - Minimum bet amount
- **Maximum Stake** - Maximum bet amount

**Prize Configuration:**
- **Prize Tiers** - Define different winning tiers
- **Prize Percentages** - Allocation of prize pool to each tier
- **Jackpot Configuration** - Set jackpot rules if applicable

4. Click **Save Template** to create
5. You'll see a success message and be redirected to the template list

---

### 4.3 Edit Game Template

**URL:** `/games/templates/edit/[id]`
**Required Privilege:** `games_templates_edit_id`

#### How to Edit an Existing Template

1. Navigate to **Game Management > Game Templates**
2. Find the template you want to edit
3. Click the **Edit** button (pencil icon)
4. Modify the desired fields
5. Click **Update Template**
6. Confirm your changes in the confirmation dialog

**Warning:** Editing a template affects all future games created from it, but does not affect existing active games.

---

### 4.4 Game Configurations

**URL:** `/game-configurations`
**Required Privilege:** `game-configurations`

#### Overview

Game Configurations are specific instances of games created from templates. Each configuration represents a scheduled or active lottery game.

#### Viewing Game Configurations

1. Navigate to **Game Management > Game Configurations**
2. View all configured games in the list
3. Use filters to find specific games:
   - Filter by status (Active, Scheduled, Completed)
   - Filter by template
   - Search by game name

#### Configuration Details

Each configuration shows:
- **Game Name** - Specific name for this game instance
- **Template Used** - Source template
- **Start Date/Time** - When the game opens for betting
- **End Date/Time** - When betting closes
- **Draw Date/Time** - When winning numbers are drawn
- **Status** - Current game state
- **Total Stakes** - Amount bet on this game
- **Number of Tickets** - Tickets sold

---

### 4.5 Create Game Configuration

**URL:** `/game-configurations/create`
**Required Privilege:** `game-configurations_create`

#### How to Launch a New Game

1. Navigate to **Game Management > Game Configurations**
2. Click **Create New Game**
3. Complete the form:

**Step 1: Select Template**
- Choose a game template from the dropdown
- Preview template details

**Step 2: Game Details**
- **Game Name** - Unique name for this game instance
- **Game Code** - System-generated or custom code
- **Description** - Optional game description

**Step 3: Schedule**
- **Start Date & Time** - When betting opens
- **Close Date & Time** - When betting closes
- **Draw Date & Time** - When winners are determined

**Step 4: Configuration**
- **Minimum Stake** - Override template if needed
- **Maximum Stake** - Override template if needed
- **Max Tickets per User** - Limit per player (optional)
- **Enable Auto-Draw** - Automatically process draw at scheduled time

4. Review all settings
5. Click **Launch Game**
6. Confirm the game creation

---

### 4.6 Games Closing Times

**URL:** `/games/closing-times`

#### Overview

Monitor and manage when active games close for betting.

#### Features

1. **View Upcoming Closures**
   - See all games closing in the next 24 hours
   - Games listed in chronological order
   - Time remaining shown for each game

2. **Extend Closing Time** (if permitted)
   - Click **Extend** button next to a game
   - Select new closing time
   - Provide reason for extension
   - Confirm extension

3. **Close Game Early** (if permitted)
   - Click **Close Now** button
   - Confirm early closure
   - Game immediately stops accepting bets

**Warning:** Closing a game early cannot be undone.

---

### 4.7 Manage Games

**URL:** `/games/manage`
**Required Privilege:** `games_manage`

#### Overview

Central page for managing all aspects of active games.

#### Actions Available

1. **View Game Details**
   - Click on any game to see full details
   - View tickets sold
   - See stake breakdown
   - Monitor real-time sales

2. **Pause Game**
   - Temporarily stop ticket sales
   - Resume later without affecting draw time
   - Useful for technical issues

3. **Cancel Game**
   - Cancel a game before draw time
   - Automatically refund all tickets
   - Requires confirmation and reason

4. **View Game Analytics**
   - Sales trends for the game
   - Popular number selections
   - Ticket purchase patterns

---

### 4.8 Draws Management

**URL:** `/draws`

#### Viewing Draws

1. Navigate to **Game Management > Draws**
2. See all draws with their statuses:
   - **Pending** - Scheduled but not yet processed
   - **In Progress** - Currently processing
   - **Completed** - Finished and winners determined
   - **Cancelled** - Cancelled games

#### Draw Details

**URL:** `/draws/details/[id]`

Click on any draw to see:
- Draw date and time
- Associated game information
- Winning numbers (if drawn)
- Number of winners per tier
- Total prize payout
- List of winning tickets

---

### 4.9 Enter Winning Numbers

**URL:** `/draws/winning-numbers`
**Required Privilege:** `draws_winning-numbers`

#### How to Enter Winning Numbers

1. Navigate to **Game Management > Enter Winning Numbers**
2. Select the completed game/draw from the dropdown
3. Enter the winning numbers in the provided fields
   - Enter each number in the designated input box
   - System validates that numbers are within valid range
   - Cannot enter duplicate numbers
4. Review the numbers carefully
5. Click **Submit Winning Numbers**
6. Confirm submission in the dialog

**Important:**
- Once submitted, winning numbers cannot be changed
- The system automatically calculates winners and payouts
- Ensure accuracy before submitting

#### After Submission

The system will:
1. Match all tickets against winning numbers
2. Determine winners for each prize tier
3. Calculate prize amounts
4. Update winner accounts
5. Send notifications to winners
6. Generate draw report

---

### 4.10 Clone Game

**URL:** `/games/clone`

#### How to Clone an Existing Game

Use this feature to quickly create a new game based on an existing configuration.

1. Navigate to **Game Management > Clone Game**
2. Select the game to clone from the dropdown
3. The form pre-populates with the source game's settings
4. Modify the following:
   - Game name (must be unique)
   - Schedule dates and times
   - Any configuration adjustments
5. Click **Create Cloned Game**
6. Confirm creation

**Use Cases:**
- Creating recurring weekly/daily games
- Launching similar games in different regions
- Testing game variations

---

## User Management

Comprehensive user administration for all system users.

---

### 5.1 All Users

**URL:** `/users`
**Required Privilege:** `users`

#### Overview

The Users page provides a comprehensive list of all system users with powerful filtering and management capabilities.

#### Viewing Users

**Two View Modes:**

1. **Table View** (Default)
   - Compact list showing all users in rows
   - Columns: Name, Email, Role, Status, Last Login, Actions
   - Sortable by any column

2. **Card View**
   - Visual cards showing user information
   - Includes user avatar
   - Better for browsing

Toggle between views using the view selector buttons at the top-right.

#### Filtering Users

**Filter by Role:**
- All Roles
- Super Admin
- Admin
- LMC
- Retailer
- Support

**Filter by Status:**
- All Statuses
- Active
- Inactive
- Banned

**Search:**
- Enter name, email, or username in the search box
- Results update in real-time

#### User Actions

For each user, you can:

1. **View Details** (Eye icon)
   - See complete user profile
   - View transaction history
   - Check wallet balance

2. **Edit User** (Pencil icon)
   - Update user information
   - Change role
   - Modify permissions

3. **Ban/Unban User** (Ban icon)
   - Suspend user access
   - Unban previously banned users

4. **Deactivate** (Toggle)
   - Set user as inactive
   - User cannot log in but data is preserved

#### Pagination

- 20 users displayed per page
- Navigate using page numbers at bottom
- Jump to specific page
- Show entries dropdown to change items per page

---

### 5.2 User Details

**URL:** `/users/[id]`
**Required Privilege:** `users`

#### Overview

Detailed view of an individual user's profile and activity.

#### Profile Information

**Personal Details:**
- Full Name
- Email Address
- Phone Number
- Date of Birth
- Address
- Registration Date

**Account Information:**
- User ID
- Username
- Role
- Status (Active/Inactive/Banned)
- Last Login
- Email Verified Status
- Phone Verified Status

#### Wallet Section

**Wallet Balance:**
- Current balance displayed prominently
- Transaction history (last 50 transactions)
- Top-up history
- Withdrawal history

**Transaction Details:**
- Date and time
- Transaction type (Deposit, Withdrawal, Bet, Win, Refund)
- Amount
- Balance after transaction
- Reference number

#### Ticket History

View all tickets purchased by this user:
- Ticket number
- Game name
- Purchase date
- Stake amount
- Status (Active, Won, Lost, Cancelled)
- Winning amount (if applicable)

#### Actions Available

1. **Edit Profile** - Update user information
2. **Top-up Wallet** - Add funds to user's wallet
3. **Ban User** - Suspend user access
4. **Send Message** - Send direct message to user
5. **View Login History** - See all login attempts

---

### 5.3 Pending Approvals

**URL:** `/users/pending-approval`
**Required Privilege:** `users_pending-approval`

#### Overview

Manage user registrations that require manual approval (typically LMCs and Retailers).

#### Approval Workflow

1. **View Pending Users**
   - List shows all unapproved registrations
   - See user details: Name, Email, Role, Registration Date
   - Documents submitted (if any)

2. **Review User Information**
   - Click **View Details** to see full application
   - Review submitted documents
   - Verify business information (for LMCs)
   - Check ID verification (for Retailers)

3. **Approve User**
   - Click **Approve** button
   - User receives approval notification via email
   - User can now log in
   - User appears in main user list

4. **Reject User**
   - Click **Reject** button
   - Provide reason for rejection (required)
   - User receives rejection notification
   - User can reapply with corrected information

#### Batch Actions

- Select multiple pending users
- Approve all selected
- Reject all selected (with reason)

#### Filters

- Filter by role (LMC, Retailer)
- Filter by registration date
- Search by name or email

---

### 5.4 Create System Users

**URL:** `/users/create-admin`
**Required Privilege:** `users_create-admin`

#### Overview

Create new administrative users (Super Admin, Admin, Support).

#### How to Create an Admin User

1. Navigate to **User Management > Create System Users**
2. Fill in the user information form:

**Personal Information:**
- First Name (required)
- Last Name (required)
- Email Address (required, must be unique)
- Phone Number (required)

**Account Details:**
- Username (required, must be unique)
- Password (required, minimum 8 characters)
- Confirm Password (must match)

**Role Selection:**
- Super Admin - Full system access
- Admin - Administrative access
- Support - Support staff access

**Permissions:**
- Select specific privileges for this user
- Privileges organized by category
- Check/uncheck individual permissions
- Use "Select All" for full category access

3. Click **Create User**
4. User receives welcome email with login credentials
5. User must change password on first login

**Security Note:** Only Super Admins can create other Super Admin accounts.

---

### 5.5 LMC Management

**URL:** `/users/lmc`
**Required Privilege:** `users_lmc`

#### Overview

Manage LMC (Lottery Marketing Company) accounts and their retailers.

#### LMC List

View all LMCs with key information:
- LMC Name
- Contact Person
- Email
- Phone
- Number of Retailers
- Total Sales
- Commission Rate
- Status

#### LMC Details

Click on an LMC to view:

**Basic Information:**
- Company name and registration
- Contact details
- Business address
- Tax ID / Registration number

**Performance Metrics:**
- Total assigned retailers
- Active retailers
- Total sales (current month)
- Total sales (all time)
- Commission earned
- Outstanding commission

**Retailer Management:**
- List of all retailers under this LMC
- Add new retailer to LMC
- Remove retailer from LMC
- View retailer performance

**Commission Settings:**
- View commission rate
- Update commission percentage (if permitted)
- View commission payout history

#### Actions

1. **Edit LMC** - Update LMC information
2. **View Performance Report** - Detailed analytics
3. **Manage Retailers** - Add/remove retailers
4. **Process Commission** - Pay outstanding commissions
5. **Deactivate LMC** - Suspend LMC operations

---

## Financial Management

Manage all financial operations including wallet top-ups and commission payouts.

---

### 6.1 Wallet Top-up

**URL:** `/financial/topup`
**Required Privilege:** `financial_topup`

#### Overview

Add funds to user wallets manually. This is typically used for:
- Cash deposits received offline
- Promotional credits
- Issue resolution refunds
- Manual adjustments

#### How to Top-up a User Wallet

1. Navigate to **Financial > Wallet Top-up**
2. Fill in the top-up form:

**Step 1: Find User**
- Enter username, email, or phone number
- Click **Search**
- User details display when found

**Step 2: Enter Amount**
- Amount to top-up (required)
- Transaction type:
  - Cash Deposit
  - Bank Transfer
  - Promotional Credit
  - Adjustment
- Reference Number (optional but recommended)

**Step 3: Add Description**
- Reason for top-up (required)
- Receipt number (if applicable)
- Any additional notes

3. Review the information
4. Click **Process Top-up**
5. Confirm the transaction

#### After Top-up

- User's wallet balance updates immediately
- User receives notification
- Transaction recorded in user's transaction history
- Receipt generated (can be printed)

#### Top-up History

View all top-up transactions:
- Filter by date range
- Filter by transaction type
- Search by user or reference number
- Export to CSV/Excel

---

### 6.2 Commission Payouts

**URL:** `/financial/payouts`
**Required Privilege:** `financial_payouts`

#### Overview

Manage commission payments to LMCs and Retailers.

#### Viewing Pending Payouts

1. Navigate to **Financial > Commission Payouts**
2. See list of all pending commission payouts:
   - LMC/Retailer Name
   - Commission Period
   - Total Sales
   - Commission Rate
   - Commission Amount
   - Status

#### Commission Calculation

Commission is calculated based on:
- Total sales during the period
- Commission rate for the LMC/Retailer
- Any bonuses or deductions
- Previous unpaid commissions

#### Processing Payouts

**Individual Payout:**
1. Click **View Details** on a pending payout
2. Review commission breakdown:
   - Sales by game
   - Commission calculations
   - Any adjustments
3. Click **Process Payout**
4. Select payment method:
   - Bank Transfer
   - Mobile Money
   - Wallet Credit
5. Enter payment reference
6. Click **Confirm Payment**

**Batch Payout:**
1. Select multiple pending payouts using checkboxes
2. Click **Process Selected**
3. Confirm batch payment
4. Enter bulk payment reference
5. System processes all selected payouts

#### Payout History

View all processed payouts:
- Filter by date range
- Filter by LMC/Retailer
- Search by reference number
- Export payout report

#### Payout Reports

Generate reports showing:
- Total payouts by period
- Payouts by LMC
- Payment method breakdown
- Outstanding commissions

---

### 6.3 Financial Overview

**URL:** `/financial`

#### Dashboard Metrics

- Total deposits (current month)
- Total payouts (current month)
- Outstanding commissions
- Net revenue

#### Transaction Summary

- Deposits by source (MoMo, Bank, Cash)
- Payouts by type
- Refunds processed
- Adjustments made

---

## Broadcast Messages

Send and manage broadcast messages to users.

---

### 7.1 Send Broadcast

**URL:** `/broadcasts/send`
**Required Privilege:** `broadcasts_send`
**Restricted to:** Super Admin only

#### Overview

Send messages to groups of users (LMCs or Retailers).

#### How to Send a Broadcast

1. Navigate to **Broadcast Messages > Send Broadcast**
2. Complete the broadcast form:

**Step 1: Select Recipients**
- Choose recipient group:
  - All LMCs
  - All Retailers
  - Specific LMCs (select from list)
  - Specific Retailers (select from list)
- Selected recipients count displays

**Step 2: Compose Message**
- Subject Line (required)
- Message Body (required)
- Message Type:
  - Information
  - Alert
  - Announcement
  - Promotional
- Priority Level:
  - Normal
  - High
  - Urgent

**Step 3: Delivery Options**
- Send immediately
- Schedule for later (date and time picker)
- Send test message to yourself first (recommended)

3. Click **Preview** to review
4. Click **Send Broadcast**
5. Confirm sending

#### Message Preview

Before sending, preview shows:
- How message will appear to recipients
- Number of recipients
- Estimated delivery time

#### Broadcast Status

After sending:
- Total sent
- Delivered
- Read
- Failed

---

### 7.2 View Broadcasts

**URL:** `/broadcasts/view`
**Required Privilege:** `broadcasts_view`

#### Overview

View history of all sent broadcast messages.

#### Broadcast List

Displays all broadcasts with:
- Subject
- Recipients (count and type)
- Send Date
- Status (Sent, Scheduled, Draft, Failed)
- Delivery Stats (Sent/Delivered/Read)
- Actions

#### Broadcast Details

Click on a broadcast to see:
- Full message content
- Recipient list
- Delivery statistics
- Read receipts (who opened the message)
- Failed deliveries with reasons

#### Actions

1. **Resend Broadcast** - Send same message again
2. **Duplicate** - Create copy to edit and send
3. **Cancel** - Cancel scheduled broadcast
4. **Export Recipients** - Download recipient list

#### Filters

- Filter by date range
- Filter by status
- Filter by recipient type
- Search by subject

---

## Reports

Comprehensive reporting system for analytics and insights.

---

### 8.1 Reports Dashboard

**URL:** `/reports`

#### Overview

Central hub providing quick access to all available reports.

#### Report Categories

Reports are organized into categories:

1. **Sales Reports**
   - Live Game Sales
   - Sales Report
   - Payment Report

2. **Game Reports**
   - Game Statistics
   - Draw Analysis
   - Winning Numbers

3. **Financial Reports**
   - Company Report
   - Collection Report
   - Payout Reconciliation

4. **User Reports**
   - LMC Performance
   - Active Retailers
   - Monetary Transactions

5. **Operational Reports**
   - Detailed Draw Accounting
   - Win Report
   - Unclaimed Prizes

#### Quick Access Cards

Each report shows:
- Report name and description
- Quick access button
- Last generated date (if applicable)
- Export options

#### Common Report Features

Most reports include:
- Date range filtering
- Export to CSV, XLSX, PDF
- Search and filtering
- Sorting capabilities
- Print-friendly view

---

### 8.2 Live Game Sales Report

**URL:** `/reports/live-game-sales-report`
**Required Privilege:** `reports_live-game-sales-report`

#### Overview

Real-time sales data for currently active games.

#### Information Displayed

**For Each Active Game:**
- Game name
- Time remaining until close
- Total tickets sold
- Total stakes
- Sales trend (chart)
- Sales by hour
- Popular numbers

#### Features

1. **Real-time Updates**
   - Sales data refreshes automatically every 30 seconds
   - Visual indicators for recent transactions

2. **Sales Analytics**
   - Sales velocity (tickets per minute)
   - Peak sales times
   - Comparison with previous similar games

3. **Export Options**
   - Export current snapshot to Excel
   - Download sales by hour data
   - Generate PDF report

#### Filters

- Filter by game
- Filter by retailer
- Filter by region

---

### 8.3 Company Report

**URL:** `/reports/company-report`
**Required Privilege:** `reports_company-report`

#### Overview

Comprehensive financial overview of company performance.

#### Report Sections

**1. Revenue Summary**
- Total Deposits
  - Mobile Money deposits
  - Bank transfers
  - Cash deposits
  - Admin top-ups
  - LMC deposits
- Total Stakes
- Gross Revenue

**2. Payouts**
- Total Winnings Paid
- Commission Payouts
- Refunds Processed
- Administrative Adjustments

**3. Net Revenue**
- Gross Revenue
- Less: Payouts
- Less: Commissions
- Net Profit/Loss

**4. Breakdown by Game**
- Revenue per game
- Profit margin per game
- ROI analysis

#### Date Range Selection

1. Select start date
2. Select end date
3. Click **Generate Report**
4. Report generates with selected date range

#### Comparison View

- Compare current period vs previous period
- Year-over-year comparison
- Month-over-month trends

#### Export Options

- Export to CSV (financial data)
- Export to XLSX (with charts)
- Export to PDF (full report with graphics)
- Print report

---

### 8.4 Win Report

**URL:** `/reports/win-report`
**Required Privilege:** `reports_wins-report`

#### Overview

Detailed report of all winning tickets and payouts.

#### Report Information

**Summary Statistics:**
- Total Winners
- Total Prize Money Paid
- Average Win Amount
- Largest Single Win
- Win Percentage

**Detailed Win List:**
- Ticket Number
- Game Name
- Draw Date
- Player Name
- Numbers Matched
- Prize Tier
- Prize Amount
- Payment Status (Paid/Pending)
- Payment Date

#### Filtering Options

- Filter by game/product
- Filter by date range
- Filter by LMC
- Filter by Retailer
- Filter by region
- Filter by prize tier
- Filter by payment status

#### Wins by Product

Summary showing:
- Wins per game
- Total payouts per game
- Average payout per game

#### Wins by Period

- Daily wins summary
- Weekly wins summary
- Monthly wins summary

#### Export

- Export filtered results to CSV
- Export to Excel with charts
- Generate PDF report

---

### 8.5 Payment Report

**URL:** `/reports/payment`
**Required Privilege:** `reports_payment_per-period`

#### Overview

Track all payment transactions for reconciliation and accounting.

#### Payments Per Product

Shows payments grouped by game/product:
- Product name
- Total payments
- Number of transactions
- Average payment amount
- Payment method breakdown

#### Payments Per Period

**Daily View:**
- Date
- Number of payments
- Total amount
- Payment method breakdown

**Summary Metrics:**
- Total payments in period
- Payments by method (Mobile Money, Bank, Cash, Wallet)
- Average payment amount
- Peak payment times

#### Filters

- Date range selector
- Filter by game
- Filter by LMC
- Filter by Retailer
- Filter by payment method
- Filter by status (Completed/Pending/Failed)

#### Payment Details

Drill down to see individual payment transactions:
- Transaction ID
- Date and time
- User
- Amount
- Payment method
- Reference number
- Status

#### Export Options

- Export to CSV (all transactions)
- Export to Excel (with summary)
- Generate reconciliation report (PDF)

---

### 8.6 LMC Performance

**URL:** `/reports/lmc-performance`

#### Overview

Analyze LMC (Lottery Marketing Company) performance and sales.

#### Performance Metrics

**For Each LMC:**
- Total Assigned Retailers
- Active Retailers (sold tickets in period)
- Total Retailer Sales
- Commission Earned
- Commission Paid
- Outstanding Commission
- Average Sale Per Retailer

#### Rankings

LMCs ranked by:
- Total sales
- Number of active retailers
- Sales growth percentage
- Commission earned

#### Performance Trends

Charts showing:
- Sales trend over time
- Retailer activation rate
- Month-over-month growth

#### Detailed LMC View

Click on any LMC to see:
- Full retailer list with individual performance
- Sales breakdown by game
- Commission history
- Regional distribution of retailers

#### Export

- Export LMC ranking list
- Export detailed performance report
- Generate LMC performance certificate

---

### 8.7 Detailed Draw Accounting

**URL:** `/reports/detailed-draw-accounting`
**Required Privilege:** `reports_detailed-draw-accounting`

#### Overview

Complete financial breakdown for each draw.

#### Report Contents

**For Each Draw:**

**1. Revenue**
- Total tickets sold
- Total stakes collected
- Revenue by retailer
- Revenue by LMC

**2. Prizes**
- Winners by tier
- Prize payout per tier
- Total prize payout
- Unclaimed prizes

**3. Commissions**
- Retailer commissions
- LMC commissions
- Total commission liability

**4. Net Result**
- Gross revenue
- Less: Prize payouts
- Less: Commissions
- Net profit/loss

#### Drill-Down Capability

- Click on any draw to see detailed transactions
- View all tickets for that draw
- See winning ticket details
- Export draw-specific data

---

### 8.8 Active Retailers

**URL:** `/reports/active-retailers`
**Required Privilege:** `reports_active-retailers`

#### Overview

List and map of all active retailers with location data.

#### Retailer List

**Information Displayed:**
- Retailer Name
- Owner Name
- Location (Address)
- Region
- LMC (if assigned)
- Activation Date
- Last Sale Date
- Total Sales (period)
- Status

#### Map View

Interactive map showing:
- Retailer locations as markers
- Color-coded by performance:
  - Green: High sales
  - Yellow: Moderate sales
  - Red: Low sales
  - Gray: No sales in period

#### Retailer Analytics

**For Each Retailer:**
- Sales trend
- Best-selling games
- Peak sales times
- Average transaction value
- Customer count (unique players)

#### Filters

- Filter by region
- Filter by LMC
- Filter by status (Active/Inactive)
- Filter by sales volume
- Search by name

#### Export

- Export retailer list to CSV
- Export with coordinates for mapping
- Generate retailer directory (PDF)

---

### 8.9 Game Statistics

**URL:** `/reports/games`
**Required Privilege:** `reports_games`

#### Overview

Performance analytics for all games.

#### Game Performance Table

**Columns:**
- Game Name
- Total Draws
- Total Tickets Sold
- Total Stakes
- Total Payouts
- Net Revenue
- Profit Margin (%)
- Average Tickets per Draw
- Popularity Score

#### Game Comparison

Compare multiple games:
- Select games to compare
- View side-by-side metrics
- Identify best performers
- Analyze trends

#### Individual Game Statistics

**URL:** `/reports/games/[game_id]/statistics`

Detailed statistics for a specific game:
- Historical performance
- Draw-by-draw breakdown
- Number frequency analysis
- Player engagement metrics
- Revenue trends

#### Charts and Graphs

- Sales trend over time
- Profit margin by draw
- Ticket sales distribution
- Popular number combinations

---

### 8.10 Winning Numbers Report

**URL:** `/reports/winning-numbers`
**Required Privilege:** `reports_winning-numbers`

#### Overview

Historical record of all winning numbers.

#### Winning Numbers Table

**Columns:**
- Draw Date
- Game Name
- Winning Numbers
- Number of Winners
- Total Prize Payout
- Jackpot Won (Yes/No)

#### Number Frequency Analysis

Statistics showing:
- Most frequently drawn numbers
- Least frequently drawn numbers
- Hot numbers (recent frequency)
- Cold numbers (not drawn recently)
- Number pair frequency

#### Search and Filter

- Search by draw date
- Filter by game
- Filter by numbers drawn
- Date range selection

#### Export

- Export winning numbers list
- Export frequency analysis
- Generate PDF report with charts

---

### 8.11 Sales Report

**URL:** `/reports/sales-report`
**Required Privilege:** `reports_sales-report`

#### Overview

Comprehensive sales performance report.

#### Sales Breakdown

**By Period:**
- Daily sales
- Weekly sales
- Monthly sales
- Yearly sales

**By Channel:**
- Retailer sales
- Online sales (if applicable)
- Mobile app sales

**By Region:**
- Sales by geographic region
- Regional performance comparison

**By Game:**
- Sales per game
- Game popularity ranking

#### Sales Trends

Charts showing:
- Sales growth over time
- Seasonal patterns
- Peak sales periods
- Sales velocity

#### Top Performers

- Top retailers by sales
- Top LMCs by sales
- Top games by revenue
- Top regions by volume

#### Export

- Export detailed sales data
- Generate sales summary report
- Create visual presentation (PDF)

---

### 8.12 Draw Analysis Report

**URL:** `/reports/draw-analysis-report`
**Required Privilege:** `reports_draw-analysis-report`

#### Overview

Analyze draw patterns and performance.

#### Analysis Metrics

**Per Draw:**
- Participation rate
- Revenue generated
- Payout percentage
- Profit margin
- Player retention

**Pattern Analysis:**
- Draw result patterns
- Number distribution analysis
- Jackpot frequency
- Win rate by tier

#### Comparative Analysis

- Compare draws from same game
- Identify anomalies
- Trend identification
- Forecasting metrics

---

### 8.13 Unclaimed Prizes Report

**URL:** `/reports/unclaimed-prizes-report`
**Required Privilege:** `reports_unclaimed-prizes-report`

#### Overview

Track winning tickets that haven't been claimed.

#### Unclaimed Prizes List

**Information:**
- Ticket Number
- Game Name
- Draw Date
- Prize Amount
- Prize Tier
- Expiry Date
- Days Remaining
- Retailer
- Player (if known)

#### Summary Statistics

- Total unclaimed prize value
- Number of unclaimed tickets
- Prizes expiring soon (< 7 days)
- Largest unclaimed prize

#### Actions

1. **Contact Player** - Send reminder notification
2. **Mark as Claimed** - Update status when prize is claimed
3. **Transfer to Unclaimed Pool** - After expiry

#### Filters

- Filter by expiry date
- Filter by prize amount range
- Filter by game
- Filter by retailer
- Search by ticket number

#### Export

- Export unclaimed prizes list
- Generate reminder letters
- Create expiry report

---

### 8.14 Collection Report

**URL:** `/reports/collection-report`
**Required Privileges:**
- `admin_reports_collection_lmc-wise`
- `admin_reports_collection_bank-wise`
- `admin_reports_collection_detailed`

#### Overview

Reports on collections from various sources.

#### Report Types

**1. LMC-wise Collection**
- Collections from each LMC
- Payment method breakdown
- Outstanding collections
- Collection trends

**2. Bank-wise Collection**
- Collections by bank
- Transaction fees
- Net collections
- Reconciliation status

**3. Detailed Collection**
- Transaction-level detail
- Date, time, amount
- Payment reference
- Collection agent
- Status

#### Reconciliation

- Match collections with deposits
- Identify discrepancies
- Flag missing transactions
- Generate variance report

---

### 8.15 Additional Reports

#### Banned Tickets Report
**URL:** `/reports/banned-tickets`

View all suspended or banned tickets with reasons.

#### Game Activity Report
**URL:** `/reports/game-activity`

Monitor game usage and engagement metrics.

#### Financial Activity Report
**URL:** `/reports/financial-activity`

Track all financial transactions across the system.

#### Cash Top-ups Report
**URL:** `/reports/cash-topups`

Record of all cash wallet top-ups.

#### Monetary Transactions
**URL:** `/reports/monetary-transactions`

Complete ledger of all monetary transactions.

#### Payout Reconciliation
**URL:** `/reports/payout-reconciliation`

Reconcile all payout transactions with bank records.

---

## APK Management

Manage mobile application versions.

---

### 9.1 APK List

**URL:** `/apk-management`
**Required Privilege:** `apk-management`

#### Overview

View and manage all uploaded APK versions of the mobile application.

#### APK Version List

**Table Columns:**
- Version Number (e.g., 1.2.3)
- Version Code (numeric)
- Upload Date
- File Size
- Status (Active/Inactive)
- Downloads Count
- Minimum Android Version
- Actions

#### Version Status

**Active Version:**
- Marked with green badge
- This is the version users will download
- Only one version can be active at a time

**Inactive Versions:**
- Previous versions kept for rollback
- Can be reactivated if needed

#### Actions

**1. Set as Active**
- Click to make this version the active download
- Confirmation required
- Previous active version becomes inactive

**2. View Details**
- See version changelog
- View release notes
- Check compatibility info

**3. Download**
- Download APK file
- For testing or archival

**4. Delete**
- Remove old versions (confirmation required)
- Cannot delete active version

#### Sorting

Sort the list by:
- Upload date (newest/oldest)
- Version number
- File size
- Download count

---

### 9.2 Upload APK

**URL:** `/apk-management/upload`
**Required Privilege:** `apk-management_upload`

#### Overview

Upload new version of the mobile application.

#### How to Upload New APK

1. Navigate to **APK Management > Upload APK**
2. Fill in the upload form:

**Step 1: APK File**
- Click **Choose File** or drag and drop APK file
- File must be .apk format
- Maximum file size: 100 MB
- System extracts version info automatically

**Step 2: Version Information**
- Version Name (e.g., 1.2.3) - Auto-detected
- Version Code (numeric) - Auto-detected
- Verify information is correct

**Step 3: Version Details**
- Minimum Android Version Required
- Target Android Version
- Release Date (default: today)

**Step 4: Release Notes**
- What's New section (required)
  - List new features
  - Bug fixes
  - Improvements
- Breaking Changes (if any)
- Known Issues (if any)

**Step 5: Distribution Settings**
- Make this version active immediately (checkbox)
- Force update (require users to update) (checkbox)
- Notify users of update (checkbox)

3. Click **Upload APK**
4. Wait for upload and processing
5. Success confirmation with version details

#### After Upload

- If set as active, users can download immediately
- Update notification sent (if enabled)
- Version appears in APK list

#### Best Practices

- Test APK thoroughly before uploading
- Write clear release notes
- Use semantic versioning (MAJOR.MINOR.PATCH)
- Don't force update unless critical security fix
- Keep at least 2-3 previous versions active for rollback

---

## Access Control

Manage user roles, permissions, and privileges.

---

### 10.1 Manage Roles

**URL:** `/access-control/roles`
**Required Privilege:** `access-control_roles`

#### Overview

Create and manage user roles with assigned permissions.

#### Role List

View all system roles:
- Role Name
- Description
- Number of Users with this role
- Number of Permissions
- Status (Active/Inactive)
- Actions

#### Default Roles

System comes with predefined roles:
- **Super Admin** - Full access (cannot be edited)
- **Admin** - Administrative access
- **LMC** - LMC management access
- **Retailer** - Retailer operations access
- **Support** - Customer support access

#### Creating a New Role

1. Click **Create New Role**
2. Enter role details:

**Basic Information:**
- Role Name (required, unique)
- Display Name
- Description
- Role Type (System/Custom)

**Permission Assignment:**
- Select permissions from categorized list
- Use checkboxes to assign permissions
- Use "Select All in Category" for quick assignment
- Search for specific permissions

3. Click **Create Role**
4. Role is created and appears in list

#### Editing a Role

1. Click **Edit** on a role
2. Modify role name or description
3. Add or remove permissions
4. Click **Update Role**
5. Confirm changes

**Note:** Changes to a role immediately affect all users assigned to that role.

#### Deleting a Role

1. Click **Delete** on a role
2. System checks if users are assigned to this role
3. If users exist, you must:
   - Reassign users to different role, OR
   - Remove users from system
4. Confirm deletion

**Warning:** Cannot delete roles that users are currently assigned to.

#### Assigning Roles to Users

Roles are assigned to users in the User Management section:
- Edit user profile
- Select role from dropdown
- Save changes

---

### 10.2 Manage Permissions

**URL:** `/access-control/permissions`
**Required Privilege:** `access-control_permissions`

#### Overview

Manage system permissions and their assignments to roles.

#### Permission List

View all available permissions:
- Permission Name
- Permission Key (system identifier)
- Category
- Description
- Roles Assigned To
- Status

#### Permission Categories

Permissions are organized into:
- Dashboard
- Game Management
- User Management
- Financial Management
- Broadcast Messages
- APK Management
- Access Control
- Reports
- System Settings

#### Creating a New Permission

1. Click **Create New Permission**
2. Enter permission details:

**Basic Information:**
- Permission Name (user-friendly, e.g., "View Dashboard")
- Permission Key (system key, e.g., "dashboard_page")
- Description
- Category (select from dropdown)

**Settings:**
- Allow API Access (if this permission applies to API)
- Allow UI Access (if this permission shows UI elements)

3. Click **Create Permission**
4. Permission is created and can be assigned to roles

#### Editing a Permission

1. Click **Edit** on a permission
2. Modify description or category
3. Cannot change permission key (system dependency)
4. Update access settings
5. Click **Update**

**Warning:** Changing permissions affects all roles using them.

#### Assigning Permissions to Roles

Permissions are assigned when managing roles:
- Go to Roles management
- Edit a role
- Select permissions to assign
- Save changes

#### Permission Dependencies

Some permissions have dependencies:
- Creating a resource requires viewing it
- System automatically assigns dependent permissions
- Dependencies shown in permission details

---

### 10.3 Manage Privileges

**URL:** `/access-control/privileges`

#### Overview

Manage user-specific privileges that override role permissions.

#### How Privileges Work

- Roles provide baseline permissions
- Privileges allow user-specific overrides
- Can grant additional access to specific users
- Can revoke specific permissions from users

#### User Privilege Management

1. Select user from dropdown
2. View user's current privileges:
   - From role (green)
   - Additional privileges (blue)
   - Revoked privileges (red)
3. Add or remove privileges
4. Save changes

#### Use Cases

- Temporarily grant access for specific project
- Limit access for specific user
- Grant emergency access
- Test new features with select users

---

## System Settings

Configure system-wide settings and preferences.

---

### 11.1 System Settings

**URL:** `/system-settings`
**Required Privilege:** `system-settings`

#### Overview

Configure global system parameters and preferences.

#### Settings Categories

**1. General Settings**
- System Name
- System Logo
- Contact Email
- Contact Phone
- Support Email
- Time Zone
- Date Format
- Currency

**2. Game Settings**
- Default Game Duration
- Minimum Stake Amount (global default)
- Maximum Stake Amount (global default)
- Auto-draw Enable/Disable
- Draw Processing Delay
- Maximum Numbers per Ticket

**3. User Settings**
- User Registration (Open/Approval Required)
- Email Verification Required
- Phone Verification Required
- Minimum Age Requirement
- Password Policy (complexity requirements)
- Session Timeout (minutes)
- Maximum Login Attempts

**4. Financial Settings**
- Minimum Wallet Balance
- Maximum Wallet Balance
- Minimum Top-up Amount
- Maximum Top-up Amount
- Minimum Withdrawal Amount
- Maximum Withdrawal Amount
- Currency Decimal Places
- Tax Rate (if applicable)

**5. Commission Settings**
- Default Retailer Commission (%)
- Default LMC Commission (%)
- Commission Payment Frequency
- Minimum Commission Payout Amount

**6. Notification Settings**
- Email Notifications Enable/Disable
- SMS Notifications Enable/Disable
- Push Notifications Enable/Disable
- Notification Templates
- Sender Email Address
- Sender Name

**7. Security Settings**
- Two-Factor Authentication (Enable/Disable)
- IP Whitelist
- API Rate Limiting
- Session Security Level
- Audit Logging Level

**8. Integration Settings**
- Payment Gateway Configuration
- SMS Gateway Configuration
- Email Service Configuration
- Map Service API Key

#### How to Update Settings

1. Navigate to **System Settings**
2. Click on the category to expand
3. Modify the setting value
4. Click **Save Changes** for that category
5. Confirm changes in dialog
6. Settings update immediately

**Warning:** Some settings require system restart to take effect.

#### Backup Settings

- Click **Export Settings** to download current configuration
- Use **Import Settings** to restore from backup
- Settings exported as JSON file

#### Reset to Defaults

- Click **Reset Category to Defaults** to restore category defaults
- Click **Reset All to Defaults** to restore all settings
- Confirmation required
- Creates automatic backup before reset

---

## FAQs & Troubleshooting

### Frequently Asked Questions

#### General Questions

**Q: I can't see certain menu items. Why?**
A: Menu items are based on your user role and privileges. You only see sections you have permission to access. Contact your administrator to request additional access.

**Q: How do I change my password?**
A: Click on your profile picture in the top-right corner, select "Profile," then click "Change Password."

**Q: Can I access the system from mobile devices?**
A: Yes, the application is fully responsive and works on tablets and smartphones. However, for complex tasks, a desktop computer is recommended.

**Q: How often does the dashboard data refresh?**
A: Dashboard data refreshes automatically every 60 seconds. You can also click the refresh icon for immediate update.

**Q: Can I export reports in different formats?**
A: Yes, most reports support export to CSV, XLSX (Excel), and PDF formats.

#### Game Management Questions

**Q: Can I edit a game after it's launched?**
A: You can edit some details (like closing time) but cannot change core game mechanics once tickets have been sold.

**Q: What happens if I enter wrong winning numbers?**
A: Contact your Super Admin immediately. Winning numbers cannot be changed through the UI once submitted.

**Q: Can I cancel a game after it's started?**
A: Yes, but only before the draw time. All tickets will be automatically refunded.

**Q: How do I create a recurring daily game?**
A: Use the "Clone Game" feature to quickly create new games based on existing configurations.

#### User Management Questions

**Q: How do I ban a user?**
A: Go to Users, find the user, click the ban icon, provide a reason, and confirm. The user will immediately lose access.

**Q: Can a banned user create a new account?**
A: The system blocks banned email addresses and phone numbers from registering again.

**Q: How do I approve pending users in bulk?**
A: In the Pending Approvals page, select multiple users using checkboxes, then click "Approve Selected."

**Q: What's the difference between Inactive and Banned?**
A: Inactive users can be reactivated easily. Banned users require admin intervention and unbanning process.

#### Financial Questions

**Q: How long does a wallet top-up take?**
A: Manual top-ups are instant. The user's wallet updates immediately after you confirm the transaction.

**Q: Can I reverse a top-up?**
A: Yes, create a negative adjustment transaction with the same amount and reference the original transaction.

**Q: How are commissions calculated?**
A: Commission = Total Sales × Commission Rate. Rates are set per LMC/Retailer in their profile.

**Q: When are commissions paid?**
A: Based on the commission payment frequency in System Settings (weekly, bi-weekly, or monthly).

#### Reports Questions

**Q: Why is my report showing no data?**
A: Check your date range filter. Also ensure you have the required privileges to view the report data.

**Q: Can I schedule reports to be sent automatically?**
A: Currently, reports must be generated manually. Scheduled reporting is planned for future release.

**Q: Why can't I export a report?**
A: Ensure you have the export privilege for that report type. Some reports have size limits for exports.

**Q: How far back can I view historical data?**
A: All historical data is available from the system launch date. No data is deleted.

---

### Troubleshooting

#### Login Issues

**Problem:** "Invalid credentials" error when logging in
**Solutions:**
1. Verify username/email is correct
2. Check Caps Lock is off
3. Reset password if forgotten
4. Contact administrator if account is locked

**Problem:** "Account is banned" message
**Solutions:**
1. Contact your administrator
2. Request reason for ban
3. Request unbanning if appropriate

**Problem:** "Session expired" message appears frequently
**Solutions:**
1. Check your internet connection
2. Clear browser cache and cookies
3. Check System Settings for session timeout value
4. Contact IT if issue persists

#### Performance Issues

**Problem:** Pages loading slowly
**Solutions:**
1. Check your internet connection speed
2. Clear browser cache
3. Try a different browser
4. Reduce date range for reports
5. Contact support if server-side issue

**Problem:** Dashboard not updating
**Solutions:**
1. Refresh the page manually
2. Check if auto-refresh is enabled
3. Clear cache and reload
4. Check browser console for errors

#### Display Issues

**Problem:** Layout appears broken or distorted
**Solutions:**
1. Ensure you're using a supported browser (Chrome, Firefox, Safari, Edge)
2. Clear browser cache
3. Zoom level should be at 100%
4. Disable browser extensions temporarily
5. Try incognito/private mode

**Problem:** Charts not displaying
**Solutions:**
1. Ensure JavaScript is enabled
2. Disable ad blockers
3. Clear cache and refresh
4. Check browser console for errors

#### Data Issues

**Problem:** Report shows different numbers than expected
**Solutions:**
1. Verify date range filter
2. Check if filters are applied
3. Confirm you're viewing the correct report type
4. Cross-reference with other reports
5. Contact support with specific discrepancies

**Problem:** User not appearing in search
**Solutions:**
1. Verify spelling of search term
2. Try searching by different fields (email, phone, etc.)
3. Check status filters (might be filtered out)
4. Refresh the page
5. User might be deleted - check with admin

#### Export Issues

**Problem:** Cannot export report
**Solutions:**
1. Verify you have export privilege
2. Check file size isn't exceeding limits
3. Ensure popup blockers are disabled
4. Try different export format
5. Try exporting smaller date range

**Problem:** Exported file won't open
**Solutions:**
1. Ensure you have appropriate software (Excel for XLSX, PDF reader for PDF)
2. File might be corrupted - try exporting again
3. Try different export format
4. Check file downloaded completely

#### Error Messages

**Error:** "Permission denied"
**Solution:** You don't have the required privilege. Contact your administrator to request access.

**Error:** "Network error occurred"
**Solution:** Check your internet connection. If connection is fine, the server might be down - contact IT support.

**Error:** "Session timeout"
**Solution:** Your session expired due to inactivity. Log in again to continue.

**Error:** "Invalid data format"
**Solution:** Ensure all required fields are filled correctly and in the proper format (e.g., valid email, numeric amounts).

**Error:** "Operation failed"
**Solution:** A generic error occurred. Try again. If it persists, note what you were doing and contact support.

---

### Getting Help

#### Support Contacts

**Technical Support:**
- Email: support@infinitylottery.com
- Phone: [Support Phone Number]
- Hours: Monday-Friday, 8:00 AM - 6:00 PM

**Administrator:**
- Contact your system administrator for:
  - Access and permission issues
  - Account problems
  - Policy questions

#### Reporting Bugs

If you encounter a bug:
1. Note exactly what you were doing when the error occurred
2. Take a screenshot if possible
3. Check browser console for error messages (F12 in most browsers)
4. Email support with:
   - Description of the issue
   - Steps to reproduce
   - Screenshot
   - Browser and version
   - Date and time of occurrence

#### Feature Requests

To request new features:
1. Email support with your suggestion
2. Describe the problem you're trying to solve
3. Explain how the feature would help
4. Provide examples if applicable

---

### Best Practices

#### Security

1. **Never share your login credentials**
2. **Log out when finished**, especially on shared computers
3. **Use a strong password** with letters, numbers, and symbols
4. **Change your password regularly**
5. **Be cautious of phishing emails** - verify sender before clicking links
6. **Lock your computer** when away from desk
7. **Report suspicious activity** immediately

#### Data Entry

1. **Double-check data before submitting**, especially winning numbers and financial transactions
2. **Use consistent formatting** for names, addresses, etc.
3. **Complete all required fields**
4. **Save your work frequently** for long forms
5. **Verify data after entry** by reviewing what you entered

#### Reporting

1. **Use appropriate date ranges** - too large ranges can be slow
2. **Export data regularly** for your records
3. **Verify totals** before making decisions
4. **Cross-reference** important numbers with other reports
5. **Document** any discrepancies you find

#### Efficiency Tips

1. **Use keyboard shortcuts** when available
2. **Bookmark frequently used pages**
3. **Use filters** to narrow down large lists
4. **Save commonly used date ranges** as presets
5. **Learn the search function** for quick access

---

## Glossary

**APK** - Android Package Kit, the file format for Android applications

**Draw** - The event where winning numbers are selected for a game

**Game Configuration** - A specific instance of a game created from a template

**Game Template** - A reusable blueprint defining game rules and structure

**LMC** - Lottery Marketing Company, manages multiple retailers

**Privilege** - Permission to access specific features or pages

**Retailer** - Physical location or agent selling lottery tickets

**Role** - A collection of privileges assigned to users

**Stake** - The amount bet on a lottery ticket

**Wallet** - Virtual balance for each user to hold funds

---

## Version Information

**Manual Version:** 1.0
**Application Version:** Based on latest codebase
**Last Updated:** 2025-11-20

---

## Document End

For the latest version of this manual, contact your system administrator or visit the help section within the application.

---

**© 2025 Infinity Lottery Admin System. All rights reserved.**
