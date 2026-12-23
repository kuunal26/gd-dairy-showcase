'use client';

import { Landmark } from 'lucide-react';
import React from 'react';
import { RiderProfile } from '@/lib/models';
import { RIDER_PAY_INSTANT, RIDER_PAY_PER_LITRE, ist } from '@/lib/rules';

/** Payout cycles are the 1st–15th and the 16th to month end. */
export function currentCycle() {
  const { date } = ist();
  const first = Number(date.slice(8)) <= 15;
  return { from: `${date.slice(0, 8)}${first ? '01' : '16'}`, label: first ? '1st – 15th' : '16th – month end' };
}

export default function RiderEarningsView({
  profile,
  earnings,
  cashOwed = 0,
  cashLog = [],
}: {
  profile: RiderProfile;
  earnings: any[];
  /** Cash on delivery money collected and not yet handed to the warehouse. Shown as a minus. */
  cashOwed?: number;
  cashLog?: any[];
}) {
  const today = ist().date;
  const cycle = currentCycle();
  const inCycle = earnings.filter((e) => e.date >= cycle.from);
  const sum = (list: any[]) => list.reduce((n, e) => n + Number(e.amount || 0), 0);
  const days = Array.from(new Set(inCycle.map((e) => e.date as string))).sort().reverse();

  return (
    <div className="flex flex-col gap-4 px-4 pt-3 pb-6 text-[#0C2B1C]">
      <h1 className="text-lg font-semibold">Earnings & payouts</h1>

      <div className="rounded-2xl p-5 bg-[#0C2B1C] text-white">
        <p className="text-xs text-white/80">This cycle ({cycle.label}), paid every 15 days</p>
        <h2 className="text-3xl font-semibold mt-0.5">₹{sum(inCycle).toFixed(2)}</h2>
        <p className="text-xs text-amber-300 mt-3">Today ₹{sum(earnings.filter((e) => e.date === today)).toFixed(2)}</p>
        <p className="text-[11px] text-white/60 mt-1">
          ₹{RIDER_PAY_INSTANT} per product order · ₹{RIDER_PAY_PER_LITRE} per litre on milk rounds
        </p>
      </div>

      <div className={`rounded-2xl p-4 border space-y-2 ${cashOwed > 0 ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200'}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-sm">Cash in hand (cash on delivery)</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Cash you collected from customers. Hand it to the warehouse: your balance goes back to ₹0.
            </p>
          </div>
          <b className={`text-xl tabular-nums shrink-0 ${cashOwed > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
            {cashOwed > 0 ? `−₹${cashOwed.toLocaleString('en-IN')}` : '₹0'}
          </b>
        </div>
        {cashLog.length > 0 && (
          <div className="pt-2 space-y-1.5">
            {cashLog.slice(0, 8).map((e: any) => (
              <div key={e.id} className="flex items-center justify-between text-xs text-slate-700">
                <span>
                  {e.type === 'COLLECTED' ? `Collected · order #${e.orderNumber || ''}` : e.type === 'DEPOSITED' ? 'Handed over to the warehouse' : 'Corrected by admin'}
                  <small className="block text-slate-400">
                    {new Date(e.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                    {e.note ? ` · ${e.note}` : ''}
                  </small>
                </span>
                <b className={`tabular-nums ${e.change > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                  {e.change > 0 ? '−' : '+'}₹{Math.abs(e.change).toLocaleString('en-IN')}
                </b>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
        <h3 className="font-semibold text-sm">Day by day</h3>
        {!days.length && <p className="text-xs text-slate-500">No earnings in this cycle yet.</p>}
        {days.map((d) => {
          const list = inCycle.filter((e) => e.date === d);
          const litres = list.reduce((n, e) => n + Number(e.litres || 0), 0);
          const orders = list.filter((e) => e.type === 'INSTANT').length;
          return (
            <div key={d} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2">
              <span>
                {new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                <small className="block text-slate-500">{litres} L · {orders} product orders</small>
              </span>
              <b>₹{sum(list).toFixed(2)}</b>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-3">
        <span className="w-10 h-10 rounded-xl bg-[#EAF5E1] text-[#137A3B] flex items-center justify-center shrink-0">
          <Landmark className="w-5 h-5" />
        </span>
        <span className="flex flex-col">
          <span className="text-xs font-bold">{profile.kyc?.bankBranch || 'Bank details not added'}</span>
          <span className="text-[11px] text-slate-500 tabular-nums">A/C: {profile.kyc?.bankAccountNo || 'Not set'}</span>
          <span className="text-[10px] text-slate-400 tabular-nums">IFSC: {profile.kyc?.bankIfsc || 'Not set'}</span>
        </span>
      </div>
    </div>
  );
}
