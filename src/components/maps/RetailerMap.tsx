"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { GoogleMap, LoadScript, Marker, InfoWindow } from '@react-google-maps/api';
import { User } from '@/lib/api';

// Google Maps API key
const GOOGLE_MAPS_API_KEY = '***REDACTED***';

interface RetailerMapProps {
  retailers: User[];
  loading?: boolean;
  height?: number;
}

interface MarkerData {
  id: string;
  position: google.maps.LatLngLiteral;
  title: string;
  content: string;
  type: 'retailer' | 'user';
}

const RetailerMap: React.FC<RetailerMapProps> = ({ 
  retailers, 
  loading = false, 
  height = 400 
}) => {
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [userLocation, setUserLocation] = useState<google.maps.LatLngLiteral | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [activeMarker, setActiveMarker] = useState<string | null>(null);
  const [markers, setMarkers] = useState<MarkerData[]>([]);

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

  // Prepare markers data
  useEffect(() => {
    const allMarkers: MarkerData[] = [];

    // Add user location marker if available
    if (userLocation) {
      allMarkers.push({
        id: 'user-location',
        position: userLocation,
        title: 'Your Location',
        type: 'user',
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
    }

    // Add retailer markers
    retailers
      .filter(retailer => 
        retailer.retailer_profile?.latitude && 
        retailer.retailer_profile?.longitude
      )
      .forEach((retailer, index) => {
        allMarkers.push({
          id: `retailer-${index}`,
          position: {
            lat: retailer.retailer_profile!.latitude,
            lng: retailer.retailer_profile!.longitude
          },
          title: retailer.retailer_profile!.full_name,
          type: 'retailer',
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
      });

    setMarkers(allMarkers);
  }, [retailers, userLocation]);

  // Fit map to show all markers
  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  // Fit bounds when markers change
  useEffect(() => {
    if (map && markers.length > 0 && window.google) {
      const bounds = new window.google.maps.LatLngBounds();
      markers.forEach(marker => {
        bounds.extend(marker.position);
      });
      map.fitBounds(bounds);
      
      // Set a reasonable zoom level for single marker or small bounds
      const listener = window.google.maps.event.addListener(map, 'bounds_changed', () => {
        if (map.getZoom() && map.getZoom()! > 15) {
          map.setZoom(15);
        }
        window.google.maps.event.removeListener(listener);
      });
    }
  }, [map, markers]);

  const mapContainerStyle = {
    width: '100%',
    height: `${height}px`
  };

  const mapOptions = {
    mapTypeId: "roadmap" as const,
    zoomControl: true,
    zoomControlOptions: {
      position: 9 // RIGHT_CENTER
    },
    scrollwheel: true,
    disableDoubleClickZoom: false,
    draggable: true,
    keyboardShortcuts: true,
    gestureHandling: "greedy" as const,
    fullscreenControl: true,
    streetViewControl: false,
    mapTypeControl: false,
    panControl: false,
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
  };

  // Custom marker icons
  const getUserLocationIcon = () => 
    'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
      <svg width="24" height="30" viewBox="0 0 24 30" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 0C5.372 0 0 5.372 0 12c0 12 12 18 12 18s12-6 12-18c0-6.628-5.372-12-12-12z" fill="#10B981"/>
        <circle cx="12" cy="12" r="6" fill="white"/>
        <circle cx="12" cy="12" r="3" fill="#10B981"/>
      </svg>
    `);

  const getRetailerIcon = () => 
    'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
      <svg width="24" height="30" viewBox="0 0 24 30" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 0C5.372 0 0 5.372 0 12c0 12 12 18 12 18s12-6 12-18c0-6.628-5.372-12-12-12z" fill="#3B82F6"/>
        <circle cx="12" cy="12" r="6" fill="white"/>
        <circle cx="12" cy="12" r="3" fill="#3B82F6"/>
      </svg>
    `);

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
      <LoadScript 
        googleMapsApiKey={GOOGLE_MAPS_API_KEY}
        loadingElement={
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-gray-600 dark:text-gray-400">Loading map...</span>
          </div>
        }
      >
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          center={center}
          zoom={8}
          onLoad={onLoad}
          onUnmount={onUnmount}
          options={mapOptions}
        >
          {markers.map((marker) => (
            <Marker
              key={marker.id}
              position={marker.position}
              title={marker.title}
              icon={marker.type === 'user' ? getUserLocationIcon() : getRetailerIcon()}
              onClick={() => setActiveMarker(marker.id)}
            />
          ))}

          {activeMarker && (
            <InfoWindow
              position={markers.find(m => m.id === activeMarker)?.position}
              onCloseClick={() => setActiveMarker(null)}
            >
              <div dangerouslySetInnerHTML={{ 
                __html: markers.find(m => m.id === activeMarker)?.content || '' 
              }} />
            </InfoWindow>
          )}
        </GoogleMap>
      </LoadScript>
    </div>
  );
};

export default RetailerMap;