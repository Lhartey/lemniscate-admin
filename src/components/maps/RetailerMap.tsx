"use client";
import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { User } from '@/lib/api';

// Dynamically import Leaflet components to avoid SSR issues
const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
);
const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
);
const Popup = dynamic(
  () => import('react-leaflet').then((mod) => mod.Popup),
  { ssr: false }
);

interface RetailerMapProps {
  retailers: User[];
  loading?: boolean;
  height?: number;
}

interface MarkerData {
  id: string;
  position: [number, number]; // [lat, lng] format for Leaflet
  title: string;
  content: React.ReactNode;
  type: 'retailer' | 'user';
}

const RetailerMap: React.FC<RetailerMapProps> = ({ 
  retailers, 
  loading = false, 
  height = 400 
}) => {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [markers, setMarkers] = useState<MarkerData[]>([]);
  const [leafletLoaded, setLeafletLoaded] = useState(false);

  // Load Leaflet CSS and create custom icons
  useEffect(() => {
    const loadLeaflet = async () => {
      if (typeof window !== 'undefined') {
        // Import Leaflet CSS
        const leafletStyles = document.createElement('link');
        leafletStyles.rel = 'stylesheet';
        leafletStyles.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(leafletStyles);
        
        // Import Leaflet and fix default markers
        const L = await import('leaflet');
        
        // Fix for default markers in Webpack
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete (L.Icon.Default.prototype as unknown as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: await import('leaflet/dist/images/marker-icon-2x.png').then(m => m.default),
          iconUrl: await import('leaflet/dist/images/marker-icon.png').then(m => m.default),
          shadowUrl: await import('leaflet/dist/images/marker-shadow.png').then(m => m.default),
        });
        
        setLeafletLoaded(true);
      }
    };
    
    loadLeaflet();
  }, []);

  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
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
  const center: [number, number] = React.useMemo(() => {
    // Default center (Accra, Ghana coordinates)
    const DEFAULT_CENTER: [number, number] = [5.6037, -0.1870];
    const validRetailers = retailers.filter(retailer =>
      retailer.retailer_profile?.latitude && retailer.retailer_profile?.longitude
    );

    if (validRetailers.length === 0) {
      // Use user's location if available, otherwise default to Accra
      return userLocation || DEFAULT_CENTER;
    }

    const avgLat = validRetailers.reduce((sum, retailer) =>
      sum + retailer.retailer_profile!.latitude, 0
    ) / validRetailers.length;

    const avgLng = validRetailers.reduce((sum, retailer) =>
      sum + retailer.retailer_profile!.longitude, 0
    ) / validRetailers.length;

    // Ensure we have valid coordinates
    if (!isFinite(avgLat) || !isFinite(avgLng)) {
      return DEFAULT_CENTER;
    }

    return [avgLat, avgLng];
  }, [retailers, userLocation]);

  // Create custom icons
  const createCustomIcon = useCallback(async (iconUrl: string, isUser: boolean = false) => {
    if (typeof window !== 'undefined') {
      const L = await import('leaflet');
      return new L.Icon({
        iconUrl: iconUrl,
        iconSize: isUser ? [25, 25] : [32, 32],
        iconAnchor: isUser ? [12, 12] : [16, 32],
        popupAnchor: [0, isUser ? -12 : -32],
        shadowUrl: undefined, // No shadow for custom icons
      });
    }
    return null;
  }, []);

  // Prepare markers data
  useEffect(() => {
    const prepareMarkers = async () => {
      const allMarkers: MarkerData[] = [];

      // Add user location marker if available
      if (userLocation) {
        allMarkers.push({
          id: 'user-location',
          position: userLocation,
          title: 'Your Location',
          type: 'user',
          content: (
            <div className="p-2 min-w-[150px]">
              <h3 className="font-bold text-lg text-gray-900 mb-2">
                📍 Your Location
              </h3>
              <p className="text-sm text-gray-600">
                Current position
              </p>
            </div>
          )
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
            position: [
              retailer.retailer_profile!.latitude,
              retailer.retailer_profile!.longitude
            ],
            title: retailer.retailer_profile!.full_name,
            type: 'retailer',
            content: (
              <div className="p-2 min-w-[200px]">
                <h3 className="font-bold text-lg text-gray-900 mb-2">
                  {retailer.retailer_profile!.full_name}
                </h3>
                <div className="text-sm text-gray-600 space-y-1">
                  <p><strong>Region:</strong> {retailer.retailer_profile!.region}</p>
                  <p><strong>Address:</strong> {retailer.retailer_profile!.address}</p>
                  <p><strong>Contact:</strong> {retailer.retailer_profile!.retailer_contact_number}</p>
                  <p><strong>Machine:</strong> {retailer.retailer_profile!.assigned_machine_number}</p>
                </div>
              </div>
            )
          });
        });

      setMarkers(allMarkers);
    };

    if (leafletLoaded) {
      prepareMarkers();
    }
  }, [retailers, userLocation, leafletLoaded]);

  // Custom Marker Component
  const CustomMarker: React.FC<{ markerData: MarkerData }> = ({ markerData }) => {
    const [icon, setIcon] = useState<unknown>(null);

    useEffect(() => {
      const loadIcon = async () => {
        if (markerData.type === 'user') {
          // Create a green circle icon for user location
          const userIcon = await createCustomIcon(
            'data:image/svg+xml;base64,' + btoa(`
              <svg width="25" height="25" viewBox="0 0 25 25" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12.5" cy="12.5" r="12" fill="#10B981" stroke="white" stroke-width="2"/>
                <circle cx="12.5" cy="12.5" r="5" fill="white"/>
              </svg>
            `),
            true
          );
          setIcon(userIcon);
        } else {
          // Use the POS marker for retailers
          const retailerIcon = await createCustomIcon('/images/map/pos-marker.png', false);
          setIcon(retailerIcon);
        }
      };

      loadIcon();
    }, [markerData.type]);

    if (!icon) return null;

    return (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
  <Marker position={markerData.position} icon={icon as unknown as any}>
        <Popup>
          {markerData.content}
        </Popup>
      </Marker>
    );
  };

  if (loading || locationLoading || !leafletLoaded) {
    return (
      <div className="flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-lg" style={{ height: `${height}px` }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <span className="text-gray-600 dark:text-gray-400">
            {!leafletLoaded ? 'Loading map...' : locationLoading ? 'Getting your location...' : 'Loading retailer locations...'}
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
      <MapContainer
        center={center}
        zoom={8}
        style={{ height: '100%', width: '100%' }}
        className="z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {markers.map((marker) => (
          <CustomMarker key={marker.id} markerData={marker} />
        ))}
      </MapContainer>
    </div>
  );
};

export default RetailerMap;