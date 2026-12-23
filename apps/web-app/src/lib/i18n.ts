// One language at a time: English (default) or Marathi. The app re-renders when it changes.
import { MR } from './i18n-mr';

export type Lang = 'en' | 'mr';
export const LANG_KEY = 'gd_lang';

let current: Lang = 'en';
export const setCurrentLang = (lang: Lang) => {
  current = lang;
};
export const getLang = () => current;

/** Translates an English string. {name} placeholders are filled from vars. */
export function tr(text: string, vars?: Record<string, string | number>): string {
  let out = current === 'mr' ? MR[text] ?? text : text;
  if (vars) for (const key of Object.keys(vars)) out = out.split(`{${key}}`).join(String(vars[key]));
  return out;
}

/** Order status or delivery slot as saved by the server and staff apps, in the chosen language. */
export function statusText(status: string | undefined): string {
  const value = status || 'Confirmed';
  const out = /^Out for Delivery with (.+?)(?: · ETA \d+ mins)?$/.exec(value);
  if (out) return tr('Out for delivery with {name}', { name: out[1] });
  const instant = /^Instant Delivery \((\d+) Mins\)$/.exec(value);
  return instant ? tr('Instant delivery · {mins} minutes', { mins: instant[1] }) : tr(value);
}

/** Wallet history line as written by the server, in the chosen language. */
export function walletText(text: string): string {
  if (current !== 'mr') return text;
  let m: RegExpExecArray | null;
  if ((m = /^Order #(\S+) \((\d+) items\)$/.exec(text))) return tr('Order #{number} ({count} items)', { number: m[1], count: m[2] });
  if ((m = /^Refund: order #(\S+) (cancelled|not delivered)$/.exec(text))) {
    return tr(m[2] === 'cancelled' ? 'Refund: order #{number} cancelled' : 'Refund: order #{number} not delivered', { number: m[1] });
  }
  if ((m = /^(\d+) GD coins redeemed$/.exec(text))) return tr('{coins} GD coins redeemed', { coins: m[1] });
  if ((m = /^(Milk delivered|Delivery not possible) (\S+): (.+)$/.exec(text))) {
    const items = m[3].replace(/ L ([A-Za-z ]+?)(?=,|$)/g, (_, name: string) => ` लि. ${tr(name)}`);
    return `${tr(m[1])} ${m[2]}: ${items}`;
  }
  if ((m = /^Credit from GD Dairy: (.+)$/.exec(text))) return `${tr('Credit from GD Dairy')}: ${m[1]}`;
  if (/^Cashfree PG Recharge/.test(text)) return tr('Wallet recharge');
  return tr(text);
}
