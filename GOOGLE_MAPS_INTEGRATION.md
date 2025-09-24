# Google Maps Integration

## Overview
The lottery admin dashboard now includes Google Maps integration to display retailer locations on an interactive map.

## Features
- **Interactive Map**: Displays all active retailer locations with coordinates
- **Geolocation**: Automatically detects user's current location as map center
- **Smart Centering**: Uses user location → Accra, Ghana → retailer average as fallback hierarchy
- **Custom Markers**: 
  - Blue markers for retailer locations
  - Green marker for user's current location
- **Info Windows**: Click on markers to view detailed information:
  - **Retailers**: Full name, region, address, contact number, assigned machine number
  - **User Location**: Current position indicator
- **Auto-fit Bounds**: Map automatically adjusts to show all markers (retailers + user location)
- **Loading States**: Proper loading indicators for both location detection and data fetching
- **Error Handling**: Graceful error handling for geolocation and map loading failures
- **Dark Mode Support**: Map styling adapts to the dashboard theme

## Implementation Details

### Components
- `RetailerMap.tsx`: Main Google Maps component
- Located in: `src/components/maps/RetailerMap.tsx`

### API Integration
- Fetches retailers using `userAPI.getAllRetailers()` with role filter
- Displays retailers with valid latitude/longitude coordinates
- Integrated into the main dashboard analytics section

### API Key
- Google Maps API Key: `***REDACTED***`
- Configured in the RetailerMap component

### Dependencies
- `@googlemaps/react-wrapper`: React wrapper for Google Maps API
- `@types/google.maps`: TypeScript definitions for Google Maps

### Usage
The retailer map is automatically displayed on the dashboard homepage in the Analytics section. It shows:
- Total count of active retailer locations
- Interactive map with all retailer positions
- User's current location (green marker) if geolocation is enabled
- Detailed information popups for each location

### Location Detection
The map uses a smart hierarchy for determining the center point:
1. **User's Current Location**: If geolocation permission is granted
2. **Accra, Ghana**: As fallback if geolocation fails or is denied
3. **Retailer Average**: If retailers exist, centers on their average position

The user will see a "Getting your location..." message while geolocation is being determined.

### Data Requirements
Retailers must have the following fields in their `retailer_profile`:
- `latitude`: Number (required for map display)
- `longitude`: Number (required for map display)
- `full_name`: String (displayed in marker popup)
- `region`: String (displayed in marker popup)
- `address`: String (displayed in marker popup)
- `retailer_contact_number`: String (displayed in marker popup)
- `assigned_machine_number`: String (displayed in marker popup)

### Styling
- Map uses custom blue markers with white center icons
- Responsive design that works on all screen sizes
- Consistent with the dashboard's design system
- Proper loading and error states

## Future Enhancements
- Filter retailers by region or LMC
- Clustering for high-density areas
- Real-time status indicators (online/offline)
- Route planning to retailers
- Sales data overlay on map
