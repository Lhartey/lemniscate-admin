# LMC Management Documentation

## Overview
This document describes the LMC (Licensed Management Company) management feature added to the lottery admin dashboard.

## Features

### 1. LMC Management Page
- **Route**: `/users/lmc`
- **Purpose**: Dedicated page for managing Licensed Management Companies
- **Access**: Available in the sidebar under "User Management" > "LMC Management"

### 2. Create New LMC
The page provides a comprehensive form to create new LMCs with the following fields:

#### Account Information
- Email Address (required)
- Phone Number (required)
- Password (required, minimum 8 characters)

#### Business Information
- Business Name (required)
- LMC Contact Number (required)
- Region (required, dropdown with all Ghana regions)
- Address (required, textarea)
- Ghana Card Number (required)

#### Financial Information
- Bank Name (required, dropdown with major Ghanaian banks)
- Bank Account Number (required)
- Mobile Money Number (required)
- File Attachments (optional, for documents)

### 3. LMC List View
The page displays a comprehensive table of all LMCs with:
- Business information (name, ID, scheme)
- Contact details (email, phone)
- Location (region, address)
- Status (active, inactive, banned)
- Wallet balance
- Creation date

### 4. Statistics Dashboard
Shows key metrics:
- Total LMCs
- Active LMCs
- Banned LMCs
- Inactive LMCs

## API Integration

### Endpoints Used
1. **Create LMC**: `POST /auth/signup/lmc`
2. **Get LMCs**: `GET /admin/users?role=lmc`

### Types and Interfaces
- `CreateLMCPayload`: Interface for LMC creation data
- `LMCProfile`: Extended user profile for LMC-specific data
- `User`: Updated to include LMC profile information

## Navigation
- Added "LMC Management" option under "User Management" in the sidebar
- Available for super admin users

## Form Validation
- All required fields are validated
- Email format validation
- Phone number minimum length validation
- Password minimum length validation
- Real-time validation feedback with error messages

## Styling and UX
- Consistent with existing admin dashboard design
- Modal-based form for creating new LMCs
- Responsive design for different screen sizes
- Success/error message handling
- Loading states for better user experience

## Constants
- **Ghana Regions**: Predefined list of all 16 Ghana regions
- **Ghana Banks**: List of major Ghanaian banks for dropdown selection

## File Structure
```
src/
├── app/(admin)/users/lmc/
│   └── page.tsx                 # Main LMC management page
├── constants/
│   ├── regions.ts              # Ghana regions constants
│   └── banks.ts                # Ghana banks constants
├── lib/
│   └── api.ts                  # Updated with LMC API functions
└── layout/
    └── AppSidebar.tsx          # Updated with LMC navigation
```

## Usage
1. Navigate to "User Management" > "LMC Management" in the sidebar
2. View existing LMCs in the table
3. Click "Create New LMC" to add a new LMC
4. Fill out the comprehensive form with all required information
5. Submit to create the new LMC account

## Future Enhancements
- Bulk LMC import functionality
- LMC profile editing
- LMC-specific reporting
- Commission scheme management per LMC
- Document upload integration for file attachments
