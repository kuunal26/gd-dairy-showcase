'use client';
// The customer puts a pin on their own door, on an OpenStreetMap map. No key and no card.
// OpenStreetMap's free services have rules we must keep: show the credit on the map, search only when
// the customer presses Search (never as they type), and at most one search a second.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LocateFixed, Search, X } from 'lucide-react';
import type { Map as LeafletMap } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './pin-picker.css';
import { HUB, RADIUS_KM, distanceKm } from '@/lib/rules';
import { getLang, tr } from '@/lib/i18n';

type Pin = { lat: number; lng: number };
type Place = Pin & { id: number; name: string; area: string; zoom: number };

// About 25 km around the hub: Satara town and the villages next to it.
const SEARCH_BOX = [HUB.lng - 0.24, HUB.lat + 0.22, HUB.lng + 0.24, HUB.lat - 0.22].join(',');
const found = new Map<string, Place[]>();
let lastSearch = 0;

async function searchPlaces(text: string, lang: string): Promise<Place[]> {
  const key = `${lang}:${text.toLowerCase()}`;
  const earlier = found.get(key);
  if (earlier) return earlier;
  const wait = lastSearch + 1100 - Date.now();
  if (wait > 0) await new Promise((done) => setTimeout(done, wait));
  lastSearch = Date.now();

  const query = new URLSearchParams({
    q: text,
    format: 'jsonv2',
    limit: '6',
    countrycodes: 'in',
    viewbox: SEARCH_BOX,
    bounded: '1',
    'accept-language': lang === 'mr' ? 'mr,en' : 'en',
  });
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 12000);
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${query}`, { signal: stop.signal });
    if (!response.ok) throw new Error(`search ${response.status}`);
    const rows: any[] = await response.json();
    const places = rows.map((row) => {
      const parts = String(row.display_name || '').split(', ');
      const type = String(row.addresstype || row.type || '');
      return {
        id: Number(row.place_id),
        lat: Number(row.lat),
        lng: Number(row.lon),
        name: row.name || parts[0] || text,
        area: parts.slice(1, 4).join(', '),
        zoom: /^(city|town|county|state_district)$/.test(type) ? 14 : /^(suburb|neighbourhood|quarter|village|hamlet|city_district|administrative)$/.test(type) ? 16 : 17,
      };
    });
    found.set(key, places);
    return places;
  } finally {
    clearTimeout(timer);
  }
}

export default function PinPicker({ start, onPick, onClose }: { start: Pin | null; onPick: (pin: Pin) => void; onClose: () => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  // Where the map should be, also before it has finished loading.
  const view = useRef<{ pin: Pin; zoom: number }>({ pin: start || HUB, zoom: start ? 18 : 13 });
  const touched = useRef(false);
  const closed = useRef(onClose);
  closed.current = onClose;

  const [center, setCenter] = useState<Pin>(start || HUB);
  // Until the customer has pointed at a place, "Use this spot" would save the shop's own address.
  const [aimed, setAimed] = useState(!!start);
  const [failed, setFailed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState('');
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);

  const aim = () => {
    touched.current = true;
    setAimed(true);
  };

  const show = (pin: Pin, zoom: number) => {
    view.current = { pin, zoom };
    setCenter(pin);
    map.current?.setView([pin.lat, pin.lng], zoom);
  };

  const locate = (asked: boolean) => {
    if (!navigator.geolocation) {
      if (asked) setNote(tr('This phone cannot share its location.'));
      return;
    }
    setLocating(true);
    setNote('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        // The automatic try must not move a map the customer is already using.
        if (!asked && touched.current) return;
        aim();
        show({ lat: pos.coords.latitude, lng: pos.coords.longitude }, 18);
      },
      () => {
        setLocating(false);
        if (asked) setNote(tr('Could not get your location. Allow location access and try again.'));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  // Closing goes through the history, so the phone's back button closes the map and not the screen under it.
  const close = () => {
    if (window.history.state?.gdPin) window.history.back();
    else closed.current();
  };

  useEffect(() => {
    if (!window.history.state?.gdPin) window.history.pushState({ ...window.history.state, gdPin: true }, '');
    const onBack = () => closed.current();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('popstate', onBack);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('popstate', onBack);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    let gone = false;
    import('leaflet')
      .then((module) => {
        if (gone || !holder.current) return;
        const L = (module as any).default || module;
        const { pin, zoom } = view.current;
        // Zooming keeps the pin where it is.
        const made: LeafletMap = L.map(holder.current, {
          center: [pin.lat, pin.lng],
          zoom,
          zoomControl: false,
          touchZoom: 'center',
          scrollWheelZoom: 'center',
          doubleClickZoom: 'center',
        });
        L.control.zoom({ position: 'topright' }).addTo(made);
        made.attributionControl.setPrefix(false);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
        }).addTo(made);
        L.circle([HUB.lat, HUB.lng], { radius: RADIUS_KM * 1000, color: '#137A3B', weight: 2, dashArray: '6 6', fillOpacity: 0.05, interactive: false }).addTo(made);
        made.on('move', () => {
          const now = made.getCenter();
          setCenter({ lat: now.lat, lng: now.lng });
        });
        made.on('dragstart', aim);
        made.on('click', (e) => {
          aim();
          setPlaces(null);
          made.panTo(e.latlng);
        });
        map.current = made;
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    if (!start) locate(false);
    return () => {
      gone = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = query.trim();
    if (text.length < 2 || searching) return;
    setSearching(true);
    setNote('');
    setPlaces(null);
    try {
      setPlaces(await searchPlaces(text, getLang()));
    } catch {
      setNote(tr('Could not search. Check your internet and try again.'));
    } finally {
      setSearching(false);
    }
  };

  const choose = (place: Place) => {
    aim();
    setPlaces(null);
    (document.activeElement as HTMLElement | null)?.blur();
    show({ lat: place.lat, lng: place.lng }, place.zoom);
  };

  const use = () => {
    onPick({ lat: Number(center.lat.toFixed(6)), lng: Number(center.lng.toFixed(6)) });
    close();
  };

  const km = distanceKm(HUB, center);

  return createPortal(
    <div className="gd-pin" role="dialog" aria-modal="true" aria-label={tr('Pin your door')}>
      <div className="gd-pin-head">
        <h2>{tr('Pin your door')}</h2>
        <button type="button" className="gd-pin-x" onClick={close} aria-label={tr('Close')}>
          <X size={20} />
        </button>
      </div>
      <form className="gd-pin-search" onSubmit={search} role="search">
        <input
          type="search"
          enterKeyHint="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr('Your area or landmark')}
          aria-label={tr('Your area or landmark')}
          maxLength={80}
        />
        <button type="submit" className="gd-btn gd-btn--primary" disabled={searching || query.trim().length < 2}>
          <Search size={16} />
          {tr(searching ? 'Searching…' : 'Search')}
        </button>
      </form>

      <div className="gd-pin-stage">
        <div ref={holder} className="gd-pin-map" />
        {failed ? (
          <>
            <p className="gd-pin-failed" role="alert">{tr('Could not load the map. Check your internet and try again.')}</p>
            <div className="gd-pin-gps">
              <button type="button" className="gd-btn" onClick={() => locate(true)} disabled={locating}>
                <LocateFixed size={17} />
                {tr(locating ? 'Getting your location…' : 'Use my current location')}
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="gd-pin-dot" aria-hidden />
            <div className="gd-pin-gps">
              <button type="button" className="gd-btn" onClick={() => locate(true)} disabled={locating}>
                <LocateFixed size={17} />
                {tr(locating ? 'Getting your location…' : 'Use my current location')}
              </button>
            </div>
            <svg className="gd-pin-mark" width="38" height="48" viewBox="0 0 38 48" aria-hidden>
              <path d="M19 47C19 47 36 29.4 36 18A17 17 0 1 0 2 18C2 29.4 19 47 19 47Z" fill="#137A3B" stroke="#fff" strokeWidth="2.5" />
              <circle cx="19" cy="18" r="6" fill="#fff" />
            </svg>
          </>
        )}
        {places && (
          <div className="gd-pin-places" aria-live="polite">
            {places.length === 0 && <p>{tr('No place found with that name. Try a landmark nearby, or drag the map to your home.')}</p>}
            {places.map((place) => (
              <button type="button" key={place.id} onClick={() => choose(place)}>
                <b>{place.name}</b>
                <span>{place.area}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="gd-pin-foot">
        <p className={`gd-pin-state ${!aimed ? '' : km <= RADIUS_KM ? 'is-in' : 'is-out'}`} aria-live="polite">
          {!aimed
            ? tr('Search your area or drag the map until the pin is on your door.')
            : km <= RADIUS_KM
            ? tr('✓ Inside our delivery area. Check that the pin is on your door.')
            : tr('Outside our delivery area: {km} km from Market Road.', { km: km.toFixed(1) })}
        </p>
        {note && <p className="gd-pin-note" role="alert">{note}</p>}
        <button type="button" className="gd-btn gd-btn--primary gd-btn--block" onClick={use} disabled={!aimed}>
          {tr('Use this spot')}
        </button>
      </div>
    </div>,
    document.body
  );
}
