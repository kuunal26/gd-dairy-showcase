'use client';

// "Do we deliver to you?" check, and a number to tell people outside the area when we reach them.
import React, { useEffect, useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { HUB, RADIUS_KM, INSTANT_DELIVERY, distanceKm } from '@/lib/rules';
import { tr } from '@/lib/i18n';
import { PHONE_BOX_MAX, tenDigits } from '@/lib/phone';
import { Icon } from './ui';

type Pin = { lat: number; lng: number };
const AREA_KEY = 'gd_area_ok';

export function AreaNotify({ pin, phone = '' }: { pin: Pin | null; phone?: string }) {
  const [number, setNumber] = useState(phone);
  const [state, setState] = useState<'idle' | 'saving' | 'done'>('idle');
  const [error, setError] = useState('');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(number)) return setError(tr('Enter a valid 10-digit mobile number.'));
    setState('saving');
    setError('');
    try {
      // Only an approximate area (about 1 km) is kept, for planning where to deliver next.
      await addDoc(collection(db, 'pre_registrations'), {
        phone: number,
        area: pin ? `${pin.lat.toFixed(2)}, ${pin.lng.toFixed(2)} · ${distanceKm(HUB, pin).toFixed(1)} km` : 'location not shared',
        createdAt: new Date().toISOString(),
        source: 'app_area_check',
      });
      setState('done');
    } catch {
      setState('idle');
      setError(tr('Could not save. Check your internet and try again.'));
    }
  };

  if (state === 'done') {
    return <p className="text-[13px] font-semibold text-[#176B49]">✓ {tr('Thank you. We will tell you when we reach your area.')}</p>;
  }
  return (
    <form onSubmit={save} className="flex flex-col gap-2">
      <span className="text-[13px] text-[#0C2B1C]">{tr('Leave your number and we will tell you when we reach your area.')}</span>
      <div className="flex gap-2">
        <input
          type="tel"
          inputMode="numeric"
          maxLength={PHONE_BOX_MAX}
          value={number}
          onChange={(e) => setNumber(tenDigits(e.target.value))}
          placeholder={tr('10-digit mobile number')}
          aria-label={tr('Mobile number')}
          className="h-11 min-w-0 flex-1 rounded-xl border border-[#d5ddcc] bg-white px-3 text-[15px] text-[#0C2B1C]"
        />
        <button type="submit" disabled={state === 'saving'} className="h-11 shrink-0 rounded-xl border-none bg-[#137A3B] px-4 text-[13px] font-bold text-white">
          {tr('Notify me')}
        </button>
      </div>
      {error && <span role="alert" className="text-xs font-semibold text-red-700">{error}</span>}
    </form>
  );
}

export function DeliveryCheck({ phone = '', hideWhenKnown = false }: { phone?: string; hideWhenKnown?: boolean }) {
  const [result, setResult] = useState<'idle' | 'checking' | 'yes' | 'no' | 'blocked'>('idle');
  const [pin, setPin] = useState<Pin | null>(null);
  // On the home screen the strip goes away once an earlier visit already answered "yes".
  const [known, setKnown] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(AREA_KEY)) {
        setResult('yes');
        setKnown(true);
      }
    } catch {}
  }, []);

  const check = () => {
    if (!navigator.geolocation) return setResult('blocked');
    setResult('checking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const inside = distanceKm(HUB, here) <= RADIUS_KM;
        setPin(here);
        setResult(inside ? 'yes' : 'no');
        try {
          inside ? localStorage.setItem(AREA_KEY, '1') : localStorage.removeItem(AREA_KEY);
        } catch {}
      },
      () => setResult('blocked'),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };

  if (hideWhenKnown && known) return null;

  return (
    <section className="gd-strip" aria-live="polite">
      <div className="flex items-center gap-3">
        <Icon name="map-pin" size={20} color="#137A3B" />
        <b className="min-w-0 flex-1 text-[13.5px]">
          {result === 'yes'
            ? INSTANT_DELIVERY ? tr('Yes, we deliver to you. Instant delivery in 15 minutes.') : tr('Yes, we deliver to you, morning and evening.')
            : result === 'no' && pin
            ? tr('Not yet: you are {km} km away. We deliver within {radius} km of Market Road.', { km: distanceKm(HUB, pin).toFixed(1), radius: RADIUS_KM })
            : result === 'blocked'
            ? tr('Allow location access to check. We deliver within {radius} km of Market Road.', { radius: RADIUS_KM })
            : tr('Do we deliver to you?')}
        </b>
        <button type="button" onClick={check} disabled={result === 'checking'} className="shrink-0 rounded-xl border border-[#cfe3c4] bg-[#eef6e2] px-3 py-2 text-[12.5px] font-bold text-[#0f5a2d]">
          {result === 'checking' ? tr('Checking…') : result === 'idle' ? tr('Check') : tr('Check again')}
        </button>
      </div>
      {(result === 'no' || result === 'blocked') && <AreaNotify pin={result === 'no' ? pin : null} phone={phone} />}
    </section>
  );
}
