'use client';

import { useEffect, useRef, useState } from 'react';
import { callOps } from '../../lib/ops';

const box = 'bg-white border border-slate-200 rounded-2xl p-5 space-y-3';
const field = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
const btn = 'rounded-xl bg-[#137A3B] text-white text-sm font-bold px-4 py-2 disabled:opacity-50';
const ghost = 'rounded-xl border border-slate-300 text-sm font-bold px-3 py-1.5 disabled:opacity-50';

type Kind = 'NEW_ORDER' | 'PACKED' | 'CODE' | 'DELIVERED';
type Settings = {
  adminPhone: string;
  adminNewOrder: boolean;
  customerPacked: boolean;
  customerCode: boolean;
  customerDelivered: boolean;
  marathi: boolean;
  names: Record<Kind, string>;
  ids: Record<Kind, string>;
  adminLanguage: string;
  customerLanguage: string;
};

const KIND_LABEL: Record<Kind, string> = {
  NEW_ORDER: 'New order → admin',
  PACKED: 'Packed → customer',
  CODE: 'Delivery code → customer',
  DELIVERED: 'Delivered → customer',
};
const NAME_HELP: Record<Kind, string> = {
  NEW_ORDER: 'New order (to the admin)',
  PACKED: 'Order packed',
  CODE: 'Delivery code (Authentication template)',
  DELIVERED: 'Order delivered',
};
const DEFAULT_NAMES: Record<Kind, string> = { NEW_ORDER: 'gd_new_order_admin', PACKED: 'gd_order_packed', CODE: 'gd_delivery_code', DELIVERED: 'gd_order_delivered' };
const DEFAULT_IDS: Record<Kind, string> = { NEW_ORDER: '56277', PACKED: '56276', CODE: '56275', DELIVERED: '56274' };
const withDefaults = (x: Settings): Settings => ({ ...x, names: { ...DEFAULT_NAMES, ...x.names }, ids: { ...DEFAULT_IDS, ...x.ids } });

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex gap-2 text-sm items-start">
      <input type="checkbox" className="mt-1" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

const when = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};

/**
 * Order alerts on WhatsApp: the admin's number gets every new order and nothing else; the customer who ordered gets
 * packed, the delivery code and delivered. The rules are in the server (api/_waAlerts.js).
 */
export default function WhatsAppAlertsCard({ alerts, reload }: { alerts: any; reload: () => void }) {
  const [form, setForm] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [results, setResults] = useState<{ kind: Kind; template: string; result: string; error: string }[] | null>(null);
  const synced = useRef('');

  // Takes what is saved on the server, but never replaces what is being typed unless the saved settings changed.
  useEffect(() => {
    const saved = alerts?.settings;
    if (!saved) return;
    const key = JSON.stringify(saved);
    if (key === synced.current) return;
    synced.current = key;
    setForm(withDefaults(saved));
  }, [alerts]);

  if (!alerts || !form) {
    return (
      <div className={box}>
        <h3 className="font-bold">Order alerts on WhatsApp</h3>
        <p className="text-sm text-slate-500">{alerts === null ? 'Could not load the alert settings. Press the WhatsApp menu again.' : 'Loading…'}</p>
      </div>
    );
  }

  const set = (patch: Partial<Settings>) => setForm({ ...form, ...patch });
  const saved: Settings = alerts.settings;
  const dirty = JSON.stringify(withDefaults(saved)) !== JSON.stringify(form);
  const ready = alerts.missing.length === 0;
  // What is on is what is saved on the server, not what is ticked and not yet saved.
  const anyOn = saved.adminNewOrder || saved.customerPacked || saved.customerCode || saved.customerDelivered;

  async function save() {
    setBusy(true);
    setMessage('');
    setResults(null);
    const res = await callOps('WA_ALERTS_SAVE', { ...form });
    setBusy(false);
    setMessage(res.success ? 'Saved.' : res.error || 'Could not save.');
    if (res.success) reload();
  }

  async function test() {
    setBusy(true);
    setMessage('');
    const res = await callOps('WA_ALERTS_TEST');
    setBusy(false);
    if (!res.success) {
      setResults(null);
      setMessage(res.error || 'The test could not be sent.');
      return;
    }
    setResults(res.results);
    setMessage('The four test messages were sent to your number. Check your WhatsApp.');
  }

  return (
    <div className={box}>
      <h3 className="font-bold">Order alerts on WhatsApp</h3>
      <p className="text-xs text-slate-500">
        Sent the moment it happens. Your own number gets <b>new orders only</b> and nothing else. The customer who ordered gets “packed”, then the delivery code, then “delivered”.
      </p>
      {!ready && <p className="text-sm text-amber-700">Sending is off. Missing on the server: {alerts.missing.join(', ')}</p>}
      {ready && !anyOn && <p className="text-sm text-slate-600">The server is ready. Tick what you want below and press Save.</p>}
      {ready && anyOn && <p className="text-sm text-[#137A3B] font-bold">On · {alerts.sentToday} of {alerts.cap} alerts sent today</p>}

      <input
        className={field}
        value={form.adminPhone}
        onChange={(e) => set({ adminPhone: e.target.value })}
        placeholder="Your WhatsApp number, 10 digits (gets new orders only)"
        aria-label="Admin WhatsApp number"
        inputMode="tel"
      />
      <div className="space-y-2">
        <Check checked={form.adminNewOrder} onChange={(v) => set({ adminNewOrder: v })}>
          <b>New order → your number.</b> Order number, customer, items, total, how it was paid and where it goes.
        </Check>
        <Check checked={form.customerPacked} onChange={(v) => set({ customerPacked: v })}>
          <b>Packed → customer.</b> “Your order is packed”, with the delivery round.
        </Check>
        <Check checked={form.customerCode} onChange={(v) => set({ customerCode: v })}>
          <b>Delivery code → customer.</b> The 4-digit code, as a message of its own right after “packed”. Never sent to anyone else.
        </Check>
        <Check checked={form.customerDelivered} onChange={(v) => set({ customerDelivered: v })}>
          <b>Delivered → customer.</b> “Your order was delivered”, with the total.
        </Check>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer font-bold text-slate-700">Fast2SMS template ids (change only if a template is replaced there)</summary>
        <div className="space-y-2 pt-2">
          {(Object.keys(DEFAULT_IDS) as Kind[]).map((kind) => (
            <label key={kind} className="block text-xs text-slate-600">
              {NAME_HELP[kind]} · {DEFAULT_NAMES[kind]}
              <input className={field} inputMode="numeric" value={form.ids[kind]} onChange={(e) => set({ ids: { ...form.ids, [kind]: e.target.value.replace(/\D/g, '').slice(0, 12) } })} aria-label={`Fast2SMS template id: ${NAME_HELP[kind]}`} />
            </label>
          ))}
          <p className="text-xs text-slate-500">Messages go out in English through Fast2SMS. “Sent” means Fast2SMS accepted the message, not that it reached the phone.</p>
        </div>
      </details>

      <div className="flex gap-2 flex-wrap items-center">
        <button type="button" className={btn} disabled={busy || !dirty} onClick={save}>Save</button>
        <button type="button" className={ghost} disabled={busy || dirty || !ready || !saved.adminPhone} onClick={test}>Send a test to my number</button>
        {dirty && <span className="text-xs text-amber-700">Not saved yet</span>}
      </div>
      <p className="text-xs text-slate-500">The test sends all four messages, with made-up details and the code 0000, to your own number only. Nothing goes to a customer.</p>
      {message && <p className="text-sm font-bold text-slate-900" role="status">{message}</p>}
      {results && (
        <ul className="text-xs space-y-1">
          {results.map((x) => (
            <li key={x.kind} className={x.result === 'SENT' ? 'text-[#137A3B]' : 'text-red-700'}>
              {KIND_LABEL[x.kind]} ({x.template}): {x.result === 'SENT' ? 'sent' : x.result === 'FAILED' ? `refused by WhatsApp. ${x.error}` : 'no clear answer from WhatsApp'}
            </li>
          ))}
        </ul>
      )}

      <h4 className="font-bold text-sm pt-2">Latest alerts</h4>
      {!alerts.recent?.length && <p className="text-sm text-slate-500">None yet.</p>}
      {alerts.recent?.map((e: any) => (
        <div key={e.id} className="border-t border-slate-100 pt-2 text-xs">
          <p className="text-slate-700">
            <b>{KIND_LABEL[e.kind as Kind] || e.kind}</b> · order {e.orderNumber || '—'} · {e.toLast4 ? `number ending ${e.toLast4}` : 'no number'} · {when(e.at)}
          </p>
          <p className={e.status === 'SENT' ? 'text-[#137A3B]' : e.status === 'FAILED' ? 'text-red-700' : 'text-amber-700'}>
            {e.status === 'SENT' ? 'Sent' : e.status === 'FAILED' ? `Refused by WhatsApp (tried ${e.attempts} time${e.attempts === 1 ? '' : 's'}): ${e.error}` : e.status === 'UNKNOWN' ? 'No clear answer from WhatsApp. It may or may not have arrived.' : e.status === 'SKIPPED' ? `Not sent: ${e.error}` : 'Sending…'}
          </p>
        </div>
      ))}
    </div>
  );
}
