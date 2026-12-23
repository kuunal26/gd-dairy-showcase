'use client';

// New and changed milk plans for the admin: counts, NEW marks, what changed, and alerts.
// The server writes adminUnseen and adminNotice on a plan when a customer starts or changes it.
import React, { useEffect, useRef, useState } from 'react';
import { callOps } from '@/lib/ops';
import { PLAN_MILK, linesAmount } from '@/lib/rules';
import { AdminAlertState, adminAlertState, enableAdminAlerts, showAdminAlert } from '@/lib/push';

// [mark shown on the plan, its colour, alert title]
const KIND: Record<string, [string, string, string]> = {
  NEW: ['NEW', 'bg-emerald-700 text-white', 'New milk plan'],
  CHANGED: ['CHANGED', 'bg-sky-700 text-white', 'Milk plan changed'],
  PAUSED: ['PAUSED', 'bg-amber-700 text-white', 'Milk plan paused'],
  RESUMED: ['RESUMED', 'bg-emerald-700 text-white', 'Milk plan resumed'],
  HOLIDAY: ['HOLIDAY', 'bg-amber-700 text-white', 'Milk plan holiday'],
  CANCELLED: ['STOPPED', 'bg-red-700 text-white', 'Milk plan stopped'],
};
const kindOf = (p: any) => KIND[p.adminNotice?.kind] || KIND.CHANGED;

const milk = (id: string) => PLAN_MILK.find((m) => m.productId === id)?.name || 'Milk';
export const planLines = (p: any) =>
  (p.lines || []).map((l: any) => `${l.litres} L ${milk(l.productId)} ${l.slot === 'MORNING' ? 'morning' : 'evening'}`).join(', ');
const when = (iso: string) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const day = (date: string) => (date ? new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '');
/** From which delivery a change counts, for the rounds it touches. */
const appliesFrom = (p: any) => {
  const changed = (p.adminNotice?.changes || []).map((c: any) => c.text).join(' ');
  return (['MORNING', 'EVENING'] as const)
    .filter((slot) => (p.lines || []).some((l: any) => l.slot === slot) || changed.includes(slot.toLowerCase()))
    .map((slot) => `${slot.toLowerCase()} ${day(p.effective?.[slot])}`)
    .join(', ');
};

export function planCounts(plans: any[]) {
  const waitingFor = (p: any) => p.status !== 'CANCELLED' && !p.riderId;
  return {
    news: plans.filter((p) => p.adminUnseen).length,
    waiting: plans.filter(waitingFor).length,
    attention: plans.filter((p) => p.adminUnseen || waitingFor(p)).length,
  };
}

export function PlanMark({ plan }: { plan: any }) {
  if (!plan.adminUnseen) return null;
  const [mark, colour] = kindOf(plan);
  return <span className={`text-[10px] font-bold tracking-wide px-2 py-0.5 rounded-full ${colour}`}>{mark}</span>;
}

/** Tells the admin about a change that arrives while the page is open. */
export function usePlanAlerts(plans: any[] | null, toast: (message: string) => void) {
  const known = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    if (!plans) return;
    const now = new Map<string, string>(plans.filter((p) => p.adminUnseen).map((p) => [p.id, String(p.adminNotice?.at || '')]));
    const before = known.current;
    known.current = now;
    if (!before) return; // already there when the page opened: the counts show it
    for (const p of plans) {
      const at = now.get(p.id);
      if (!at || before.get(p.id) === at) continue;
      const changes = p.adminNotice?.changes || [];
      const what = p.adminNotice?.kind === 'NEW' ? planLines(p) : changes[changes.length - 1]?.text || '';
      const title = kindOf(p)[2];
      const body = `${p.name || 'Customer'}: ${what}`;
      toast(`${title}. ${body}`);
      showAdminAlert(title, body, `plan-${p.id}`);
    }
  }, [plans]);
}

export function AlertSetting({ onlyWhenOff = false }: { onlyWhenOff?: boolean }) {
  const [state, setState] = useState<AdminAlertState | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setState(adminAlertState()), []);
  if (!state || (onlyWhenOff && state !== 'off')) return null;
  const text: Record<AdminAlertState, string> = {
    unsupported: 'This browser cannot show alerts.',
    blocked: 'Alerts are blocked. Allow notifications for this site in the browser settings, then reload.',
    off: 'Get an alert on this device when a customer starts or changes a milk plan.',
    'open-only': 'Alerts are on while this admin page is open. Alerts with the page closed need the push key (see HANDOVER).',
    push: 'Alerts are on for this device, also when the admin page is closed.',
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
      <span>{note || text[state]}</span>
      {state === 'off' && (
        <button
          type="button"
          disabled={busy}
          className="h-9 px-4 rounded-xl bg-[#137A3B] text-white text-xs font-semibold disabled:opacity-60"
          onClick={async () => {
            setBusy(true);
            setNote(await enableAdminAlerts());
            setState(adminAlertState());
            setBusy(false);
          }}
        >
          {busy ? 'Turning on…' : 'Turn on alerts'}
        </button>
      )}
    </div>
  );
}

/** The plans a customer started or changed that have not been marked seen, newest first. */
export function NewAndChanged({
  plans,
  riders,
  onAssign,
}: {
  plans: any[];
  riders: any[];
  onAssign: (customerId: string, riderId: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const rows = plans
    .filter((p) => p.adminUnseen)
    .sort((a, b) => String(b.adminNotice?.at).localeCompare(String(a.adminNotice?.at)));

  const seen = async (list: any[]) => {
    setBusy(true);
    setError('');
    const res = await callOps('MARK_PLANS_SEEN', { items: list.map((p) => ({ customerId: p.id, at: p.adminNotice?.at })) });
    setBusy(false);
    if (!res.success) setError(res.error || 'Could not save.');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">New and changed ({rows.length})</h3>
        {rows.length > 1 && (
          <button type="button" disabled={busy} className="text-xs font-semibold text-[#137A3B] disabled:opacity-60" onClick={() => seen(rows)}>
            Mark all seen
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      {!rows.length && <p className="text-slate-500 text-xs">Nothing new since you last marked plans seen.</p>}
      {rows.map((p) => (
        <div key={p.id} className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold flex flex-wrap items-center gap-2">
              <PlanMark plan={p} />
              <span>
                {p.name || 'Customer'} · <a className="text-[#137A3B]" href={`tel:${p.phone}`}>{p.phone}</a>
              </span>
            </p>
            <span className="text-[11px] text-slate-500">{when(p.adminNotice?.at)}</span>
          </div>
          {!!p.adminNotice?.changes?.length && (
            <ul className="list-disc pl-5 text-xs text-slate-800">
              {p.adminNotice.changes.map((c: any, i: number) => (
                <li key={`${c.at}-${i}`}>{c.text}</li>
              ))}
            </ul>
          )}
          <p className="text-xs text-slate-600">
            Now: {planLines(p)} · {String(p.schedule).replace('_', ' ').toLowerCase()} · ₹{linesAmount(p.lines || [])}/day
          </p>
          <p className="text-xs text-slate-500">
            {p.adminNotice?.kind === 'NEW'
              ? `First delivery from ${day(p.startDate)}`
              : `Applies from: ${appliesFrom(p)}`}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {p.status !== 'CANCELLED' && !p.riderId && (
              <select
                className="h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs"
                aria-label={`Rider for ${p.name || p.phone}`}
                value=""
                onChange={(e) => e.target.value && onAssign(p.id, e.target.value)}
              >
                <option value="">Assign a rider…</option>
                {riders.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            )}
            <button type="button" disabled={busy} className="h-9 px-4 rounded-xl bg-white border border-slate-300 text-xs font-semibold disabled:opacity-60" onClick={() => seen([p])}>
              Mark seen
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
