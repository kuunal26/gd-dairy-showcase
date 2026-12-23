// GD Dairy business rules (agreed with the owner on 1 December 2026).
// The server uses a generated copy (cashfree-proxy/api/_rules.js): after any change run
// `node gen-catalog.js` in apps/cashfree-proxy and publish BOTH the server and the site.
// Keep this file free of imports.

// Listed in the app but not sold yet. The app hides their products from the lists and the server refuses them.
export const COMING_SOON_CATEGORIES = ['Fruits & Vegetables'];

// Instant (15-minute) delivery is PAUSED while the business is starting (owner's decision, 16 December 2026):
// every product order goes out with the next milk round. Set this to true to bring instant orders back, run
// `node gen-catalog.js` in apps/cashfree-proxy, and publish BOTH the server and the site (HANDOVER 11y).
export const INSTANT_DELIVERY = false;

export const DELIVERY_FEE = 20; // instant orders only (paused); delivery with a round is free, and so are milk plans
export const FREE_DELIVERY_ABOVE = 199;
export const MIN_INSTANT_ORDER = 50; // minimum for a product order

export const HUB = { lat: 17.6976, lng: 74.0223, name: 'Hub Building, Market Road' };
export const RADIUS_KM = 4;

export const MORNING_LABEL = '6–9 AM';
export const EVENING_LABEL = '5:30–7:30 PM';
export type Slot = 'MORNING' | 'EVENING';
export const SLOTS: Slot[] = ['MORNING', 'EVENING'];
/** When each round starts (Indian time): an order placed before this goes out with that round. */
export const ROUND_START: Record<Slot, string> = { MORNING: '06:00', EVENING: '17:30' };

// Cash on delivery (owner's request, 22 December 2026). The customer pays the rider in cash at the door. What the rider
// collects is added to the rider's cash balance, which the warehouse clears when the rider hands the cash over.
export const COD_MAX_ORDER = 3000; // the largest order that can be paid in cash
export const COD_MAX_OPEN_ORDERS = 2; // cash orders one customer can have waiting at the same time

export const RIDER_PAY_INSTANT = 20;
export const RIDER_PAY_PER_LITRE = 5;

export const COINS_PER_RUPEE_SPENT = 1;
export const COINS_PER_RUPEE_VALUE = 100;
export const MIN_REDEEM_COINS = 500;

export const MIN_DAYS_BALANCE_TO_START = 1; // owner's decision, 16 December 2026 (was 2)

/** Milk that can go in a plan: catalogue product id and its 1 L / 500 mL prices. */
export const PLAN_MILK = [
  { productId: '0', name: 'Cow Milk', litre: 73, half: 37 },
  { productId: '1', name: 'Buffalo Milk', litre: 85, half: 43 },
  { productId: '16', name: 'Desi Cow Milk', litre: 100, half: 50 },
];

export type Schedule = 'DAILY' | 'ALTERNATE_DAYS' | 'WEEKDAYS';

export interface PlanLine {
  slot: Slot;
  productId: string;
  litres: number; // steps of 0.5
}

export function lineAmount(line: PlanLine): number {
  const milk = PLAN_MILK.find((m) => m.productId === line.productId);
  if (!milk) return 0;
  const whole = Math.floor(line.litres);
  return whole * milk.litre + (line.litres - whole >= 0.5 ? milk.half : 0);
}

export const linesAmount = (lines: PlanLine[]) => lines.reduce((sum, l) => sum + lineAmount(l), 0);

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Null when the pin can be served, else the reason to show. */
export function areaProblem(pin: { lat: number; lng: number } | null | undefined): string | null {
  if (!pin || !Number.isFinite(pin.lat) || !Number.isFinite(pin.lng)) {
    return 'Add your exact location (map pin) so we can deliver.';
  }
  const km = distanceKm(HUB, pin);
  return km <= RADIUS_KM
    ? null
    : `Sorry, we deliver within ${RADIUS_KM} km of ${HUB.name}. Your location is ${km.toFixed(1)} km away.`;
}

// The delivery fee of a product order. Delivery with a round costs nothing (owner, 16 December 2026).
export const instantFee = (subtotal: number) => (!INSTANT_DELIVERY || subtotal > FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE);

// ─── Indian time ───
export function ist(now: number = Date.now()) {
  const d = new Date(now + 330 * 60000);
  return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Morning changes close at 9 PM the night before; evening changes at 3 PM the same day. */
export function firstChangeableDate(slot: Slot, now: number = Date.now()): string {
  const { date, minutes } = ist(now);
  if (slot === 'EVENING') return minutes < 15 * 60 ? date : addDays(date, 1);
  return addDays(date, minutes < 21 * 60 ? 1 : 2);
}

export const isLocked = (date: string, slot: Slot, now: number = Date.now()) => date < firstChangeableDate(slot, now);

export function scheduleIncludes(schedule: Schedule, startDate: string, date: string): boolean {
  if (date < startDate) return false;
  if (schedule === 'DAILY') return true;
  const day = new Date(date + 'T00:00:00Z').getUTCDay();
  if (schedule === 'WEEKDAYS') return day >= 1 && day <= 5;
  const gap = Math.round((Date.parse(date) - Date.parse(startDate)) / 86400000);
  return gap % 2 === 0;
}

// ─── Delivery rounds for product orders ───
export interface Round {
  date: string; // YYYY-MM-DD, Indian time
  slot: Slot;
}

/** The round a product order placed now goes out with: the first one that has not started yet. */
export function nextRound(now: number = Date.now()): Round {
  const { date, minutes } = ist(now);
  const start = (slot: Slot) => Number(ROUND_START[slot].slice(0, 2)) * 60 + Number(ROUND_START[slot].slice(3));
  if (minutes < start('MORNING')) return { date, slot: 'MORNING' };
  if (minutes < start('EVENING')) return { date, slot: 'EVENING' };
  return { date: addDays(date, 1), slot: 'MORNING' };
}

/** The moment a round starts, with the Indian offset. The server keeps it on the order (`estimatedDeliveryTime`). */
export const roundStart = (round: Round) => `${round.date}T${ROUND_START[round.slot]}:00+05:30`;

/** The round kept on an order by `roundStart`; null for anything else (an instant order, an older order). */
export function roundOf(estimatedDeliveryTime: unknown): Round | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(06:00|17:30):00\+05:30$/.exec(String(estimatedDeliveryTime ?? ''));
  return m ? { date: m[1], slot: m[2] === ROUND_START.MORNING ? 'MORNING' : 'EVENING' } : null;
}

/**
 * Instant orders: 8 AM to 8 PM, closed during the milk rounds. Between 8 and 9 AM the store
 * opens only once every morning milk delivery is done.
 * While instant delivery is paused (INSTANT_DELIVERY) orders are taken at any hour: they wait for the next round.
 */
export function storeStatus(morningRoundDone: boolean, now: number = Date.now()): { open: boolean; message: string } {
  if (!INSTANT_DELIVERY) return { open: true, message: '' };
  const m = ist(now).minutes;
  const at = (h: number, min = 0) => h * 60 + min;
  const open = (m >= at(8) && m < at(9) && morningRoundDone) || (m >= at(9) && m < at(17, 30)) || (m >= at(19, 30) && m < at(20));
  if (open) return { open: true, message: '' };
  let next = 'tomorrow at 8 AM';
  if (m < at(8)) next = 'today at 8 AM';
  else if (m < at(9)) next = 'as soon as the morning milk round finishes (9 AM at the latest)';
  else if (m >= at(17, 30) && m < at(19, 30)) next = 'today at 7:30 PM';
  return { open: false, message: `Instant orders are closed now. They open ${next}.` };
}
