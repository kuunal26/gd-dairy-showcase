'use client';

// Dashboard, orders, stock and riders: clean views over live records only.
import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { ist } from '@/lib/rules';
import { orderAddressText } from '@/lib/orderAddress';
import { orderRoundText } from '@/lib/rounds';
import { AlertSetting } from './planNews';

const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const tone: Record<string, string> = {
  DELIVERED: 'bg-emerald-50 text-emerald-800',
  CANCELLED: 'bg-slate-100 text-slate-500',
  FAILED: 'bg-red-50 text-red-700',
  OUT_FOR_DELIVERY: 'bg-sky-50 text-sky-800',
};
const Pill = ({ s }: { s: string }) => (
  <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${tone[s] || 'bg-amber-50 text-amber-800'}`}>
    {String(s || 'PLACED').replace(/_/g, ' ').toLowerCase()}
  </span>
);
const dayOf = (iso: string) => (iso ? ist(Date.parse(iso)).date : '');
const when = (iso: string) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

function OrderTable({ rows }: { rows: any[] }) {
  if (!rows.length) return <p className="p-8 text-center text-sm text-slate-500">No orders here.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-slate-500 border-b border-slate-100">
          <tr>
            <th className="py-2 px-4 font-medium">Order</th>
            <th className="py-2 px-4 font-medium">Customer</th>
            <th className="py-2 px-4 font-medium">Rider</th>
            <th className="py-2 px-4 font-medium text-right">Amount</th>
            <th className="py-2 px-4 font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((o) => (
            <tr key={o.id} className="align-top">
              <td className="py-3 px-4">
                <b className="font-semibold">{o.orderNumber || o.id}</b>
                <span className="block text-xs text-slate-500">{when(o.createdAt)}</span>
                {orderRoundText(o) && <span className="block whitespace-nowrap text-xs text-emerald-800">🚚 {orderRoundText(o)}</span>}
              </td>
              <td className="py-3 px-4 max-w-[280px]">
                {o.customerName} · {o.phone}
                <span className="block text-xs text-slate-500">{orderAddressText(o)}</span>
              </td>
              <td className="py-3 px-4 text-slate-600">{o.assignedRiderName || '—'}</td>
              <td className="py-3 px-4 text-right tabular-nums">{rs(Number(o.totalAmount || 0))}</td>
              <td className="py-3 px-4">
                <Pill s={o.orderStatus} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Visitors outside the delivery area who asked to be told when we reach them. */
function WaitingList() {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'pre_registrations'), where('source', '==', 'app_area_check')),
        (snap) => {
          // One line per number, newest first.
          const byPhone = new Map<string, any>();
          snap.docs
            .map((d) => d.data())
            .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
            .forEach((r) => byPhone.has(r.phone) || byPhone.set(r.phone, r));
          setRows(Array.from(byPhone.values()));
        },
        (err) => console.warn('Waiting list unavailable:', err.code)
      ),
    []
  );
  if (!rows.length) return null;
  return (
    <section className="gd-card-a p-4">
      <h2 className="font-semibold">Waiting for delivery in their area ({rows.length})</h2>
      <div className="divide-y divide-slate-100 max-h-[320px] overflow-y-auto">
        {rows.slice(0, 100).map((r) => {
          const spot = /^(-?[\d.]+), (-?[\d.]+)/.exec(String(r.area));
          return (
            <div key={r.phone} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <a className="text-[#137A3B] font-medium" href={`tel:${r.phone}`}>{r.phone}</a>
              <span className="text-xs text-slate-500">
                {spot ? (
                  <a className="underline" href={`https://www.google.com/maps?q=${spot[1]},${spot[2]}`} target="_blank" rel="noopener noreferrer">{r.area}</a>
                ) : (
                  String(r.area)
                )}
                {' · '}
                {when(r.createdAt)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function AdminOverview({
  view,
  orders,
  batches,
  staff,
  planNews,
  onGo,
}: {
  view: 'DASHBOARD' | 'ORDERS' | 'SHIPMENTS' | 'MAP';
  orders: any[];
  batches: any[];
  staff: any[];
  planNews: { news: number; waiting: number };
  onGo: (view: any) => void;
}) {
  const [filter, setFilter] = useState('ALL');
  const [find, setFind] = useState('');
  const today = ist().date;
  const todays = orders.filter((o) => dayOf(o.createdAt) === today);
  const open = orders.filter((o) => !['DELIVERED', 'CANCELLED', 'FAILED'].includes(o.orderStatus));
  const sales = todays.filter((o) => o.paymentStatus === 'PAID' && o.orderStatus !== 'CANCELLED').reduce((n, o) => n + Number(o.totalAmount || 0) - Number(o.refundedAmount || 0), 0);
  const riders = staff.filter((s) => s.role === 'RIDER' && s.status === 'ACTIVE');

  if (view === 'DASHBOARD') {
    const stats: [string, string, string, string][] = [
      ['Orders today', String(todays.length), `${open.length} still open`, 'ORDERS'],
      ['Sales today', rs(sales), 'after refunds', 'ORDERS'],
      ['Active riders', String(riders.length), 'delivery partners', 'MAP'],
      ['Stock batches', String(batches.length), `${batches.reduce((n, b) => n + Number(b.quantityLiters || 0), 0)} L`, 'SHIPMENTS'],
    ];
    const planWork = planNews.news > 0 || planNews.waiting > 0;
    return (
      <>
        <button
          type="button"
          onClick={() => onGo('MILK_PLANS')}
          className={`w-full flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-4 text-left ${
            planWork ? 'border-amber-300 bg-amber-50 text-amber-950' : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          <span>
            <b className="font-semibold">Milk plans</b>
            <span className="block text-sm">
              {planNews.news} new or changed · {planNews.waiting} waiting for a rider
            </span>
          </span>
          <span className="text-sm text-[#137A3B] font-medium">Open</span>
        </button>
        <AlertSetting onlyWhenOff />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.map(([label, value, sub, to]) => (
            <button key={label} type="button" onClick={() => onGo(to)} className="gd-card-a p-4 text-left hover:border-[#137A3B] transition-colors">
              <span className="text-xs text-slate-500">{label}</span>
              <span className="block text-2xl font-semibold mt-1 tabular-nums">{value}</span>
              <span className="text-xs text-slate-400">{sub}</span>
            </button>
          ))}
        </div>
        <section className="gd-card-a overflow-hidden">
          <div className="flex items-center justify-between p-4">
            <h2 className="font-semibold">Needs attention</h2>
            <button type="button" onClick={() => onGo('ORDERS')} className="text-sm text-[#137A3B] font-medium">All orders</button>
          </div>
          <OrderTable rows={open.slice(0, 8)} />
        </section>
        <WaitingList />
      </>
    );
  }

  if (view === 'ORDERS') {
    const q = find.trim().toLowerCase();
    const rows = orders.filter(
      (o) =>
        (filter === 'ALL' || (filter === 'OPEN' ? open.includes(o) : o.orderStatus === filter)) &&
        (!q || `${o.orderNumber} ${o.customerName} ${o.phone}`.toLowerCase().includes(q))
    );
    return (
      <section className="gd-card-a overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 p-4">
          <input className="gd-in !w-64" placeholder="Search name, phone or order" aria-label="Search orders" value={find} onChange={(e) => setFind(e.target.value)} />
          {['ALL', 'OPEN', 'DELIVERED', 'CANCELLED', 'FAILED'].map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`h-8 px-3 rounded-full text-xs font-medium ${filter === f ? 'bg-[#0C2B1C] text-white' : 'bg-slate-100 text-slate-600'}`}>
              {f.charAt(0) + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
        <OrderTable rows={rows.slice(0, 100)} />
      </section>
    );
  }

  const isStock = view === 'SHIPMENTS';
  const rows = isStock ? batches : riders;
  return (
    <section className="gd-card-a p-4">
      {!rows.length && <p className="p-6 text-center text-sm text-slate-500">{isStock ? 'No stock batches logged yet.' : 'No active riders yet.'}</p>}
      <div className="divide-y divide-slate-100">
        {rows.map((r: any) => (
          <div key={r.id || r.batchCode} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <span>
              <b className="font-semibold">{isStock ? r.batchCode : r.name}</b>
              <span className="block text-xs text-slate-500">{isStock ? `${r.milkType} · ${r.status}` : r.facilityOrRoute || 'Satara'}</span>
            </span>
            {isStock ? (
              <span className="tabular-nums">{r.quantityLiters} L · {r.tempCelsius}°C</span>
            ) : (
              <a className="text-[#137A3B] font-medium" href={`tel:${r.phone}`}>{r.phone}</a>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
