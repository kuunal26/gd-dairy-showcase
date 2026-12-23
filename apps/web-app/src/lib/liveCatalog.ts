'use client';

// The live price list in the customer app.
//
// The product list in baseline/demo.ts holds the prices as they were when the app was built. The admin panel
// (Products & prices) publishes a newer list to the server; this file fetches it, lays it over that product list
// and tells the screens to redraw, so a price change reaches customers within about a minute without a new
// release. If the list cannot be fetched, the last one received (kept in the browser) or the built-in prices are
// used. The server charges from the same list and refuses an order whose total the screen got wrong
// (PRICE_CHANGED), so a screen that is a little behind can never charge a different price than it showed.
import { useEffect, useSyncExternalStore } from 'react';
import { products } from '@/baseline/demo';
import { PLAN_MILK } from '@/lib/rules';

export const CATALOG_URL = 'https://YOUR-SERVER.vercel.app/api/catalog';
const CACHE_KEY = 'gd_catalog';
const REFRESH_MS = 60_000;

export interface LivePack {
  unit: string;
  price: number;
  available: boolean;
}
export interface LiveProduct {
  available: boolean;
  packs: LivePack[];
}
export interface LiveCatalog {
  version: number;
  publishedAt?: string | null;
  source?: string;
  products: Record<string, LiveProduct>;
}

let stamp = 0; // changes whenever the product list changes, so screens redraw
let lastFetch = 0;
let inflight: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const getStamp = () => stamp;

const validPack = (p: any): p is LivePack =>
  !!p && typeof p.unit === 'string' && p.unit.length > 0 && typeof p.price === 'number' && Number.isFinite(p.price) && p.price >= 0 && typeof p.available === 'boolean';

/** A string that changes only when something a customer can see changes. */
const fingerprint = () =>
  JSON.stringify([
    products.map((p) => [p.available !== false, p.unit, p.price, (p.variants || []).map((v) => [v.unit, v.price, v.available !== false])]),
    PLAN_MILK.map((m) => [m.litre, m.half]),
  ]);

/**
 * Lays a published list over the built-in product list. Products and packs keep their place (a cart line is a
 * product number plus a pack number), a damaged entry is ignored, and a product the list does not mention keeps
 * its built-in prices. Returns true when something visible changed.
 */
export function applyLiveCatalog(list: LiveCatalog): boolean {
  if (!list || typeof list !== 'object' || !list.products || typeof list.products !== 'object') return false;
  const before = fingerprint();
  for (const product of products) {
    const live = list.products[String(product.id)];
    if (!live || typeof live.available !== 'boolean' || !Array.isArray(live.packs) || live.packs.length < 1 || !live.packs.every(validPack)) continue;
    const packs = live.packs;
    product.available = live.available;
    product.unit = packs[0].unit;
    product.price = packs[0].price;
    product.variants = packs.length > 1 ? packs.map((k) => ({ unit: k.unit, price: k.price, available: k.available })) : undefined;
  }
  // Milk plans charge the 1 litre and 500 mL prices of the three milks.
  for (const milk of PLAN_MILK) {
    const packs = list.products[milk.productId]?.packs;
    const litre = packs?.find((k) => k?.unit === '1 Litre');
    const half = packs?.find((k) => k?.unit === '500 mL');
    if (litre && half && validPack(litre) && validPack(half)) {
      milk.litre = litre.price;
      milk.half = half.price;
    }
  }
  const changed = fingerprint() !== before;
  if (changed) {
    stamp += 1;
    listeners.forEach((fn) => fn());
  }
  return changed;
}

const remember = (list: LiveCatalog) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(list));
  } catch {}
};

/** The list received last time on this device (used straight away, before the network answers). */
export function applyRememberedCatalog(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    return saved ? applyLiveCatalog(saved) : false;
  } catch {
    return false;
  }
}

/**
 * Fetches the live list. Without `force` it asks at most every 15 seconds; `force` (after a price problem, or
 * when the admin panel needs the latest) always asks. Returns true when something changed on screen.
 */
export function refreshCatalog(force = false): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (inflight) return inflight;
  if (!force && Date.now() - lastFetch < 15_000) return Promise.resolve(false);
  inflight = (async () => {
    try {
      const res = await fetch(force ? `${CATALOG_URL}?fresh=1&t=${Date.now()}` : CATALOG_URL, { cache: 'no-store' });
      if (!res.ok) return false;
      const data = await res.json();
      if (!data || data.success !== true) return false;
      lastFetch = Date.now();
      const changed = applyLiveCatalog(data);
      // Only a list the admin published is kept for next time. The built-in prices come with every app update.
      if (data.source === 'published') remember(data);
      return changed;
    } catch {
      return false; // offline or the server is busy: keep the prices already on screen
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** Redraws the screen that calls it whenever the product list changes. */
export const useCatalogStamp = () => useSyncExternalStore(subscribe, getStamp, () => 0);

/** Starts keeping the product list current: now, every minute while the page is open, and when it is shown again. */
export function useCatalogSync() {
  useEffect(() => {
    applyRememberedCatalog();
    refreshCatalog(true);
    const tick = () => {
      if (document.visibilityState === 'visible') refreshCatalog();
    };
    const timer = setInterval(tick, REFRESH_MS);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return useCatalogStamp();
}
