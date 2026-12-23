// A delivery round written for people: "Today, evening 5:30–7:30 PM", "Tomorrow, morning 6–9 AM", "Tue 15 Dec, morning 6–9 AM".
// Customer screens show it in the chosen language; the staff screens never switch language, so they always read English.
import { tr } from './i18n';
import { Round, addDays, ist, roundOf } from './rules';

const dayName = (i: number) => [tr('Sun'), tr('Mon'), tr('Tue'), tr('Wed'), tr('Thu'), tr('Fri'), tr('Sat')][i];
const monthName = (i: number) =>
  [tr('Jan'), tr('Feb'), tr('Mar'), tr('Apr'), tr('May'), tr('Jun'), tr('Jul'), tr('Aug'), tr('Sep'), tr('Oct'), tr('Nov'), tr('Dec')][i];

export function roundText(round: Round, now: number = Date.now()): string {
  const today = ist(now).date;
  let day: string;
  if (round.date === today) day = tr('Today');
  else if (round.date === addDays(today, 1)) day = tr('Tomorrow');
  else {
    const d = new Date(round.date + 'T00:00:00Z');
    day = `${dayName(d.getUTCDay())} ${d.getUTCDate()} ${monthName(d.getUTCMonth())}`;
  }
  return `${day}, ${tr(round.slot === 'MORNING' ? 'morning 6–9 AM' : 'evening 5:30–7:30 PM')}`;
}

/** The round an order was given (orders placed while instant delivery is paused), written for people; '' for any other order. */
export function orderRoundText(order: { deliveryType?: string; estimatedDeliveryTime?: string } | null | undefined, now?: number): string {
  const round = order?.deliveryType === 'SCHEDULED_ROUND' ? roundOf(order.estimatedDeliveryTime) : null;
  return round ? roundText(round, now) : '';
}

/** Sort key: earliest round first; orders with no round (instant orders) first of all. */
export const roundSortKey = (order: { estimatedDeliveryTime?: string } | null | undefined) => String(order?.estimatedDeliveryTime ?? '');
