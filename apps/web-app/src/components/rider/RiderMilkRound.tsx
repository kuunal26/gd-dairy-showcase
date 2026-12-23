'use client';

// Today's milk plan stops for this rider.
import React, { useState } from 'react';
import { Navigation, Phone } from 'lucide-react';
import { callOps } from '@/lib/ops';
import ProofSheet from './ProofSheet';

const STATUS: Record<string, string> = {
  DELIVERED: 'Delivered',
  FAILED_CUSTOMER: 'Not delivered (customer)',
  FAILED_DAIRY: 'Not delivered (our side)',
};

export default function RiderMilkRound({ stops }: { stops: any[] }) {
  const [active, setActive] = useState<{ stop: any; failing: boolean } | null>(null);
  const shown = stops.filter((s) => s.status !== 'SKIPPED_LOW_BALANCE');
  const pending = shown.filter((s) => s.status === 'PENDING');
  const done = shown.filter((s) => s.status !== 'PENDING');

  const card = (s: any) => (
    <article key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{s.name}</p>
          <p className="text-[11px] text-slate-500">{s.slot === 'MORNING' ? 'Morning 6–9 AM' : 'Evening 5:30–7:30 PM'}</p>
        </div>
        <span className="text-sm font-semibold text-[#137A3B]">{s.litres} L</span>
      </div>
      <p className="text-xs text-slate-800">{(s.items || []).map((i: any) => `${i.litres} L ${i.name}`).join(', ')}</p>
      <p className="text-xs text-slate-600">{s.address}</p>
      {s.status === 'PENDING' ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${s.pin?.lat},${s.pin?.lng}&travelmode=two_wheeler`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 rounded-xl bg-slate-100 text-sm font-medium flex items-center justify-center gap-1.5"
            >
              <Navigation className="w-4 h-4" aria-hidden="true" /> Directions
            </a>
            <a href={`tel:${s.phone}`} className="h-11 rounded-xl bg-slate-100 text-sm font-medium flex items-center justify-center gap-1.5">
              <Phone className="w-4 h-4" aria-hidden="true" /> Call
            </a>
          </div>
          <button type="button" onClick={() => setActive({ stop: s, failing: false })} className="w-full h-12 rounded-xl bg-[#137A3B] text-white text-sm font-semibold">
            Deliver with photo
          </button>
          <button type="button" onClick={() => setActive({ stop: s, failing: true })} className="w-full text-xs text-red-700 underline">
            Could not deliver
          </button>
        </>
      ) : (
        <p className="text-xs font-semibold text-slate-500">{STATUS[s.status] || s.status}</p>
      )}
    </article>
  );

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold">
        Milk round <span className="text-slate-400 font-normal">{pending.length} to deliver · {done.length} done</span>
      </h2>
      {!shown.length && (
        <p className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">No milk stops for you today.</p>
      )}
      {pending.map(card)}
      {done.map(card)}
      {active && (
        <ProofSheet
          title={`${active.stop.name} · ${active.stop.litres} L`}
          failing={active.failing}
          onClose={() => setActive(null)}
          onSubmit={async (proof) => {
            const res = await callOps('COMPLETE_DELIVERY', {
              deliveryId: active.stop.id,
              outcome: active.failing ? (proof.fault === 'CUSTOMER' ? 'FAILED_CUSTOMER' : 'FAILED_DAIRY') : 'DELIVERED',
              reason: proof.reason,
              photo: proof.photo,
            });
            return res.success ? '' : res.error || 'Could not save.';
          }}
        />
      )}
    </section>
  );
}
