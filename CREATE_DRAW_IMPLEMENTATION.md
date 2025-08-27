# Create Draw Feature - Implementation Guide

## Overview
The Create Draw feature allows administrators to schedule new lottery draws for active games. This implementation follows the API specification for the `/admin/games/{game_id}/draws` endpoint.

## Files Created/Modified

### 1. API Client (`src/lib/api.ts`)
- Added `CreateDrawPayload` interface
- Updated `Draw` interface with complete response structure
- Added `drawAPI.createDraw()` function

### 2. Create Draw Page (`src/app/(admin)/draws/create/page.tsx`)
- Main create draw form with game selection
- Auto-generates draw identifiers
- Validates future draw times
- Handles success/error states

### 3. Draws Management Page (`src/app/(admin)/draws/page.tsx`)
- Landing page for draw management
- Quick actions and navigation
- Information about the draw creation process

### 4. Navigation (`src/layout/AppSidebar.tsx`)
- Added "Manage Draws" link to super admin navigation
- Updated Draw Management submenu

### 5. Games Management (`src/app/(admin)/games/manage/page.tsx`)
- Added "Create Draw" button for active games
- Direct link to create draw with pre-selected game

## Features

### 1. Game Selection
- Dropdown populated with active games only
- Shows game details (name, price, numbers to draw, etc.)
- Pre-selects game if accessed via gameId parameter

### 2. Draw Identifier Generation
- Auto-generates based on game name and timestamp
- Format: `{GAME_PREFIX}-{YYYY-MM-DD}-{HHMMSS}`
- Example: `EVE-2025-08-26-190000`

### 3. Draw Time Validation
- Must be in the future
- Uses datetime-local input for user convenience
- Converts to ISO format for API

### 4. Form Validation
- Required field validation
- Future date validation
- Real-time error clearing

### 5. Navigation Integration
- Accessible from Draw Management menu
- Quick access from Games Management table
- Back navigation support

## API Integration

### Endpoint
```
POST /admin/games/{game_id}/draws
```

### Request Payload
```typescript
{
  draw_identifier: string;
  draw_time: string; // ISO format: "2025-08-26T21:07:08.747Z"
}
```

### Response Structure
The API returns a complete Draw object including related game and user information as specified in your API documentation.

## Usage Instructions

### Method 1: From Draw Management
1. Navigate to "Draw Management" → "Create Draw"
2. Select a game from the dropdown
3. Review auto-generated identifier (edit if needed)
4. Set draw time (must be in future)
5. Click "Create Draw"

### Method 2: From Games Management
1. Navigate to "Game Management" → "Manage Games"
2. Find an active game
3. Click the purple "+" (Create Draw) button
4. Game will be pre-selected
5. Set draw time and submit

### Method 3: Direct Link with Game ID
```
/draws/create?gameId=123
```

## Error Handling
- Network failures with retry options
- Authentication errors (automatic token refresh)
- Validation errors with specific field highlighting
- Success messaging with automatic redirect

## Security
- Requires authentication (Bearer token)
- Only super admin role can access
- CSRF protection via SameSite cookies
- Input sanitization and validation

## Future Enhancements
1. Bulk draw creation for multiple time slots
2. Recurring draw scheduling
3. Draw templates based on game configurations
4. Integration with winning number entry system
5. Draw status management (draft, scheduled, active, completed)

## Testing
To test the implementation:
1. Ensure you have active games in the system
2. Access `/draws/create` as a super admin
3. Try creating draws with various scenarios:
   - With and without pre-selected games
   - Past vs future dates
   - Valid vs invalid identifiers

## Notes
- Draw identifiers should be unique per game
- Draw times are stored in UTC
- The system prevents scheduling draws in the past
- Only active games appear in the selection dropdown
