'use client';

import { orderAddressText, orderDirectionsUrl, orderHasPin } from '@/lib/orderAddress';
import { Navigation, Phone } from 'lucide-react';
import RiderMilkRound from './RiderMilkRound';
import { RIDER_PAY_INSTANT } from '@/lib/rules';
import { orderRoundText } from '@/lib/rounds';
import React from 'react';
import { RouteStop, DailyRoute } from '@/lib/models';

interface RiderOrdersViewProps {
  route: DailyRoute | null;
  onSelectStopForDrop: (stop: RouteStop) => void;
  onNavigateToMap: (stop: RouteStop) => void;
  liveRetailOrders?: any[];
  onAcceptOrder?: (order: any) => void;
  onCompleteOrder?: (orderId: string) => void;
  onSimulateOrder?: () => void;
  riderId?: string;
  milkStops?: any[];
  onFailOrder?: (orderId: string) => void;
}

export default function RiderOrdersView({
  route,
  onSelectStopForDrop,
  onNavigateToMap,
  liveRetailOrders = [],
  onAcceptOrder,
  onCompleteOrder,
  onSimulateOrder,
  riderId,
  milkStops = [],
  onFailOrder,
}: RiderOrdersViewProps) {
  // Unclaimed packed orders, plus this rider's own. Never another rider's.
  const retail = liveRetailOrders.filter(
    (o) =>
      (o.orderStatus === 'PACKED' && (!o.assignedRiderId || o.assignedRiderId === riderId)) ||
      (o.orderStatus === 'OUT_FOR_DELIVERY' && o.assignedRiderId === riderId)
  );
  const btn = 'h-11 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition-colors';

  return (
    <div className="flex flex-col gap-5 px-4 pt-4 pb-6 text-[#0C2B1C]">
      {/* ─── EXPRESS ORDERS ─── */}
      {retail.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Product orders <span className="text-slate-400 font-normal">{retail.length}</span>
          </h2>
          {retail.map((ord) => {
            const isOut = ord.orderStatus === 'OUT_FOR_DELIVERY';
            // Cash on delivery: the customer pays the rider at the door.
            const cash = ord.paymentMethod === 'COD' && ord.paymentStatus !== 'PAID';
            const where = orderAddressText(ord);
            const navUrl = orderDirectionsUrl(ord);
            return (
              <article key={ord.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">#{ord.orderNumber || String(ord.id).slice(-4)}</span>
                  <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${isOut ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
                    {isOut ? 'On the way' : 'Packed · ready to pick'}
                  </span>
                </div>
                {cash && (
                  <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-sm font-semibold text-amber-900">
                    💵 Collect ₹{Number(ord.totalAmount || 0).toLocaleString('en-IN')} cash from the customer
                  </p>
                )}
                <div className="text-sm">
                  {orderRoundText(ord) && <p className="text-xs font-semibold text-emerald-800">🚚 Delivery: {orderRoundText(ord)}</p>}
                  <p className="font-medium">{ord.customerName || 'Customer'}</p>
                  <p className="text-slate-700 text-xs mt-0.5">{where}</p>
                  <p className="text-[11px] mt-0.5 text-slate-400">
                    {orderHasPin(ord) ? '📍 Exact pin shared' : 'No map pin: follow the typed address or call'}
                  </p>
                  {ord.phone && (
                    <a href={`tel:${ord.phone}`} className="inline-flex items-center gap-1 text-xs font-medium text-[#137A3B] mt-1">
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" /> Call {ord.phone}
                    </a>
                  )}
                  <p className="text-slate-500 text-xs mt-1">
                    {(ord.items || ord.lines || []).map((i: any) => `${i.quantity || 1} × ${i.productName || i.name}`).join(', ')}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <a href={navUrl} target="_blank" rel="noopener noreferrer" className={`${btn} bg-slate-100 hover:bg-slate-200`}>
                    <Navigation className="w-4 h-4" aria-hidden="true" /> Directions
                  </a>
                  {isOut ? (
                    <button type="button" onClick={() => onCompleteOrder?.(ord.id)} className={`${btn} bg-[#137A3B] hover:bg-[#0F6230] text-white`}>
                      {cash ? 'Cash collected · Delivered' : 'Mark delivered'}
                    </button>
                  ) : (
                    <button type="button" onClick={() => onAcceptOrder?.(ord)} className={`${btn} bg-[#137A3B] hover:bg-[#0F6230] text-white`}>
                      Accept · ₹{RIDER_PAY_INSTANT}
                    </button>
                  )}
                </div>
                {isOut && (
                  <button type="button" onClick={() => onFailOrder?.(ord.id)} className="w-full text-xs text-red-700 underline">
                    Could not deliver
                  </button>
                )}
              </article>
            );
          })}
        </section>
      )}

      <RiderMilkRound stops={milkStops} />
    </div>
  );
}
