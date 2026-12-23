'use client';

import { Camera, KeyRound, Navigation, Phone } from 'lucide-react';
import React, { useState } from 'react';
import { RouteStop, DailyRoute } from '@/lib/models';
import GoogleMapWrapper, { SATARA_LOCATIONS } from '@/components/maps/GoogleMapWrapper';

interface RiderMapViewProps {
  route: DailyRoute | null;
  activeStop?: RouteStop | null;
  onCompleteDelivery: (stop: RouteStop) => void;
}

export default function RiderMapView({
  route,
  activeStop,
  onCompleteDelivery,
}: RiderMapViewProps) {
  const pendingStops = route?.stops.filter((s) => s.status === 'PENDING') || [];
  const currentStop = activeStop || pendingStops[0] || route?.stops[0];

  const [mapMode, setMapMode] = useState<'google' | 'satellite' | 'radar'>('google');

  if (!currentStop) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p className="text-sm font-medium">No delivery stop on this route.</p>
      </div>
    );
  }

  const isInstant = currentStop.proofType === 'OTP';

  // Real or fallback coordinates for active stop
  const stopLat = currentStop.lat || (currentStop.stopNumber === 1 ? 17.6870 : currentStop.stopNumber === 2 ? 17.6860 : 17.6830);
  const stopLng = currentStop.lng || (currentStop.stopNumber === 1 ? 74.0060 : currentStop.stopNumber === 2 ? 74.0050 : 74.0010);

  const destinationLocation = {
    lat: stopLat,
    lng: stopLng,
    title: `Stop #${currentStop.stopNumber}: ${currentStop.customerName}`,
    address: `${currentStop.flat ? `Flat ${currentStop.flat}, ` : ''}${currentStop.society || currentStop.address}, Satara`,
  };

  const riderLocation = {
    lat: 17.6815,
    lng: 74.0005,
    title: 'Your EV Delivery Scooter',
  };

  const googleMapsNavUrl = `https://www.google.com/maps/dir/?api=1&origin=${SATARA_LOCATIONS.hub.lat},${SATARA_LOCATIONS.hub.lng}&destination=${stopLat},${stopLng}&travelmode=two_wheeler`;

  const phone = currentStop.customerPhone || currentStop.phone;
  const btn = 'h-11 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition-colors';

  return (
    <div className="flex flex-col h-[calc(100dvh-8.5rem)] min-h-[480px] text-[#0C2B1C]">
      {/* ─── MAP ─── */}
      <div className="relative flex-1 min-h-0 bg-slate-200">
        <GoogleMapWrapper
          key={mapMode}
          origin={SATARA_LOCATIONS.hub}
          destination={destinationLocation}
          riderLocation={riderLocation}
          zoom={15}
          initialMode={mapMode === 'satellite' ? 'satellite' : 'roadmap'}
          showNavigationButton={false}
          showControls={false}
          className="w-full h-full"
          title={`Delivery to ${currentStop.customerName}`}
        />
        <div className="absolute top-3 left-3 flex p-1 rounded-xl bg-white/95 shadow-sm text-xs" role="tablist" aria-label="Map type">
          {(['google', 'satellite'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={mapMode === mode}
              onClick={() => setMapMode(mode)}
              className={`h-8 px-3 rounded-lg ${mapMode === mode ? 'bg-[#0C2B1C] text-white font-medium' : 'text-slate-600'}`}
            >
              {mode === 'google' ? 'Map' : 'Satellite'}
            </button>
          ))}
        </div>
        <span className="absolute top-3 right-3 h-10 px-3 rounded-xl bg-white/95 shadow-sm text-xs font-medium flex items-center">
          Stop {currentStop.stopNumber}{route?.totalStops ? ` of ${route.totalStops}` : ''}
        </span>
      </div>

      {/* ─── CURRENT STOP ─── */}
      <section className="bg-white border-t border-slate-200 rounded-t-3xl -mt-5 relative z-10 p-4 space-y-3">
        <div>
          <p className="text-xs text-slate-500">{isInstant ? 'Handover with OTP' : 'Silent bag drop'}</p>
          <h3 className="text-lg font-semibold truncate">{currentStop.customerName}</h3>
          <p className="text-sm text-slate-600">
            {currentStop.flat ? `${currentStop.flat}, ` : ''}{currentStop.wing ? `Wing ${currentStop.wing}, ` : ''}{currentStop.society || currentStop.address}
          </p>
          <p className="text-xs text-slate-500 mt-1">{currentStop.items}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {phone ? (
            <a href={`tel:${phone}`} className={`${btn} bg-slate-100 hover:bg-slate-200`}>
              <Phone className="w-4 h-4" aria-hidden="true" /> Call
            </a>
          ) : (
            <span className={`${btn} bg-slate-50 text-slate-400`}>No phone</span>
          )}
          <a href={googleMapsNavUrl} target="_blank" rel="noopener noreferrer" className={`${btn} bg-slate-100 hover:bg-slate-200`}>
            <Navigation className="w-4 h-4" aria-hidden="true" /> Directions
          </a>
        </div>
        <button
          type="button"
          onClick={() => onCompleteDelivery(currentStop)}
          className={`${btn} w-full h-12 bg-[#137A3B] hover:bg-[#0F6230] text-white font-semibold`}
        >
          {isInstant ? <KeyRound className="w-4 h-4" aria-hidden="true" /> : <Camera className="w-4 h-4" aria-hidden="true" />}
          {isInstant ? 'Verify OTP' : 'Drop & take photo'}
        </button>
      </section>
    </div>
  );
}
