'use client';

// The customer's daily milk plan. Visitors can build one; saving it asks them to sign in.
// Saving, pausing and charging all happen on the server.
import React, { useEffect, useRef, useState } from 'react';
import { launchCashfreeRedirect } from '@/lib/cashfreePayment';
import { callOps } from '@/lib/ops';
import { enablePush, pushState } from '@/lib/push';
import PinPicker from '@/components/maps/PinPicker';
import { saveLiveName } from './backend';
import { getLang, tr } from '@/lib/i18n';
import {
  PLAN_MILK,
  PlanLine,
  Schedule,
  Slot,
  SLOTS,
  MORNING_LABEL,
  EVENING_LABEL,
  MIN_DAYS_BALANCE_TO_START,
  HUB,
  RADIUS_KM,
  addDays,
  distanceKm,
  firstChangeableDate,
  ist,
  lineAmount,
  linesAmount,
} from '@/lib/rules';

export interface MilkPlanDoc {
  lines: PlanLine[];
  schedule: Schedule;
  startDate: string;
  status: 'ACTIVE' | 'PAUSED' | 'CANCELLED';
  address: string;
  pin: { lat: number; lng: number };
  pauses?: { from: string; to: string }[];
  riderId?: string;
  riderName?: string;
}

export const SCHEDULE_LABEL: Record<Schedule, string> = {
  DAILY: 'Every day',
  ALTERNATE_DAYS: 'Alternate days',
  WEEKDAYS: 'Monday to Friday',
};
const slotLabel = (slot: Slot) => tr(slot === 'MORNING' ? `Morning ${MORNING_LABEL}` : `Evening ${EVENING_LABEL}`);
const milkName = (id: string) => tr(PLAN_MILK.find((m) => m.productId === id)?.name || 'Milk');
const day = (date: string) =>
  new Date(date + 'T00:00:00').toLocaleDateString(getLang() === 'mr' ? 'mr-IN' : 'en-IN', { day: 'numeric', month: 'short' });
const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** What one delivery day costs (morning and evening together). */
export const planDayValue = (plan: MilkPlanDoc | null) => (plan && plan.status === 'ACTIVE' ? linesAmount(plan.lines) : 0);

export function LowWalletBanner({ plan, balance, onRecharge }: { plan: MilkPlanDoc | null; balance: number; onRecharge: () => void }) {
  const need = planDayValue(plan);
  const [state, setState] = useState<'unavailable' | 'on' | 'off' | 'blocked'>('unavailable');
  const [note, setNote] = useState('');
  useEffect(() => setState(pushState()), []);
  if (!need || balance >= need) return null;
  return (
    <div role="alert" className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950 flex flex-col gap-2">
      <b className="text-sm">{tr('Wallet is low: {amount}', { amount: rs(balance) })}</b>
      <span className="text-xs">{tr('One day of your milk costs {amount}. If the wallet cannot cover a day, that delivery is skipped.', { amount: rs(need) })}</span>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onRecharge} className="h-9 px-4 rounded-xl bg-[#137A3B] text-white text-xs font-bold">
          {tr('Recharge now')}
        </button>
        {state === 'off' && (
          <button
            type="button"
            onClick={async () => {
              setNote(await enablePush());
              setState(pushState());
            }}
            className="h-9 px-4 rounded-xl bg-white border border-amber-300 text-xs font-bold"
          >
            {tr('Alert me on this phone')}
          </button>
        )}
      </div>
      {note && <span className="text-xs">{note}</span>}
    </div>
  );
}

const input = 'w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm';

// The choices sent to the payment page, kept so that a cancelled or failed payment loses nothing.
const DRAFT_KEY = 'gddairy_plan_draft';
export function clearPlanDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {}
}
function readPlanDraft() {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
  } catch {
    return null;
  }
}

export function MilkPlan({
  plan,
  deliveries,
  balance,
  savedName,
  savedAddress,
  savedPin,
  preselect,
  onPreselectUsed,
  signedIn,
  customerId,
  onNeedLogin,
  onRecharge,
  phone,
  checkingPayment,
}: {
  plan: MilkPlanDoc | null;
  deliveries: any[];
  balance: number;
  savedName: string;
  savedAddress: string;
  savedPin: { lat: number; lng: number } | null;
  preselect: string;
  onPreselectUsed: () => void;
  signedIn: boolean;
  customerId: string;
  onNeedLogin: () => void;
  onRecharge: () => void;
  phone: string;
  /** True while the app is checking a payment it has just come back from. */
  checkingPayment: boolean;
}) {
  const live = plan && plan.status !== 'CANCELLED' ? plan : null;
  const [editing, setEditing] = useState(false);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [schedule, setSchedule] = useState<Schedule>('DAILY');
  const [startDate, setStartDate] = useState('');
  const [fullName, setFullName] = useState('');
  const [address, setAddress] = useState('');
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  // The plan was being built before signing in.
  const builtAsGuest = useRef(false);

  const openEditor = (productId?: string) => {
    const next: Record<string, number> = {};
    (live?.lines || []).forEach((l) => (next[`${l.slot}:${l.productId}`] = l.litres));
    if (productId && !Object.keys(next).some((k) => k.endsWith(`:${productId}`))) next[`MORNING:${productId}`] = 1;
    setQty(next);
    setSchedule(live?.schedule || 'DAILY');
    setStartDate(live?.startDate || firstChangeableDate('MORNING'));
    setFullName(savedName);
    setAddress(live?.address || savedAddress || '');
    setPin(live?.pin || savedPin || null);
    setError('');
    setNotice('');
    builtAsGuest.current = !signedIn;
    setEditing(true);
  };

  useEffect(() => {
    const milk = PLAN_MILK.find((m) => m.name === preselect);
    if (milk) {
      openEditor(milk.productId);
      onPreselectUsed();
    }
  }, [preselect]);

  // Back from the payment page without a saved plan: put the choices back.
  const restored = useRef(false);
  useEffect(() => {
    const draft = !checkingPayment && !live && !preselect && readPlanDraft();
    if (!draft) return;
    setQty(draft.qty || {});
    setSchedule(draft.schedule || 'DAILY');
    setStartDate(draft.startDate || firstChangeableDate('MORNING'));
    setFullName(draft.fullName || '');
    setAddress(draft.address || '');
    setPin(draft.pin || null);
    restored.current = true;
    setEditing(true);
  }, [checkingPayment]);
  // The plan has been saved (by the server, once the payment arrived): the kept choices are no longer needed.
  useEffect(() => {
    if (!live) return;
    clearPlanDraft();
    if (restored.current) setEditing(false);
    restored.current = false;
  }, [!!live]);
  // Coming back with the phone's Back button can show this screen exactly as it was left.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setBusy(false);
      setNotice('');
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  // Details already on the account fill any box still empty after signing in.
  useEffect(() => {
    if (savedName) setFullName((old) => old || savedName);
    if (savedAddress) setAddress((old) => old || savedAddress);
    if (savedPin) setPin((old) => old || savedPin);
  }, [savedName, savedAddress, savedPin]);

  // The "log in to save" note has done its job once they are in.
  useEffect(() => {
    if (signedIn) setNotice('');
  }, [signedIn]);

  const lines: PlanLine[] = Object.entries(qty)
    .filter(([, litres]) => litres > 0)
    .map(([key, litres]) => ({ slot: key.split(':')[0] as Slot, productId: key.split(':')[1], litres }));
  const dayValue = linesAmount(lines);
  // Starting a plan needs one day of its value free in the wallet. The server decides the exact amount.
  const held = deliveries
    .filter((d) => d.status === 'PENDING' && d.date >= addDays(ist().date, -1))
    .reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const short = signedIn && !live ? Math.max(0, Math.ceil(dayValue * MIN_DAYS_BALANCE_TO_START - (balance - held))) : 0;

  const run = async (action: string, body: Record<string, unknown>, done: string) => {
    if (busy) return false;
    setBusy(true);
    setError('');
    setNotice('');
    const res = await callOps(action, body);
    setBusy(false);
    if (!res.success) {
      setError(tr(res.error || 'Could not save.'));
      return false;
    }
    setNotice(done);
    return true;
  };

  const save = async () => {
    setError('');
    if (!lines.length) return setError(tr('Choose at least one milk and quantity.'));
    if (!signedIn) {
      setNotice(tr('Log in to save your plan. Your choices stay here.'));
      onNeedLogin();
      return;
    }
    if (fullName.trim().length < 2) return setError(tr('Enter your name.'));
    if (address.trim().length < 10) return setError(tr('Enter your full address: flat, society and landmark.'));
    if (!pin) return setError(tr('Add your exact location (map pin) so we can deliver.'));
    const km = distanceKm(HUB, pin);
    if (km > RADIUS_KM) {
      return setError(tr('Sorry, we deliver within {radius} km of Market Road. You are {km} km away.', { radius: RADIUS_KM, km: km.toFixed(1) }));
    }
    if (busy || checkingPayment) return;
    // Busy from the start, so a double tap cannot open two payments.
    setBusy(true);
    setNotice('');
    if (fullName.trim() !== savedName) await saveLiveName(customerId, fullName.trim());
    const draft = { lines, schedule, startDate, address: address.trim(), pin };
    const res = await callOps('SAVE_PLAN', { plan: draft });
    if (res.success) {
      clearPlanDraft();
      setBusy(false);
      setNotice(tr('Plan saved.'));
      builtAsGuest.current = false;
      setEditing(false);
      return;
    }
    if (res.code !== 'NEEDS_TOPUP' || !(res.shortfall > 0)) {
      setBusy(false);
      return setError(tr(res.error || 'Could not save.'));
    }
    // Not enough in the wallet: pay exactly what is missing. The plan goes with the payment and the server
    // saves it as soon as the money arrives.
    setNotice(tr('Opening the payment page to add {amount}…', { amount: rs(res.shortfall) }));
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ qty, schedule, startDate, fullName, address, pin }));
    } catch {}
    try {
      await launchCashfreeRedirect({
        amount: res.shortfall,
        type: 'wallet',
        returnPath: '/app',
        customer: { id: customerId, name: fullName.trim(), phone },
        note: `GD Dairy milk plan: wallet ₹${res.shortfall}`,
        plan: draft,
      });
      // The page now moves to the payment screen; the button stays busy.
    } catch (err: any) {
      clearPlanDraft();
      setBusy(false);
      setNotice('');
      setError(tr(err?.message || 'Could not redirect to Cashfree. Please try again.'));
    }
  };

  const upcomingPauses = (live?.pauses || []).filter((p) => p.to >= ist().date);

  return (
    <div className="flex flex-col gap-3">
      <LowWalletBanner plan={live} balance={balance} onRecharge={onRecharge} />
      {signedIn && checkingPayment && <p role="status" className="bg-emerald-50 text-emerald-900 text-xs font-semibold rounded-2xl p-3">{tr('Checking your payment. Please wait…')}</p>}
      {error && <p role="alert" className="bg-red-50 text-red-800 text-xs font-semibold rounded-2xl p-3">{error}</p>}
      {notice && <p role="status" className="bg-emerald-50 text-emerald-900 text-xs font-semibold rounded-2xl p-3">{notice}</p>}

      {!editing && !live && (
        <div className="gd-card">
          <h2 className="gd-title">{tr('Choose your milk')}</h2>
          {PLAN_MILK.map((m) => (
            <button key={m.productId} type="button" className="gd-option" onClick={() => openEditor(m.productId)}>
              <span className="min-w-0 flex-1 text-left">
                <b>{tr(m.name)}</b>
                <small>
                  {rs(m.litre)} / {tr('litre')} · {rs(m.half)} / {tr('500 mL')}
                </small>
              </span>
              <span className="text-xs font-bold text-[#137A3B]">{tr('Choose')}</span>
            </button>
          ))}
        </div>
      )}

      {!editing && live && (
        <div className="gd-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="gd-title">{tr('Your plan')}</h2>
            <span className={`gd-pill ${live.status === 'ACTIVE' ? 'gd-pill--leaf' : 'gd-pill--amber'}`}>
              {tr(live.status === 'ACTIVE' ? 'Active' : 'Paused')}
            </span>
          </div>
          {!live.riderId && <p className="text-xs bg-amber-50 text-amber-900 rounded-xl p-3">{tr('Waiting for GD Dairy to assign your delivery partner. Deliveries start after that.')}</p>}
          {live.lines.map((l) => (
            <div key={l.slot + l.productId} className="gd-total">
              <span>
                {l.litres} L {milkName(l.productId)} <span className="gd-muted">({slotLabel(l.slot)})</span>
              </span>
              <span>{rs(lineAmount(l))}</span>
            </div>
          ))}
          <p className="gd-muted">
            {tr(SCHEDULE_LABEL[live.schedule])} · {tr('from {date}', { date: day(live.startDate) })}
            {live.riderName ? ` · ${tr('Delivery partner: {name}', { name: live.riderName })}` : ''}
          </p>
          <p className="gd-muted">📍 {live.address}</p>
          <div className="gd-btns">
            <button
              type="button"
              disabled={busy}
              className="gd-btn gd-btn--soft"
              onClick={() =>
                run(
                  'SET_PLAN_STATUS',
                  { status: live.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE' },
                  tr(live.status === 'ACTIVE' ? 'Plan paused from the next open delivery.' : 'Plan resumed.')
                )
              }
            >
              {tr(live.status === 'ACTIVE' ? 'Pause plan' : 'Resume plan')}
            </button>
            <button type="button" className="gd-btn gd-btn--primary" onClick={() => openEditor()}>
              {tr('Change plan')}
            </button>
          </div>
          <button
            type="button"
            disabled={busy}
            className="text-xs text-red-700 underline self-start border-none bg-transparent"
            onClick={() => window.confirm(tr('Stop your milk plan?')) && run('SET_PLAN_STATUS', { status: 'CANCELLED' }, tr('Plan stopped.'))}
          >
            {tr('Stop plan')}
          </button>
        </div>
      )}

      {!editing && live && (
        <div className="gd-card">
          <h2 className="gd-title">{tr('Holiday pause')}</h2>
          {upcomingPauses.map((p) => (
            <p key={p.from + p.to} className="text-sm">{tr('No milk from {from} to {to}', { from: day(p.from), to: day(p.to) })}</p>
          ))}
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-slate-600">
              {tr('From')}
              <input type="date" className={input} min={addDays(ist().date, 1)} value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="text-xs text-slate-600">
              {tr('To')}
              <input type="date" className={input} min={from || addDays(ist().date, 1)} value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          <button
            type="button"
            disabled={busy || !from || !to}
            className="gd-btn gd-btn--soft gd-btn--block"
            onClick={async () => {
              if (await run('PAUSE_PLAN', { from, to }, tr('Holiday pause saved.'))) {
                setFrom('');
                setTo('');
              }
            }}
          >
            {tr('Pause these dates')}
          </button>
          {upcomingPauses.length > 0 && (
            <button type="button" disabled={busy} className="text-xs underline self-start border-none bg-transparent" onClick={() => run('PAUSE_PLAN', { clear: true }, tr('Holiday pauses removed.'))}>
              {tr('Remove holiday pauses')}
            </button>
          )}
        </div>
      )}

      {editing && (
        <div className="gd-card">
          <h2 className="gd-title">{tr(live ? 'Change plan' : 'New milk plan')}</h2>
          {live && builtAsGuest.current && (
            <p className="text-xs bg-amber-50 text-amber-900 rounded-xl p-3">{tr('You already have a milk plan. Saving will replace it.')}</p>
          )}
          {SLOTS.map((slot) => (
            <div key={slot} className="flex flex-col gap-2">
              <b className="text-sm">{slotLabel(slot)}</b>
              {PLAN_MILK.map((m) => {
                const key = `${slot}:${m.productId}`;
                const value = qty[key] || 0;
                const set = (v: number) => setQty((old) => ({ ...old, [key]: Math.max(0, Math.min(20, v)) }));
                return (
                  <div key={key} className="flex items-center justify-between gap-2">
                    <span className="text-sm">{tr(m.name)}</span>
                    <span className="flex items-center gap-2">
                      <button type="button" aria-label={`${tr('Less')}: ${tr(m.name)} (${slotLabel(slot)})`} className="w-9 h-9 rounded-xl border-none bg-slate-100 font-bold" onClick={() => set(value - 0.5)}>−</button>
                      <b className="w-12 text-center text-sm tabular-nums">{value} L</b>
                      <button type="button" aria-label={`${tr('More')}: ${tr(m.name)} (${slotLabel(slot)})`} className="w-9 h-9 rounded-xl border-none bg-[#137A3B] text-white font-bold" onClick={() => set(value + 0.5)}>+</button>
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
          <label className="text-xs text-slate-600">
            {tr('How often')}
            <select className={input} value={schedule} onChange={(e) => setSchedule(e.target.value as Schedule)}>
              {(Object.keys(SCHEDULE_LABEL) as Schedule[]).map((s) => (
                <option key={s} value={s}>{tr(SCHEDULE_LABEL[s])}</option>
              ))}
            </select>
          </label>
          <label className="text-xs text-slate-600">
            {tr('Start from')}
            <input type="date" className={input} min={firstChangeableDate('EVENING')} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </label>
          {signedIn && (
            <>
              <label className="text-xs text-slate-600">
                {tr('Your name')}
                <input className={input} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={tr('Full name')} />
              </label>
              <label className="text-xs text-slate-600">
                {tr('Delivery address')}
                <input className={input} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={tr('Flat, society, landmark')} />
              </label>
              <button type="button" className="gd-btn gd-btn--soft gd-btn--block" onClick={() => setPicking(true)}>
                {pin ? `📍 ${tr('Location added · update')}` : tr('Add my exact location (required)')}
              </button>
              {picking && (
                <PinPicker
                  start={pin}
                  onPick={(next) => {
                    setError('');
                    setPin(next);
                  }}
                  onClose={() => setPicking(false)}
                />
              )}
            </>
          )}
          <p className="text-sm font-semibold">
            {tr('{amount} per delivery day', { amount: rs(dayValue) })}
            {!live && (
              <span className="gd-muted">
                {' '}
                · {tr('needs {amount} in wallet to start', { amount: rs(dayValue * MIN_DAYS_BALANCE_TO_START) })}
              </span>
            )}
          </p>
          <p className="gd-muted">{tr('Change or pause by 9 PM the night before (morning) or 3 PM the same day (evening). Free delivery; your wallet is charged after each delivery.')}</p>
          <div className="gd-btns">
            <button
              type="button"
              className="gd-btn gd-btn--soft"
              onClick={() => {
                clearPlanDraft();
                setEditing(false);
              }}
            >
              {tr('Back')}
            </button>
            <button type="button" disabled={busy || (signedIn && checkingPayment)} className="gd-btn gd-btn--primary" onClick={save}>
              {busy ? tr('Saving…') : !signedIn ? tr('Log in and save') : short > 0 ? tr('Pay {amount} and save plan', { amount: rs(short) }) : tr('Save plan')}
            </button>
          </div>
          {short > 0 && <p className="gd-muted">{tr('The {amount} goes into your wallet and pays for your milk after delivery. Your plan is saved as soon as it arrives.', { amount: rs(short) })}</p>}
        </div>
      )}

      {signedIn && (
        <div className="gd-card">
          <h2 className="gd-title">{tr('Deliveries')}</h2>
          {!deliveries.length && <p className="gd-muted">{tr('No deliveries yet.')}</p>}
          {deliveries.slice(0, 20).map((d) => (
            <div key={d.id} className="flex items-start justify-between gap-3 text-sm border-b border-slate-100 pb-2">
              <span>
                <b>{day(d.date)} · {tr(d.slot === 'MORNING' ? 'Morning' : 'Evening')}</b>
                <small className="block gd-muted">{(d.items || []).map((i: any) => `${i.litres} L ${tr(i.name)}`).join(', ')}</small>
                {d.reason && <small className="block gd-muted">{d.reason}</small>}
                {d.photo && (
                  <a href={d.photo} target="_blank" rel="noopener noreferrer" className="inline-block mt-1">
                    <img src={d.photo} alt="" className="w-16 h-16 object-cover rounded-lg" />
                  </a>
                )}
              </span>
              <span className="text-right text-xs font-semibold">
                {tr(d.status === 'PENDING' ? 'Coming' : d.status === 'DELIVERED' ? 'Delivered' : d.status === 'SKIPPED_LOW_BALANCE' ? 'Skipped: low wallet' : 'Not delivered')}
                <small className="block gd-muted">
                  {d.status === 'PENDING' ? rs(d.amount) : d.charged ? tr('{amount} charged', { amount: rs(d.charged) }) : tr('Not charged')}
                </small>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
