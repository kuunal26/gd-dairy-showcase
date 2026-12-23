'use client';

import React, { useState, useEffect } from 'react';
import GoogleMapWrapper, { SATARA_LOCATIONS } from '@/components/maps/GoogleMapWrapper';
import { statusText, tr } from '@/lib/i18n';
import { orderNo } from '@/lib/orderNumber';
import { roundOf } from '@/lib/rules';
import { roundText } from '@/lib/rounds';

interface LiveRiderTrackingMapProps {
  order: {
    id: string | number;
    orderNumber?: string;
    lines?: any[];
    items?: any[];
    total?: number;
    totalAmount?: number;
    address?: string;
    slot?: string;
    status?: string;
    orderStatus?: string;
    packed?: boolean;
    deliveryType?: string;
    assignedRiderId?: string;
    assignedRiderName?: string;
    assignedRiderPhone?: string;
    assignedRiderVehicle?: string;
    assignedRiderRating?: number;
    etaMinutes?: number;
    estimatedDeliveryTime?: string;
    otpCode?: string;
    riderLocation?: { lat: number; lng: number; area?: string };
    hubLocation?: { name: string; lat: number; lng: number };
    customerLocation?: { lat: number; lng: number; area?: string };
  };
  onBack?: () => void;
  /** The order has something other than milk: say it goes in the next delivery batch. */
  byProducts?: boolean;
}

export default function LiveRiderTrackingMap({ order, onBack, byProducts }: LiveRiderTrackingMapProps) {
  const isStopped = order.orderStatus === 'CANCELLED' || order.orderStatus === 'FAILED';
  const isDelivered =
    order.orderStatus === 'DELIVERED' ||
    order.status?.toLowerCase().includes('delivered');
  const isOut =
    !isDelivered &&
    (order.orderStatus === 'OUT_FOR_DELIVERY' ||
      order.status?.toLowerCase().includes('out for delivery'));
  const isPacked =
    !isDelivered &&
    !isOut &&
    (order.orderStatus === 'PACKED' ||
      order.packed === true ||
      order.status?.toLowerCase().includes('packed'));
  const isPreparing = !isDelivered && !isOut && !isPacked;

  const riderName = order.assignedRiderName || '';
  const riderPhone = order.assignedRiderPhone || '';
  const riderVehicle = order.assignedRiderVehicle || tr('EV Delivery Vehicle');
  const round = order.deliveryType === 'SCHEDULED_ROUND' ? roundOf(order.estimatedDeliveryTime) : null;
  const etaMinutes = order.etaMinutes || 15;
  const otpCode = order.otpCode || '';
  const address = order.address || tr('Satara, Maharashtra');

  // Countdown timer for ETA
  const [secondsLeft, setSecondsLeft] = useState(etaMinutes * 60);

  useEffect(() => {
    if (isDelivered) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 60 ? s - 1 : s));
    }, 1000);
    return () => clearInterval(timer);
  }, [isDelivered]);

  const displayMins = Math.floor(secondsLeft / 60);

  // Map coordinates
  const hubCoords = {
    lat: order.hubLocation?.lat || SATARA_LOCATIONS.hub.lat,
    lng: order.hubLocation?.lng || SATARA_LOCATIONS.hub.lng,
    title: tr('GD Central Cold Hub (Hub Building)'),
  };

  const customerCoords = {
    lat: order.customerLocation?.lat || 17.6870,
    lng: order.customerLocation?.lng || 74.0060,
    title: tr('Your Delivery Address'),
    address,
  };

  const riderCoords = {
    lat: order.riderLocation?.lat || 17.6815,
    lng: order.riderLocation?.lng || 74.0005,
    title: `${riderName || tr('Delivery Partner')} 🛵`,
  };

  const navUrl = `https://www.google.com/maps/dir/?api=1&origin=${hubCoords.lat},${hubCoords.lng}&destination=${customerCoords.lat},${customerCoords.lng}&travelmode=two_wheeler`;

  if (isStopped) {
    return (
      <div className="rounded-3xl p-5 bg-slate-100 text-slate-800 flex flex-col gap-2">
        <b className="text-base">{tr(order.orderStatus === 'CANCELLED' ? 'Order cancelled' : 'Order not delivered')}</b>
        <span className="text-sm">{statusText(order.status)}</span>
        {onBack && (
          <button type="button" onClick={onBack} className="text-xs font-semibold underline self-start">
            ← {tr('Back to orders')}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 w-full animate-fadeIn pb-6 text-slate-800 mx-auto">
      {/* ─── MINIMAL HEADER CARD ─── */}
      <div className="rounded-3xl p-5 bg-[#0f5a2d] text-white shadow-md relative overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
            <span className="text-[11px] font-black uppercase tracking-wider text-[#CFEFB8]">
              {round ? tr('Delivery round') : tr('Live Express Delivery')}
            </span>
          </div>
        </div>

        {/* Big clean status title */}
        <h2 className="text-2xl font-black tracking-tight">
          {isDelivered
            ? tr('Delivered ✓')
            : isOut
            ? round
              ? tr('On the way')
              : tr('On the way · {mins} mins', { mins: displayMins })
            : isPacked
            ? tr('Order packed · searching for delivery partner')
            : tr('Warehouse is preparing your order')}
        </h2>

        <p className="text-xs text-white/85 mt-1">
          {isDelivered
            ? tr('Handed over safely at your doorstep')
            : isOut
            ? tr('Partner {name} is en route', { name: riderName.split(' ')[0] })
            : isPacked
            ? round
              ? tr('Order packed. It comes: {when}.', { when: roundText(round) })
              : tr('Order packed and assigned to nearest delivery partner')
            : round
            ? tr(byProducts ? 'Your products will be sent in the next delivery batch: {when}. Keep your 4-digit code ready at the door.' : 'Your order comes: {when}. Keep your 4-digit code ready at the door.', { when: roundText(round) })
            : tr('Items are being packed fresh at GD Central Cold Hub')}
        </p>

        {/* 4-Step Minimal Linear Progress Track */}
        <div className="grid grid-cols-4 gap-2 mt-5 pt-3 border-t border-white/15 text-[11px]">
          <div>
            <div
              className={`h-1 rounded-full mb-1.5 transition-all ${
                isPreparing || isPacked || isOut || isDelivered
                  ? 'bg-white'
                  : 'bg-white/20'
              }`}
            />
            <span
              className={`font-bold ${
                isPreparing ? 'text-white' : 'text-white/70'
              }`}
            >
              {tr('Preparing')}
            </span>
          </div>
          <div>
            <div
              className={`h-1 rounded-full mb-1.5 transition-all ${
                isPacked || isOut || isDelivered ? 'bg-white' : 'bg-white/20'
              }`}
            />
            <span
              className={`font-bold ${isPacked ? 'text-white' : 'text-white/70'}`}
            >
              {tr('Packed')}
            </span>
          </div>
          <div>
            <div
              className={`h-1 rounded-full mb-1.5 transition-all ${
                isOut || isDelivered ? 'bg-white' : 'bg-white/20'
              }`}
            />
            <span
              className={`font-bold ${isOut ? 'text-white' : 'text-white/70'}`}
            >
              {tr('On the way')}
            </span>
          </div>
          <div>
            <div
              className={`h-1 rounded-full mb-1.5 transition-all ${
                isDelivered ? 'bg-white' : 'bg-white/20'
              }`}
            />
            <span
              className={`font-bold ${
                isDelivered ? 'text-white' : 'text-white/70'
              }`}
            >
              {tr('Delivered')}
            </span>
          </div>
        </div>
      </div>

      {/* ─── LIVE MAP CONTAINER (MINIMAL & UNCLUTTERED) ─── */}
      <div className="rounded-3xl border border-slate-200 overflow-hidden shadow-xs bg-slate-900">
        <div className="w-full h-[220px]">
          <GoogleMapWrapper
            origin={hubCoords}
            destination={customerCoords}
            riderLocation={isOut ? riderCoords : undefined}
            zoom={14}
            showNavigationButton={false}
            showControls={false}
            className="w-full h-full border-none rounded-none"
            title={tr('Live Route')}
          />
        </div>
      </div>

      {/* ─── HANDOVER OTP & PARTNER (CLEAN ROW) ─── */}
      {!isDelivered && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* OTP Chip */}
          <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {tr('Doorstep OTP')}
              </span>
              <span className="text-xs text-slate-600">{tr('Share at delivery')}</span>
            </div>
            <span className="font-mono text-xl font-black text-slate-900 tracking-wider bg-slate-100 px-3 py-1 rounded-xl">
              {otpCode}
            </span>
          </div>

          {/* Delivery Partner Chip */}
          {riderName ? (
            <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-2xs flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E9F6DF] text-[#137A3B] flex items-center justify-center text-lg">
                  🛵
                </div>
                <div>
                  <span className="text-xs font-black text-slate-900 block">
                    {riderName}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {riderVehicle}
                  </span>
                </div>
              </div>
              <a
                href={`tel:${riderPhone}`}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
              >
                {tr('Call')}
              </a>
            </div>
          ) : (
            <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-2xs flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
              <span className="text-xs text-slate-600">
                {tr('Partner assigned once packed')}
              </span>
            </div>
          )}
        </div>
      )}

      {/* ─── ORDER NUMBER AND ADDRESS (the items are listed once, in the "Order Items" card below) ─── */}
      <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-2xs flex flex-col gap-2.5 text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="font-bold text-slate-900">
            {tr('Order')} #{orderNo(order)}
          </span>
          <span className="font-bold text-slate-600">
            ₹{order.totalAmount || order.total || 0}
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span className="truncate max-w-[280px]">📍 {address}</span>
          <a
            href={navUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#137A3B] font-bold hover:underline shrink-0"
          >
            {tr('Maps')} ↗
          </a>
        </div>
      </div>
    </div>
  );
}
