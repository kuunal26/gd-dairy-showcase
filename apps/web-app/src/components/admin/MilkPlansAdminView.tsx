'use client';

// Milk plans: what is new or changed, a rider for each, today's deliveries, rider pay, and wallet credit.
import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { callOps, newRequestId } from '@/lib/ops';
import { ist, linesAmount } from '@/lib/rules';
import { currentCycle } from '@/components/rider/RiderEarningsView';
import { AlertSetting, NewAndChanged, PlanMark, planLines } from './planNews';

const box = 'bg-white rounded-2xl border border-slate-200 p-4 space-y-3';
const field = 'h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm';

export default function MilkPlansAdminView({ staff, plans }: { staff: any[]; plans: any[] }) {
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any[]>([]);
  const [note, setNote] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [creditId, setCreditId] = useState(newRequestId());
  const today = ist().date;
  const cycle = currentCycle();
  const riders = staff.filter((s) => s.role === 'RIDER');

  useEffect(() => {
    callOps('SYNC_DAY');
    const list = (snap: any) => snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
    const b = onSnapshot(query(collection(db, 'plan_deliveries'), where('date', '==', today)), (s) => setDeliveries(list(s)));
    const c = onSnapshot(query(collection(db, 'rider_earnings'), where('date', '>=', cycle.from)), (s) => setEarnings(list(s)));
    return () => {
      b();
      c();
    };
  }, [today, cycle.from]);

  const live = plans.filter((p) => p.status !== 'CANCELLED');
  const unassigned = live.filter((p) => !p.riderId);

  const assign = async (customerId: string, riderId: string) => {
    setNote('Saving…');
    const res = await callOps('ASSIGN_RIDER', { customerId, riderId });
    setNote(res.success ? 'Rider saved.' : res.error || 'Could not save.');
  };

  const credit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm(`Add ₹${amount} to the wallet of ${phone}?`)) return;
    setBusy(true);
    const res = await callOps('CREDIT_CUSTOMER', { phone, amount: Number(amount), reason, requestId: creditId });
    setBusy(false);
    setNote(res.success ? `₹${amount} added. New balance ₹${res.balance}.` : res.error || 'Could not add money.');
    if (res.success) {
      setAmount('');
      setReason('');
      setCreditId(newRequestId());
    }
  };

  return (
    <div className="space-y-4 text-sm text-slate-800">
      {unassigned.length > 0 && (
        <p role="alert" className="rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 p-3 font-semibold">
          {unassigned.length} milk plan{unassigned.length > 1 ? 's are' : ' is'} waiting for a rider. No milk is delivered until you assign one.
        </p>
      )}
      {note && <p role="status" className="rounded-xl bg-slate-100 p-2.5 text-xs">{note}</p>}

      <AlertSetting />
      <NewAndChanged plans={plans} riders={riders} onAssign={assign} />

      <div className={box}>
        <h3 className="font-semibold">Milk plans ({live.length})</h3>
        {!live.length && <p className="text-slate-500 text-xs">No plans yet.</p>}
        {[...unassigned, ...live.filter((p) => p.riderId)].map((p) => (
          <div key={p.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-[220px] flex-1">
              <p className="font-semibold">
                <PlanMark plan={p} /> {p.name || 'Customer'} · {p.phone} {p.status === 'PAUSED' && <span className="text-amber-700">(paused)</span>}
              </p>
              <p className="text-xs text-slate-600">
                {planLines(p)}
                {' · '}
                {String(p.schedule).replace('_', ' ').toLowerCase()} · ₹{linesAmount(p.lines || [])}/day
              </p>
              <p className="text-xs text-slate-500">{p.address}</p>
            </div>
            <label className="text-xs text-slate-500">
              Rider
              <select className={`${field} block`} value={p.riderId || ''} onChange={(e) => assign(p.id, e.target.value)}>
                <option value="">Not assigned</option>
                {riders.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </label>
          </div>
        ))}
      </div>

      <div className={box}>
        <h3 className="font-semibold">Today&apos;s milk ({deliveries.length} stops)</h3>
        {deliveries.map((d) => (
          <div key={d.id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
            <span>
              {d.name} · {d.slot === 'MORNING' ? 'Morning' : 'Evening'} · {d.litres} L
              {d.reason && <small className="block text-slate-500">{d.reason}</small>}
            </span>
            <span className="flex items-center gap-2 text-xs font-semibold">
              {d.photo && (
                <a href={d.photo} target="_blank" rel="noopener noreferrer"><img src={d.photo} alt="Proof" className="w-10 h-10 rounded object-cover" /></a>
              )}
              {String(d.status).replace(/_/g, ' ').toLowerCase()}
            </span>
          </div>
        ))}
      </div>

      <div className={box}>
        <h3 className="font-semibold">Rider pay, {cycle.label}</h3>
        {riders.map((r) => (
          <div key={r.id} className="flex justify-between">
            <span>{r.name}</span>
            <b>₹{earnings.filter((e) => e.riderId === r.id).reduce((n, e) => n + Number(e.amount || 0), 0).toFixed(2)}</b>
          </div>
        ))}
      </div>

      <form onSubmit={credit} className={box}>
        <h3 className="font-semibold">Add wallet money (refunds and goodwill)</h3>
        <div className="flex flex-wrap gap-2">
          <input className={field} required inputMode="numeric" placeholder="Customer mobile" aria-label="Customer mobile" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} />
          <input className={field} required type="number" min="1" max="5000" placeholder="Amount ₹" aria-label="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <input className={`${field} flex-1 min-w-[200px]`} required placeholder="Reason (shown to customer)" aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button type="submit" disabled={busy} className="h-10 px-4 rounded-xl bg-[#137A3B] text-white font-semibold disabled:opacity-60">
            {busy ? 'Adding…' : 'Add money'}
          </button>
        </div>
      </form>
    </div>
  );
}
