'use client';

// The warehouse's orders: what to pack, what is on the way, and every order with its full details.
// An order never leaves "All orders", whatever happens to it.
import React, { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COL_ORDERS } from '@/lib/models';
import { orderAddressText } from '@/lib/orderAddress';
import { orderRoundText } from '@/lib/rounds';

export type OrderView = 'PACK' | 'WAY' | 'ALL';
type Lang = 'EN' | 'MR';

const PAGE = 50;

export const orderItems = (order: any): any[] => order?.items || order?.lines || [];

/** "2 × Paneer 500 g": how many packs, of what, of which size. */
export const itemLine = (item: any) =>
  `${item.quantity || item.qty || 1} × ${item.productName || item.name}${item.unit ? ` ${item.unit}` : ''}`;

const inIndia = (iso: string | undefined, lang: Lang, options: Intl.DateTimeFormatOptions) => {
  const date = new Date(iso || '');
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(lang === 'MR' ? 'mr-IN' : 'en-IN', { timeZone: 'Asia/Kolkata', ...options });
};
const when = (iso: string | undefined, lang: Lang) => inIndia(iso, lang, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const dayTitle = (iso: string | undefined, lang: Lang) => {
  const day = inIndia(iso, lang, { day: 'numeric', month: 'short', year: 'numeric' });
  if (day === inIndia(new Date().toISOString(), lang, { day: 'numeric', month: 'short', year: 'numeric' })) return lang === 'MR' ? 'आज' : 'Today';
  if (day === inIndia(new Date(Date.now() - 86400000).toISOString(), lang, { day: 'numeric', month: 'short', year: 'numeric' })) return lang === 'MR' ? 'काल' : 'Yesterday';
  return day;
};

function statusOf(order: any, mr: boolean): { text: string; tone: string } {
  const green = 'bg-emerald-50 text-emerald-800 border-emerald-200';
  const amber = 'bg-amber-50 text-amber-800 border-amber-200';
  const red = 'bg-red-50 text-red-700 border-red-200';
  switch (order.orderStatus) {
    case 'DELIVERED':
      return { text: mr ? 'पोहोचवले' : 'Delivered', tone: green };
    case 'CANCELLED':
      return { text: mr ? 'रद्द' : 'Cancelled', tone: red };
    case 'FAILED':
      return { text: mr ? 'पोहोचवता आले नाही' : 'Not delivered', tone: red };
    case 'OUT_FOR_DELIVERY':
      return { text: mr ? 'मार्गावर' : 'On the way', tone: green };
    case 'PACKED':
      return { text: mr ? 'रायडरची वाट' : 'Waiting for rider', tone: amber };
    case 'PLACED':
      return { text: mr ? 'निश्चित' : 'Confirmed', tone: amber };
    default:
      return { text: mr ? 'पॅक करायचे' : 'To pack', tone: amber };
  }
}

function OrderCard({ order, lang, onPack }: { order: any; lang: Lang; onPack?: (order: any) => void }) {
  const mr = lang === 'MR';
  const status = statusOf(order, mr);
  const round = orderRoundText(order);
  const paid =
    order.paymentMethod === 'WALLET'
      ? mr ? 'GD वॉलेटमधून पैसे दिले' : 'Paid from GD Wallet'
      : order.paymentMethod === 'UPI_CASHFREE'
      ? mr ? 'ऑनलाइन पैसे दिले' : 'Paid online'
      : order.paymentMethod === 'COD'
      ? order.paymentStatus === 'PAID'
        ? mr ? 'रोख मिळाली' : 'Cash received'
        : mr ? `डिलिव्हरीवर रोख: ₹${order.totalAmount} घ्यायचे` : `Cash on delivery: collect ₹${order.totalAmount}`
      : order.paymentStatus === 'PAID'
      ? mr ? 'पैसे दिले' : 'Paid'
      : '';
  const facts = [
    paid,
    order.assignedRiderId && order.assignedRiderName ? `${mr ? 'रायडर' : 'Rider'}: ${order.assignedRiderName}` : '',
    order.packedAt ? `${mr ? 'पॅक' : 'Packed'}: ${when(order.packedAt, lang)}` : '',
    order.deliveredAt ? `${mr ? 'पोहोचवले' : 'Delivered'}: ${when(order.deliveredAt, lang)}` : '',
    order.failureReason ? `${mr ? 'कारण' : 'Reason'}: ${order.failureReason}` : '',
    order.refundedAmount ? `₹${order.refundedAmount} ${mr ? 'परत केले' : 'refunded'}` : '',
  ].filter(Boolean);

  return (
    <div className={`bg-white rounded-2xl p-4 border shadow-xs space-y-3 ${onPack ? 'border-amber-300' : 'border-slate-200'}`}>
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
        <div className="min-w-0">
          <span className="tabular-nums font-bold text-slate-900 text-sm">Order #{order.orderNumber || String(order.id).slice(-4)}</span>
          <span className="text-[11px] text-slate-500 block">
            {order.customerName}
            {order.phone && (
              <>
                {' • '}
                <a href={`tel:${order.phone}`} className="underline">📞 {order.phone}</a>
              </>
            )}
          </span>
          <span className="text-[11px] text-slate-500 block">
            {mr ? 'ऑर्डर' : 'Ordered'}: {when(order.createdAt, lang)}
          </span>
        </div>
        <div className="text-right shrink-0 space-y-1">
          <span className="tabular-nums font-bold text-[#137A3B] text-sm block">₹{order.totalAmount ?? order.total}</span>
          <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${status.tone}`}>{status.text}</span>
        </div>
      </div>

      {round && (
        <span className="inline-block rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold">
          🚚 {mr ? 'डिलिव्हरी' : 'Delivery'}: {round}
        </span>
      )}

      <div className="text-xs text-slate-600">
        <span className="text-slate-400">{mr ? 'पत्ता' : 'Drop'}: </span>
        <strong className="text-slate-800">{orderAddressText(order)}</strong>
      </div>

      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
        <span className="text-[10px] font-bold text-slate-400 block">{onPack ? (mr ? 'पॅक करायच्या वस्तू' : 'Items to pack') : mr ? 'वस्तू' : 'Items'}:</span>
        {orderItems(order).map((item: any, index: number) => (
          <div key={index} className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-bold text-slate-900">{itemLine(item)}</span>
            {item.subtotal != null && <span className="tabular-nums text-xs font-semibold text-slate-500">₹{item.subtotal}</span>}
          </div>
        ))}
      </div>

      {facts.length > 0 && <p className="text-[11px] text-slate-500">{facts.join(' · ')}</p>}

      {onPack && (
        <button
          type="button"
          onClick={() => onPack(order)}
          className="w-full py-2.5 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>{mr ? 'पॅक झाले, रायडरला पाठवा' : 'Mark Packed & Dispatch Rider'}</span>
        </button>
      )}
    </div>
  );
}

const Empty = ({ text }: { text: string }) => (
  <div className="p-8 text-center bg-white rounded-2xl border border-slate-200/80 text-slate-400 text-xs">{text}</div>
);

interface Props {
  lang: Lang;
  view: OrderView;
  onView: (view: OrderView) => void;
  toPack: any[];
  onTheWay: any[];
  onPack: (order: any) => void;
}

export default function WarehouseOrders({ lang, view, onView, toPack, onTheWay, onPack }: Props) {
  const mr = lang === 'MR';
  const [count, setCount] = useState(PAGE);
  const [all, setAll] = useState<any[] | null>(null);
  const [failed, setFailed] = useState(false);

  // The history is read only while it is on screen.
  useEffect(() => {
    if (view !== 'ALL') return;
    return onSnapshot(
      query(collection(db, COL_ORDERS), orderBy('createdAt', 'desc'), limit(count)),
      (snap) => {
        setFailed(false);
        setAll(snap.docs.map((d) => ({ ...d.data(), id: d.id })));
      },
      (error) => {
        console.warn('Order history:', error);
        setFailed(true);
      }
    );
  }, [view, count]);

  const tabs: Array<[OrderView, string, number]> = [
    ['PACK', mr ? 'पॅक करायचे' : 'To pack', toPack.length],
    ['WAY', mr ? 'मार्गावर' : 'On the way', onTheWay.length],
    ['ALL', mr ? 'सर्व ऑर्डर' : 'All orders', 0],
  ];

  return (
    <div className="space-y-3">
      <div role="tablist" className="grid grid-cols-3 gap-1 p-1 bg-white rounded-2xl border border-slate-200/80">
        {tabs.map(([id, label, number]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => onView(id)}
            className={`h-10 rounded-xl text-xs font-bold transition-colors ${view === id ? 'bg-[#137A3B] text-white' : 'text-slate-600'}`}
          >
            {label}
            {number > 0 && <span className="tabular-nums"> ({number})</span>}
          </button>
        ))}
      </div>

      {view === 'PACK' &&
        (toPack.length === 0 ? (
          <Empty text={mr ? 'सर्व ऑर्डर पॅक झाल्या.' : 'All orders packed. Nothing is waiting.'} />
        ) : (
          toPack.map((order) => <OrderCard key={order.id} order={order} lang={lang} onPack={onPack} />)
        ))}

      {view === 'WAY' &&
        (onTheWay.length === 0 ? (
          <Empty text={mr ? 'मार्गावर एकही ऑर्डर नाही.' : 'No order is on the way.'} />
        ) : (
          onTheWay.map((order) => <OrderCard key={order.id} order={order} lang={lang} />)
        ))}

      {view === 'ALL' && (
        <>
          {failed && <p role="alert" className="text-xs font-semibold text-red-700">{mr ? 'ऑर्डर लोड झाल्या नाहीत. इंटरनेट तपासा.' : 'Could not load the orders. Check your internet.'}</p>}
          {all === null ? (
            !failed && <Empty text={mr ? 'लोड होत आहे…' : 'Loading…'} />
          ) : all.length === 0 ? (
            <Empty text={mr ? 'अजून एकही ऑर्डर नाही.' : 'No orders yet.'} />
          ) : (
            all.map((order, index) => {
              const day = dayTitle(order.createdAt, lang);
              return (
                <React.Fragment key={order.id}>
                  {(index === 0 || day !== dayTitle(all[index - 1].createdAt, lang)) && <h3 className="px-1 pt-1 text-xs font-bold text-slate-500">{day}</h3>}
                  <OrderCard order={order} lang={lang} />
                </React.Fragment>
              );
            })
          )}
          {all !== null && all.length >= count && (
            <button type="button" onClick={() => setCount(count + PAGE)} className="w-full py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 font-bold text-xs">
              {mr ? 'जुन्या ऑर्डर दाखवा' : 'Show older orders'}
            </button>
          )}
        </>
      )}
    </div>
  );
}
