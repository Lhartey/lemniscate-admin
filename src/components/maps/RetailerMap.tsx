"use client";
import React, { useState, useEffect } from 'react';
import { Wrapper, Status } from '@googlemaps/react-wrapper';
import { User } from '@/lib/api';

// Google Maps API key
const GOOGLE_MAPS_API_KEY = '***REDACTED***';

interface RetailerMapProps {
  retailers: User[];
  loading?: boolean;
  height?: number;
}

interface MapProps {
  retailers: User[];
  center: google.maps.LatLngLiteral;
  zoom: number;
  height: number;
  userLocation?: google.maps.LatLngLiteral | null;
}

const MapComponent: React.FC<MapProps> = ({ retailers, center, zoom, height, userLocation }) => {
  const [map, setMap] = useState<google.maps.Map>();
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const ref = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current && !map) {
      const newMap = new window.google.maps.Map(ref.current, {
        center,
        zoom,
        mapTypeId: google.maps.MapTypeId.ROADMAP,
        // Zoom controls
        zoomControl: true,
        zoomControlOptions: {
          position: google.maps.ControlPosition.RIGHT_CENTER
        },
        scrollwheel: true,
        disableDoubleClickZoom: false,
        // Pan/Drag controls
        draggable: true,
        keyboardShortcuts: true,
        // Gesture handling
        gestureHandling: 'greedy',
        // Other controls
        fullscreenControl: true,
        streetViewControl: false,
        mapTypeControl: false,
        panControl: false, // Deprecated but ensure it's not interfering
        // Interaction restrictions
        restriction: undefined,
        minZoom: 3,
        maxZoom: 20,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "off" }]
          }
        ]
      });
      setMap(newMap);
    }
  }, [ref, map, center, zoom]);

  useEffect(() => {
    if (map) {
      // Clear existing markers
      markers.forEach(marker => marker.setMap(null));
      
      const allMarkers: google.maps.Marker[] = [];
      
      // Add user location marker if available
      if (userLocation) {
        const userMarker = new google.maps.Marker({
          position: userLocation,
          map,
          title: 'Your Location',
          icon: {
            url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
              <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
                <path d="M16 0C7.163 0 0 7.163 0 16c0 16 16 24 16 24s16-8 16-24c0-8.837-7.163-16-16-16z" fill="#10B981"/>
                <circle cx="16" cy="16" r="8" fill="white"/>
                <circle cx="16" cy="16" r="4" fill="#10B981"/>
              </svg>
            `),
            scaledSize: new google.maps.Size(24, 30),
            anchor: new google.maps.Point(12, 30)
          }
        });

        const userInfoWindow = new google.maps.InfoWindow({
          content: `
            <div style="padding: 8px; min-width: 150px;">
              <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: bold; color: #1f2937;">
                📍 Your Location
              </h3>
              <p style="margin: 4px 0; font-size: 14px; color: #6b7280;">
                Current position
              </p>
            </div>
          `
        });

        userMarker.addListener('click', () => {
          userInfoWindow.open(map, userMarker);
        });

        allMarkers.push(userMarker);
      }
      
      // Create new markers for retailers
      const retailerMarkers = retailers
        .filter(retailer => 
          retailer.retailer_profile?.latitude && 
          retailer.retailer_profile?.longitude
        )
        .map(retailer => {
          const marker = new google.maps.Marker({
            position: {
              lat: retailer.retailer_profile!.latitude,
              lng: retailer.retailer_profile!.longitude
            },
            map,
            title: retailer.retailer_profile!.full_name,
            icon: {
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
                  <path d="M16 0C7.163 0 0 7.163 0 16c0 16 16 24 16 24s16-8 16-24c0-8.837-7.163-16-16-16z" fill="#3B82F6"/>
                  <circle cx="16" cy="16" r="8" fill="white"/>
                  <circle cx="16" cy="16" r="4" fill="#3B82F6"/>
                </svg>
              `),
              scaledSize: new google.maps.Size(24, 30),
              anchor: new google.maps.Point(12, 30)
            }
          });

          // Add info window
          const infoWindow = new google.maps.InfoWindow({
            content: `
              <div style="padding: 8px; min-width: 200px;">
                <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: bold; color: #1f2937;">
                  ${retailer.retailer_profile!.full_name}
                </h3>
                <div style="font-size: 14px; color: #6b7280; line-height: 1.4;">
                  <p style="margin: 4px 0;"><strong>Region:</strong> ${retailer.retailer_profile!.region}</p>
                  <p style="margin: 4px 0;"><strong>Address:</strong> ${retailer.retailer_profile!.address}</p>
                  <p style="margin: 4px 0;"><strong>Contact:</strong> ${retailer.retailer_profile!.retailer_contact_number}</p>
                  <p style="margin: 4px 0;"><strong>Machine:</strong> ${retailer.retailer_profile!.assigned_machine_number}</p>
                </div>
              </div>
            `
          });

          marker.addListener('click', () => {
            infoWindow.open(map, marker);
          });

          return marker;
        });

      // Combine all markers
      allMarkers.push(...retailerMarkers);
      setMarkers(allMarkers);

      // Fit map to show all markers if there are any
      if (allMarkers.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        allMarkers.forEach(marker => {
          const position = marker.getPosition();
          if (position) {
            bounds.extend(position);
          }
        });
        map.fitBounds(bounds);
        
        // Set a reasonable zoom level for single marker or small bounds
        const listener = google.maps.event.addListener(map, 'bounds_changed', () => {
          if (map.getZoom() && map.getZoom()! > 15) {
            map.setZoom(15);
          }
          google.maps.event.removeListener(listener);
        });
      }
    }
  }, [map, retailers, userLocation, markers]);

  return (
    <div 
      ref={ref} 
      style={{ 
        width: '100%', 
        height: `${height}px`,
        position: 'relative',
        overflow: 'hidden',
        cursor: 'grab'
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          e.currentTarget.style.cursor = 'grabbing';
        }
      }}
      onMouseUp={(e) => {
        if (e.target === e.currentTarget) {
          e.currentTarget.style.cursor = 'grab';
        }
      }}
      onMouseLeave={(e) => {
        if (e.target === e.currentTarget) {
          e.currentTarget.style.cursor = 'grab';
        }
      }}
    />
  );
};

const render = (status: Status): React.ReactElement => {
  switch (status) {
    case Status.LOADING:
      return (
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600 dark:text-gray-400">Loading map...</span>
        </div>
      );
    case Status.FAILURE:
      return (
        <div className="flex items-center justify-center h-full bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="text-center">
            <svg className="w-12 h-12 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-red-600 dark:text-red-400 font-medium">Failed to load Google Maps</p>
            <p className="text-red-500 dark:text-red-300 text-sm mt-1">Please check your internet connection</p>
          </div>
        </div>
      );
    case Status.SUCCESS:
    default:
      return <div></div>;
  }
};

const RetailerMap: React.FC<RetailerMapProps> = ({ 
  retailers, 
  loading = false, 
  height = 400 
}) => {
  const [userLocation, setUserLocation] = useState<google.maps.LatLngLiteral | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);
  
  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setLocationLoading(false);
        },
        (error) => {
          console.warn('Geolocation error:', error);
          setLocationLoading(false);
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000 // Cache for 5 minutes
        }
      );
    } else {
      setLocationLoading(false);
    }
  }, []);
  
  // Calculate center based on retailers if available, otherwise use user location or Accra
  const center = React.useMemo(() => {
    // Default center (Accra, Ghana coordinates)
    const accraCenter = { lat: 5.6037, lng: -0.1870 };
    
    const validRetailers = retailers.filter(retailer => 
      retailer.retailer_profile?.latitude && retailer.retailer_profile?.longitude
    );
    
    if (validRetailers.length === 0) {
      // Use user's location if available, otherwise default to Accra
      return userLocation || accraCenter;
    }
    
    const avgLat = validRetailers.reduce((sum, retailer) => 
      sum + retailer.retailer_profile!.latitude, 0
    ) / validRetailers.length;
    
    const avgLng = validRetailers.reduce((sum, retailer) => 
      sum + retailer.retailer_profile!.longitude, 0
    ) / validRetailers.length;
    
    return { lat: avgLat, lng: avgLng };
  }, [retailers, userLocation]);

  if (loading || locationLoading) {
    return (
      <div className="flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-lg" style={{ height: `${height}px` }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <span className="text-gray-600 dark:text-gray-400">
            {locationLoading ? 'Getting your location...' : 'Loading retailer locations...'}
          </span>
        </div>
      </div>
    );
  }

  if (retailers.length === 0) {
    return (
      <div className="flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-lg" style={{ height: `${height}px` }}>
        <div className="text-center">
          <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <p className="text-gray-500 dark:text-gray-400">No retailer locations available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700" style={{ height: `${height}px` }}>
      <Wrapper apiKey={GOOGLE_MAPS_API_KEY} render={render}>
        <MapComponent
          retailers={retailers}
          center={center}
          zoom={8}
          height={height}
          userLocation={userLocation}
        />
      </Wrapper>
    </div>
  );
};

export default RetailerMap;
