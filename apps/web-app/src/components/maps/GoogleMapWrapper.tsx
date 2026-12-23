'use client';

import React, { useState, useEffect, useRef } from 'react';

export interface MapLocation {
  lat: number;
  lng: number;
  title?: string;
  address?: string;
  icon?: 'hub' | 'rider' | 'customer';
}

export interface GoogleMapWrapperProps {
  origin?: MapLocation;
  destination?: MapLocation;
  riderLocation?: MapLocation;
  waypoints?: MapLocation[];
  zoom?: number;
  height?: string | number;
  className?: string;
  showNavigationButton?: boolean;
  showControls?: boolean;
  initialMode?: 'roadmap' | 'satellite';
  title?: string;
}

// Default fallback locations for Satara
export const SATARA_LOCATIONS = {
  hub: {
    lat: 17.6976,
    lng: 74.0223,
    title: 'GD Dairy Central Warehouse & Chiller Hub',
    address: '17, Hub Building, Land Record Society, Market Road, Khed, Maharashtra 415001 (M2XC+2W Khed)',
    plusCode: 'M2XC+2W Khed, Maharashtra',
  },
  powaiNaka: {
    lat: 17.6870,
    lng: 74.0060,
    title: 'Powai Naka Delivery Point',
    address: 'Powai Naka, Satara 415001',
  },
  sadarBazar: {
    lat: 17.6860,
    lng: 74.0050,
    title: 'Market Road Delivery Point',
    address: 'Market Road, Satara 415001',
  },
  godoli: {
    lat: 17.6830,
    lng: 74.0010,
    title: 'Godoli Delivery Point',
    address: 'Godoli Chowk, Satara 415002',
  },
};

declare global {
  interface Window {
    google?: any;
    initGoogleMapsCallback?: () => void;
  }
}

export default function GoogleMapWrapper({
  origin = SATARA_LOCATIONS.hub,
  destination = SATARA_LOCATIONS.powaiNaka,
  riderLocation,
  zoom = 14,
  height = '100%',
  className = '',
  showNavigationButton = true,
  showControls = true,
  initialMode = 'roadmap',
  title = 'Satara Delivery Route Map',
}: GoogleMapWrapperProps) {
  const [mapType, setMapType] = useState<'roadmap' | 'satellite'>(initialMode);
  const [trafficEnabled, setTrafficEnabled] = useState(false);
  const [useJsApi, setUseJsApi] = useState(false);
  const [apiLoaded, setApiLoaded] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const trafficLayerRef = useRef<any>(null);
  const directionsRendererRef = useRef<any>(null);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  // Compute Turn-by-Turn Google Maps deep-link
  const googleMapsNavUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&travelmode=two_wheeler`;

  // Compute Free Embed iframe URL (Requires zero API key, 100% free forever)
  const getEmbedUrl = () => {
    const isSatellite = mapType === 'satellite';
    const typeParam = isSatellite ? '&t=k' : '';

    if (origin && destination) {
      // Directions embed
      return `https://maps.google.com/maps?saddr=${origin.lat},${origin.lng}&daddr=${destination.lat},${destination.lng}&hl=en&z=${zoom}${typeParam}&output=embed`;
    }
    const target = destination || origin;
    return `https://maps.google.com/maps?q=${target.lat},${target.lng}&hl=en&z=${zoom}${typeParam}&output=embed`;
  };

  // Attempt to load official Google Maps JavaScript API if key is present
  useEffect(() => {
    if (!apiKey) {
      setUseJsApi(false);
      return;
    }

    if (window.google?.maps) {
      setUseJsApi(true);
      setApiLoaded(true);
      return;
    }

    const scriptId = 'google-maps-js-sdk';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry,places`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        setUseJsApi(true);
        setApiLoaded(true);
      };
      script.onerror = () => {
        console.warn('Google Maps JS API key failed or restricted. Falling back to free Google Maps Embed.');
        setUseJsApi(false);
      };
      document.head.appendChild(script);
    }
  }, [apiKey]);

  // Initialize interactive JS map when loaded
  useEffect(() => {
    if (!useJsApi || !apiLoaded || !mapContainerRef.current || !window.google?.maps) return;

    try {
      const google = window.google;
      const center = destination ? { lat: destination.lat, lng: destination.lng } : { lat: origin.lat, lng: origin.lng };

      const map = new google.maps.Map(mapContainerRef.current, {
        center,
        zoom,
        mapTypeId: mapType === 'satellite' ? google.maps.MapTypeId.HYBRID : google.maps.MapTypeId.ROADMAP,
        disableDefaultUI: false,
        zoomControl: true,
        streetViewControl: false,
        fullscreenControl: false,
        styles: mapType === 'roadmap' ? [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'on' }],
          },
        ] : [],
      });

      mapInstanceRef.current = map;

      // Directions Service
      const directionsService = new google.maps.DirectionsService();
      const directionsRenderer = new google.maps.DirectionsRenderer({
        map,
        suppressMarkers: false,
        polylineOptions: {
          strokeColor: '#0083D1',
          strokeWeight: 5,
          strokeOpacity: 0.85,
        },
      });
      directionsRendererRef.current = directionsRenderer;

      directionsService.route(
        {
          origin: { lat: origin.lat, lng: origin.lng },
          destination: { lat: destination.lat, lng: destination.lng },
          travelMode: google.maps.TravelMode.DRIVING,
        },
        (result: any, status: string) => {
          if (status === 'OK') {
            directionsRenderer.setDirections(result);
          }
        }
      );

      // Add Rider marker if available
      if (riderLocation) {
        new google.maps.Marker({
          position: { lat: riderLocation.lat, lng: riderLocation.lng },
          map,
          title: 'GD Dairy Delivery Scooter',
          icon: {
            url: 'https://cdn-icons-png.flaticon.com/512/3063/3063822.png',
            scaledSize: new google.maps.Size(36, 36),
          },
        });
      }
    } catch (err) {
      console.warn('Error rendering Google Maps JS API, falling back to embed:', err);
      setUseJsApi(false);
    }
  }, [useJsApi, apiLoaded, origin, destination, riderLocation, zoom, mapType]);

  // Handle traffic layer
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google?.maps) return;
    if (trafficEnabled) {
      if (!trafficLayerRef.current) {
        trafficLayerRef.current = new window.google.maps.TrafficLayer();
      }
      trafficLayerRef.current.setMap(mapInstanceRef.current);
    } else if (trafficLayerRef.current) {
      trafficLayerRef.current.setMap(null);
    }
  }, [trafficEnabled]);

  const handleRecenter = () => {
    if (mapInstanceRef.current && destination) {
      mapInstanceRef.current.panTo({ lat: destination.lat, lng: destination.lng });
      mapInstanceRef.current.setZoom(zoom);
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-900 shadow-sm ${className}`}
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    >
      {/* ─── TOP STATUS & CONTROL BAR ─── */}
      {showControls && (
        <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between pointer-events-auto">
          {/* Brand & Map Status Pill */}
          <div className="bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/15 flex items-center gap-2 shadow-lg text-white">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-bold text-[11px] text-slate-100 flex items-center gap-1">
              <span>🗺️ Google Maps</span>
              <span className="text-emerald-400 font-semibold text-[9px] uppercase tracking-wide bg-emerald-950/80 px-1.5 py-0.2 rounded border border-emerald-500/30">Free</span>
            </span>
            <span className="text-slate-400 text-xs">·</span>
            <span className="text-amber-300 font-medium text-[10px] truncate max-w-[130px]">
              {destination.title || destination.address || 'Satara Route'}
            </span>
          </div>

          {/* Map Controls */}
          <div className="flex items-center gap-1.5">
            {/* View Mode Toggle: Map vs Satellite */}
            <div className="bg-slate-900/85 backdrop-blur-md p-0.5 rounded-xl border border-white/15 flex items-center shadow-lg">
              <button
                type="button"
                onClick={() => setMapType('roadmap')}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                  mapType === 'roadmap'
                    ? 'bg-[#0083D1] text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Street Map"
              >
                Roadmap
              </button>
              <button
                type="button"
                onClick={() => setMapType('satellite')}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                  mapType === 'satellite'
                    ? 'bg-[#0083D1] text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Satellite View"
              >
                Satellite
              </button>
            </div>

            {/* Re-center */}
            {useJsApi && (
              <button
                type="button"
                onClick={handleRecenter}
                className="w-8 h-8 rounded-xl bg-slate-900/85 backdrop-blur-md border border-white/15 text-white flex items-center justify-center text-xs shadow-lg hover:bg-slate-800 transition-transform active:scale-95 cursor-pointer"
                title="Re-center Map"
              >
                🎯
              </button>
            )}
          </div>
        </div>
      )}

      {/* ─── MAP CANVAS (JS API OR FREE ZERO-KEY EMBED IFRAME) ─── */}
      {useJsApi ? (
        <div ref={mapContainerRef} className="w-full h-full" />
      ) : (
        <iframe
          title={title}
          width="100%"
          height="100%"
          frameBorder="0"
          style={{ border: 0 }}
          src={getEmbedUrl()}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="w-full h-full filter saturate-[1.05]"
        />
      )}

      {/* ─── BOTTOM FLOATING GOOGLE MAPS APP NAVIGATION CTA ─── */}
      {showNavigationButton && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 pointer-events-auto">
          <a
            href={googleMapsNavUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-xl bg-[#0083D1] hover:bg-[#0072B5] text-white text-xs font-black flex items-center justify-center gap-2 shadow-xl shadow-blue-900/40 transition-all hover:scale-[1.01] active:scale-[0.99] border border-white/20"
          >
            <span className="text-base">🧭</span>
            <span>Open in Google Maps App (Turn-by-Turn GPS)</span>
            <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-bold">2-Wheeler</span>
            <span>↗</span>
          </a>
        </div>
      )}
    </div>
  );
}
