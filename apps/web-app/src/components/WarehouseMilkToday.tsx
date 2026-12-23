'use client';

// Milk to pack for today's plan deliveries.
import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { callOps } from '@/lib/ops';
import { ist } from '@/lib/rules';

export default function WarehouseMilkToday() {
  const [rows, setRows] = useState<any[]>([]);
  const today = ist().date;

  useEffect(() => {
    callOps('SYNC_DAY');
    return onSnapshot(
      query(collection(db, 'plan_deliveries'), where('date', '==', today)),
      (snap) => setRows(snap.docs.map((d) => d.data())),
      (err) => console.warn('Plan milk sync notice:', err)
    );
  }, [today]);

  return (
    <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
      <span className="font-bold text-slate-900 block">Milk plans today</span>
      {(['MORNING', 'EVENING'] as const).map((slot) => {
        const list = rows.filter((r) => r.slot === slot && r.status !== 'SKIPPED_LOW_BALANCE');
        const totals: Record<string, number> = {};
        list.forEach((r) => (r.items || []).forEach((i: any) => (totals[i.name] = (totals[i.name] || 0) + i.litres)));
        const done = list.filter((r) => r.status !== 'PENDING').length;
        return (
          <div key={slot} className="flex justify-between gap-3">
            <span className="text-slate-500">{slot === 'MORNING' ? 'Morning' : 'Evening'} · {list.length} stops, {done} done</span>
            <b className="text-right">
              {Object.keys(totals).length ? Object.entries(totals).map(([name, l]) => `${l} L ${name}`).join(' · ') : 'Nothing to pack'}
            </b>
          </div>
        );
      })}
    </div>
  );
}
