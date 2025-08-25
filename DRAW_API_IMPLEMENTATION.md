# Find Draws by Game and Closing Date - API Implementation

## Overview
This implementation adds the ability to find specific draws for a given game type and closing date. This is designed to help admins select the correct draw_id for detailed reports.

## API Endpoint

### GET /admin/reports/draws-by-closing-date

**Query Parameters:**
- `game_template_id`: number (Required) - The ID of the game template
- `closing_date`: string (Required) - The date the game ended, in YYYY-MM-DD format

**Example Request:**
```
GET /admin/reports/draws-by-closing-date?game_template_id=5&closing_date=2023-11-06
```

**Response (200 OK):**
```json
[
  {
    "id": 15,
    "game_id": 10,
    "draw_identifier": "MS-2023-11-06",
    "draw_time": "2023-11-06T19:00:00Z",
    "winning_numbers": "10,25,40,55,90",
    "is_completed": true,
    "created_by_admin_id": 2,
    "admin_entry1_id": 2,
    "admin_entry2_id": 3
  }
]
```

## Frontend Implementation

### API Client (`src/lib/api.ts`)

#### New Types Added:
```typescript
export interface Draw {
  id: number;
  game_id: number;
  draw_identifier: string;
  draw_time: string;
  winning_numbers: string;
  is_completed: boolean;
  created_by_admin_id: number;
  admin_entry1_id: number;
  admin_entry2_id: number;
}

export interface DrawsByClosingDateParams {
  game_template_id: number;
  closing_date: string; // YYYY-MM-DD format
}
```

#### New API Function:
```typescript
export const reportsAPI = {
  // Find draws by game template and closing date
  getDrawsByClosingDate: async (params: DrawsByClosingDateParams): Promise<Draw[]> => {
    const response: AxiosResponse<Draw[]> = await apiClient.get('/admin/reports/draws-by-closing-date', {
      params,
    });
    return response.data;
  },
};
```

### Usage Example

```typescript
import { reportsAPI, DrawsByClosingDateParams } from '../lib/api';

// Example usage
const fetchDraws = async () => {
  try {
    const params: DrawsByClosingDateParams = {
      game_template_id: 5,
      closing_date: '2023-11-06'
    };
    
    const draws = await reportsAPI.getDrawsByClosingDate(params);
    console.log('Found draws:', draws);
  } catch (error) {
    console.error('Error fetching draws:', error);
  }
};
```

## UI Implementation

The detailed draw info page (`/reports/detailed-draw-info`) now includes:

### 1. Draw Selection Interface
- **Game Template Dropdown**: Populated from game templates API
- **Closing Date Picker**: Date input for selecting the closing date
- **Available Draws Dropdown**: Populated using the new API endpoint

### 2. Workflow
1. Admin selects a game template
2. Admin selects a closing date
3. System fetches available draws for that combination
4. Admin selects a specific draw from the dropdown
5. Detailed information is displayed (when implemented with real data)

### 3. Features
- **Real-time updates**: Draw dropdown updates automatically when template or date changes
- **Validation**: Shows appropriate messages when no draws are found
- **User feedback**: Clear loading states and error handling
- **Accessibility**: Proper labels and keyboard navigation

## Integration Points

### For Backend Implementation
The frontend expects the API endpoint to:
1. Accept `game_template_id` and `closing_date` as query parameters
2. Return an array of Draw objects
3. Handle authentication via Bearer token
4. Return appropriate HTTP status codes (200 for success, 404 if no draws found)

### Error Handling
The implementation includes proper error handling for:
- Network failures
- Authentication errors (automatic token refresh)
- No draws found scenarios
- Invalid parameters

## Next Steps

1. **Backend API**: Implement the actual API endpoint on the server
2. **Detailed Reports**: Connect selected draws to detailed reporting functionality
3. **Caching**: Consider adding caching for frequently accessed draws
4. **Pagination**: If needed, add pagination for large numbers of draws

## Files Modified

1. `src/lib/api.ts` - Added new types and API function
2. `src/app/(admin)/reports/detailed-draw-info/page.tsx` - Enhanced with draw selection UI
3. `src/layout/AppSidebar.tsx` - Added Reports section to admin navigation

All changes are backward compatible and don't affect existing functionality.
