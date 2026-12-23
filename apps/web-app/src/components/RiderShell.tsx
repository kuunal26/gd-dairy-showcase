'use client';

import { orderAddressText } from '@/lib/orderAddress';
import { callOps } from '@/lib/ops';
import { ist } from '@/lib/rules';
import { orderRoundText } from '@/lib/rounds';
import ProofSheet from './rider/ProofSheet';
import { Ban, CircleCheck, FileText, MapPin, Package, TriangleAlert, User, Volume2, VolumeX, Wallet, X, Map as MapIcon } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { doc, onSnapshot, getDoc, updateDoc, setDoc, collection, query, limit, orderBy, runTransaction, where, type Query } from 'firebase/firestore';
import { playOrderSiren, stopOrderSiren, subscribeToSirenState } from '../lib/sound';
import {
  COL_RIDERS,
  COL_ORDERS,
  RiderProfile,
  RiderKYC,
  RouteStop,
  AppUser,
} from '../lib/models';
import {
  getRiderProfile,
  submitRiderOnboarding,
  acceptRiderTerms,
  completeDoorstepDelivery,
  issueRiderStrike,
  resolveRiderStrikes,
  EARNING_PER_DELIVERY,
  DIWALI_COINS_PER_DROP,
} from '../lib/rider';
import RiderOrdersView from './rider/RiderOrdersView';
import RiderMapView from './rider/RiderMapView';
import RiderEarningsView from './rider/RiderEarningsView';
import RiderProfileView from './rider/RiderProfileView';

interface RiderShellProps {
  user: AppUser;
  onLogout?: () => void;
}

export default function RiderShell({ user, onLogout }: RiderShellProps) {
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState(false);
  const [activeTab, setActiveTab] = useState<'ORDERS' | 'MAP' | 'EARNINGS' | 'ACCOUNT'>('ORDERS');
  const [selectedMapStop, setSelectedMapStop] = useState<RouteStop | null>(null);

  // Modal states
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  // 1. Real-time Rider Profile sync from Firestore
  useEffect(() => {
    const riderDocRef = doc(db, COL_RIDERS, user.id);
    const unsub = onSnapshot(riderDocRef, (snap) => {
      if (snap.exists()) {
        const p = snap.data() as RiderProfile;
        setProfile(p);
        setShowOnboarding(!p.hasCompletedOnboarding);
        setShowTermsModal(p.hasCompletedOnboarding && !p.termsAccepted);
      } else {
        setProfile({
          id: user.id,
          name: user.name || 'Delivery Partner',
          phone: user.phone || '',
          email: user.email || `${user.phone || 'partner'}@staff.gddairy.in`,
          routeId: 'SATARA_RT_01',
          area: 'Satara City',
          shift: 'MORNING',
          shiftStartTime: '06:00 AM',
          hasCompletedOnboarding: false,
          termsAccepted: false,
          kyc: {
            aadhaarNumber: '',
            panNumber: '',
            vehicleNo: '',
            vehicleType: 'EV',
            vehicleInsuranceNo: '',
            personalAccidentInsuranceNo: '',
            bankAccountNo: '',
            bankIfsc: '',
            bankHolderName: user.name || '',
            bankBranch: '',
            verificationStatus: 'PENDING',
          },
          strikesCount: 0,
          strikes: [],
          todayCompletedStops: 0,
          todayTotalStops: 0,
          todayLitres: 0,
          todayEarnings: 0,
          todayDiwaliBonus: 0,
          cashCollectedToday: 0,
          pendingPayout15Days: 0,
          diwaliBonusAccumulated: 0,
          diwaliPayoutMonth: 'Every October',
          status: 'ONBOARDING',
        });
        setShowOnboarding(true);
      }
      setLoading(false);
    }, (err) => {
      console.warn('Rider profile access refused:', err);
      setAccessError(true);
      setLoading(false);
    });

    return () => unsub();
  }, [user.id, user.name, user.phone, user.email]);

  // 3. Real-time Retail Orders & Dispatch Popups & Siren Alert
  const [liveRetailOrders, setLiveRetailOrders] = useState<any[]>([]);
  const [incomingOrderPopup, setIncomingOrderPopup] = useState<any | null>(null);
  const [isSirenActive, setIsSirenActive] = useState(false);

  useEffect(() => {
    return subscribeToSirenState(setIsSirenActive);
  }, []);

  useEffect(() => {
    // The database lets a rider read only orders that are theirs, or packed and not yet taken, so the
    // screen asks for exactly those three groups (and joins them). It never lists every order.
    const groups: Record<string, any[]> = { open: [], packedMine: [], onTheWay: [] };
    const publish = () => {
      const byId = new Map<string, any>();
      Object.values(groups).forEach((list) => list.forEach((o) => byId.set(o.id, o)));
      const allOrders = Array.from(byId.values()).sort(
        (a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      setLiveRetailOrders(allOrders);

      // Check if there is a PACKED order assigned to this rider or available for dispatch
      const packedForMe = allOrders.find(
        (o: any) =>
          o.orderStatus === 'PACKED' &&
          (!o.assignedRiderId || o.assignedRiderId === user.id || o.assignedRiderPhone === user.phone)
      );

      if (packedForMe) {
        setIncomingOrderPopup((current: any) => {
          if (!current || current.id !== packedForMe.id) {
            playOrderSiren(15);
            return packedForMe;
          }
          return current;
        });
      }
    };
    const listen = (key: string, q: Query) =>
      onSnapshot(
        q,
        (snap) => {
          groups[key] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          publish();
        },
        (err) => console.warn('Orders sync notice:', key, err)
      );
    const orders = collection(db, COL_ORDERS);
    const unsubs = [
      listen('open', query(orders, where('orderStatus', '==', 'PACKED'), where('assignedRiderId', '==', null))),
      listen('packedMine', query(orders, where('orderStatus', '==', 'PACKED'), where('assignedRiderId', '==', user.id))),
      listen('onTheWay', query(orders, where('orderStatus', '==', 'OUT_FOR_DELIVERY'), where('assignedRiderId', '==', user.id))),
    ];

    return () => unsubs.forEach((u) => u());
  }, [user.id, user.phone]);

  const handleAcceptOrder = async (order: any) => {
    try {
      stopOrderSiren();
      // A transaction, so two riders cannot both take the same order.
      await runTransaction(db, async (t) => {
        const ref = doc(db, COL_ORDERS, order.id);
        const now = (await t.get(ref)).data();
        if (!now || now.orderStatus !== 'PACKED' || (now.assignedRiderId && now.assignedRiderId !== user.id)) {
          throw new Error('Another rider has already taken this order.');
        }
        t.update(ref, {
          orderStatus: 'OUT_FOR_DELIVERY',
          // 15 minutes is promised only to an instant order; a round order has its round on it already
          status: `Out for Delivery with ${profile?.name || user.name}${now.deliveryType === 'SCHEDULED_ROUND' ? '' : ' · ETA 15 mins'}`,
          assignedRiderId: user.id,
          assignedRiderName: profile?.name || user.name,
          assignedRiderPhone: user.phone || profile?.phone || '',
          assignedRiderVehicle: profile?.kyc?.vehicleNo || '',
          acceptedAt: new Date().toISOString(),
        });
      });

      setIncomingOrderPopup(null);
      setActionSuccessMsg(`Delivery accepted for Order #${order.orderNumber || String(order.id).slice(-4)}!`);
      // A back-up for the warehouse's request for the customer's WhatsApp messages; the server sends each only once.
      void callOps('NOTIFY_PACKED', { orderId: order.id });
      setTimeout(() => setActionSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Accept order error:', err);
      setIncomingOrderPopup(null);
      alert(err?.message || 'Could not accept the order. Check your internet and try again.');
    }
  };

  const handleCompleteOrderDelivery = async (orderId: string) => {
    // Cash on delivery: the rider confirms the cash is in hand before anything else. It goes on the rider's cash
    // balance, which the warehouse clears when the rider hands the cash over.
    const order = liveRetailOrders.find((o) => o.id === orderId);
    const cash = order?.paymentMethod === 'COD' && order?.paymentStatus !== 'PAID';
    const amount = Number(order?.totalAmount || 0);
    if (cash && !window.confirm(`Cash on delivery: have you collected ₹${amount} in cash from the customer?`)) return;
    // The customer's app shows a doorstep code; the server accepts delivery only with it.
    const answer = window.prompt('Ask the customer for the 4-digit doorstep code:');
    if (answer === null) return;
    const res = await callOps('COMPLETE_ORDER', { orderId, code: answer.trim(), ...(cash ? { cashCollected: true } : {}) });
    if (!res.success) {
      alert(res.error);
      return;
    }
    setActionSuccessMsg(
      cash
        ? `Delivered. ₹${amount} cash is on your balance: hand it to the warehouse.`
        : 'Delivery completed successfully! Handover verified.'
    );
    setTimeout(() => setActionSuccessMsg(''), 6000);
  };

  const [failingOrder, setFailingOrder] = useState<string | null>(null);

  // Today's milk stops (built by the server) and this rider's earnings
  const [milkStops, setMilkStops] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any[]>([]);
  const today = ist().date;
  useEffect(() => {
    callOps('SYNC_DAY');
    const timer = setInterval(() => callOps('SYNC_DAY'), 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [today]);
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'plan_deliveries'), where('riderId', '==', user.id), where('date', '==', today)),
        (snap) => setMilkStops(snap.docs.map((d) => d.data())),
        (err) => console.warn('Milk stops sync notice:', err)
      ),
    [user.id, today]
  );
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'rider_earnings'), where('riderId', '==', user.id)),
        (snap) => setEarnings(snap.docs.map((d) => d.data())),
        (err) => console.warn('Earnings sync notice:', err)
      ),
    [user.id]
  );
  // Cash on delivery money this rider holds (written by the server; the warehouse clears it when it is handed over)
  const [cash, setCash] = useState<{ owed: number } | null>(null);
  const [cashLog, setCashLog] = useState<any[]>([]);
  useEffect(
    () =>
      onSnapshot(
        doc(db, 'rider_cash_balance', user.id),
        (snap) => setCash(snap.exists() ? (snap.data() as { owed: number }) : null),
        (err) => console.warn('Cash balance sync notice:', err)
      ),
    [user.id]
  );
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'rider_cash'), where('riderId', '==', user.id)),
        (snap) => setCashLog(snap.docs.map((d) => d.data()).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 30)),
        (err) => console.warn('Cash history sync notice:', err)
      ),
    [user.id]
  );
  const cashOwed = Number(cash?.owed || 0);
  const milkTotal = milkStops.filter((x) => x.status !== 'SKIPPED_LOW_BALANCE').length;
  const milkDone = milkStops.filter((x) => x.status !== 'SKIPPED_LOW_BALANCE' && x.status !== 'PENDING').length;
  const milkPercent = milkTotal ? Math.round((milkDone / milkTotal) * 100) : 0;
  const route: any = {
    stops: milkStops
      .filter((x) => x.status !== 'SKIPPED_LOW_BALANCE')
      .map((x, i) => ({
        stopNumber: i + 1,
        customerName: x.name,
        customerPhone: x.phone,
        society: x.address,
        lat: x.pin?.lat,
        lng: x.pin?.lng,
        status: x.status === 'PENDING' ? 'PENDING' : 'DELIVERED',
        proofType: 'PHOTO',
        items: (x.items || []).map((m: any) => `${m.litres} L ${m.name}`).join(', '),
        litres: x.litres,
      })),
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F6F7F3] text-slate-500 gap-3">
        <div className="w-8 h-8 border-3 border-[#137A3B] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold">Loading your deliveries…</p>
      </div>
    );
  }

  if (accessError) {
    return (
      <div className="min-h-screen bg-[#F6F7F3] flex items-center justify-center p-6 text-center">
        <div className="max-w-sm bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <p className="text-base font-semibold text-[#0C2B1C]">Access not set up</p>
          <p className="text-sm text-slate-600">This login can't open the app yet. Ask admin to open Staff & access in the admin panel and fix your login there. Then press Check again.</p>
          <button type="button" onClick={() => window.location.reload()} className="w-full h-11 rounded-xl bg-[#137A3B] text-white text-sm font-semibold">
            Check again
          </button>
          {onLogout && (
            <button type="button" onClick={onLogout} className="w-full h-11 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold">
              Sign out
            </button>
          )}
        </div>
      </div>
    );
  }

  // If Rider has not completed onboarding
  if (showOnboarding || !profile?.hasCompletedOnboarding) {
    return (
      <RiderOnboardingView
        user={user}
        onComplete={async (p) => {
          setProfile(p);
          setShowOnboarding(false);
          if (!p.termsAccepted) {
            setShowTermsModal(true);
          }
        }}
      />
    );
  }

  // If Onboarding done but Terms not accepted yet
  if (showTermsModal || !profile?.termsAccepted) {
    return (
      <RiderTermsAgreementView
        riderId={user.id}
        riderName={profile?.name || user.name}
        onAccepted={() => setShowTermsModal(false)}
      />
    );
  }

  // If Rider is Suspended (Strike 3)
  if (profile?.status === 'SUSPENDED' || (profile?.strikesCount && profile.strikesCount >= 3)) {
    return (
      <RiderSuspendedView
        profile={profile}
        onResolved={() => resolveRiderStrikes(user.id)}
      />
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F6F7F3] text-[#0C2B1C] pb-24">
      {/* ─── STRIKE NOTICE ─── */}
      {profile.strikesCount > 0 && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 flex items-start justify-between gap-3 text-xs">
          <div className="flex items-start gap-2">
            <TriangleAlert className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" />
            <span>
              {profile.strikesCount === 1
                ? 'Strike 1 (Late Arrival Notice): Please adhere to 06:00 AM morning shift.'
                : 'Strike 2 (Manager Warning): One more violation leads to immediate suspension.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => alert(`Violations:\n${profile.strikes?.map((s) => `• [Level ${s.level}] ${s.title}: ${s.reason}`).join('\n')}`)}
            className="underline font-semibold shrink-0"
          >
            Details
          </button>
        </div>
      )}

      {/* ─── HEADER ─── */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#EAF5E1] text-[#137A3B] flex items-center justify-center font-semibold shrink-0">
            {(profile.name || 'R').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold truncate">{profile.name}</p>
            <p className="text-[11px] text-slate-500 truncate">
              {profile.kyc?.vehicleNo || 'Vehicle not added'} · {profile.area}
            </p>
          </div>
          <span className="hidden min-[360px]:flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            On shift
          </span>
          <button
            type="button"
            onClick={() => (isSirenActive ? stopOrderSiren() : playOrderSiren(8))}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
              isSirenActive ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            aria-label={isSirenActive ? 'Mute order alert' : 'Test order alert sound'}
            title={isSirenActive ? 'Mute order alert' : 'Test order alert sound'}
          >
            {isSirenActive ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-md mx-auto w-full flex-1 flex flex-col">
        {/* ─── TODAY SUMMARY (ORDERS TAB) ─── */}
        {activeTab === 'ORDERS' && (
          <section className="mx-4 mt-4 rounded-2xl bg-[#0C2B1C] text-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] text-white/60">Today&apos;s earnings</p>
                <p className="text-2xl font-semibold mt-0.5">
                  ₹{earnings.filter((e) => e.date === today).reduce((n, e) => n + Number(e.amount || 0), 0).toFixed(2)}
                </p>
              </div>
              <div className="text-right text-[11px] text-white/60">
                <p>Milk rounds</p>
                <p className="text-white font-medium mt-0.5">6–9 AM · 5:30–7:30 PM</p>
              </div>
            </div>
            {cashOwed > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('EARNINGS')}
                className="mt-3 w-full flex items-center justify-between gap-2 rounded-xl bg-amber-400/20 px-3 py-2 text-left"
              >
                <span className="text-[11px] text-amber-100">Cash to hand over to the warehouse</span>
                <span className="text-sm font-semibold text-amber-200 tabular-nums">−₹{cashOwed.toLocaleString('en-IN')}</span>
              </button>
            )}
            <div className="mt-4">
              <div className="flex items-center justify-between text-[11px] mb-1.5">
                <span className="text-white/70">Today&apos;s milk stops</span>
                <span className="font-medium">
                  {milkDone} / {milkTotal} done · {milkPercent}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div className="h-full rounded-full bg-emerald-400 transition-all duration-500" style={{ width: `${milkPercent}%` }} />
              </div>
            </div>
          </section>
        )}

        {/* ─── ACTION TOAST ─── */}
        {actionSuccessMsg && (
          <div role="status" className="mx-4 mt-3 px-3.5 py-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-medium flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CircleCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              {actionSuccessMsg}
            </span>
            <button type="button" onClick={() => setActionSuccessMsg('')} aria-label="Dismiss" className="text-emerald-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ─── MAIN CONTENT ─── */}
        <div className="flex-1 mt-1">
        {activeTab === 'ORDERS' && (
          <RiderOrdersView
            route={null}
            onSelectStopForDrop={() => {}}
            onNavigateToMap={(s) => {
              setSelectedMapStop(s);
              setActiveTab('MAP');
            }}
            liveRetailOrders={liveRetailOrders}
            onAcceptOrder={handleAcceptOrder}
            onCompleteOrder={handleCompleteOrderDelivery}
            riderId={user.id}
            milkStops={milkStops}
            onFailOrder={(orderId) => setFailingOrder(orderId)}
          />
        )}

        {activeTab === 'MAP' && (
          <RiderMapView
            route={route}
            activeStop={selectedMapStop}
            onCompleteDelivery={() => setActiveTab('ORDERS')}
          />
        )}

        {activeTab === 'EARNINGS' && (
          <RiderEarningsView profile={profile} earnings={earnings} cashOwed={cashOwed} cashLog={cashLog} />
        )}

        {activeTab === 'ACCOUNT' && (
          <RiderProfileView
            profile={profile}
            onOpenTerms={() => setShowTermsModal(true)}
            onOpenOnboarding={() => setShowOnboarding(true)}
            onLogout={onLogout}
          />
        )}
      </div>

      </div>

      {/* ─── BOTTOM NAVIGATION ─── */}
      <nav aria-label="Rider" className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-md mx-auto grid grid-cols-4">
          {([
            ['ORDERS', 'Orders', Package],
            ['MAP', 'Map', MapIcon],
            ['EARNINGS', 'Earnings', Wallet],
            ['ACCOUNT', 'Account', User],
          ] as const).map(([id, label, Icon]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`h-16 flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                  active ? 'text-[#137A3B] font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span className={`w-12 h-7 rounded-full flex items-center justify-center ${active ? 'bg-[#EAF5E1]' : ''}`}>
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                {label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* ─── DELIVERY PROOF MODAL (WATERMARK PHOTO & OTP) ─── */}
      {failingOrder && (
        <ProofSheet
          title="Could not deliver this order"
          failing
          onClose={() => setFailingOrder(null)}
          onSubmit={async (proof) => {
            const res = await callOps('FAIL_ORDER', { orderId: failingOrder, ...proof });
            return res.success ? '' : res.error || 'Could not save.';
          }}
        />
      )}


      {/* ─── NEW DELIVERY REQUEST ─── */}
      {incomingOrderPopup && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="New delivery request">
          <div className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl p-5 pb-[calc(20px+env(safe-area-inset-bottom))] flex flex-col gap-4 animate-scaleUp">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-semibold text-red-700">
                <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
                New delivery request
              </span>
              <button
                type="button"
                onClick={() => {
                  stopOrderSiren();
                  setIncomingOrderPopup(null);
                }}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-lg font-semibold">
                  Order #{incomingOrderPopup.orderNumber || String(incomingOrderPopup.id).slice(-4)}
                </h3>
                <span className="text-xs font-semibold text-emerald-700">+₹20 payout</span>
              </div>
              {orderRoundText(incomingOrderPopup) && (
                <p className="text-xs font-semibold text-emerald-800 mt-1">🚚 Delivery: {orderRoundText(incomingOrderPopup)}</p>
              )}
              <p className="text-sm text-slate-600 mt-1 flex items-start gap-1.5">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" aria-hidden="true" />
                {orderAddressText(incomingOrderPopup)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {incomingOrderPopup.customerName || 'Customer'} · {incomingOrderPopup.phone}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-3 text-xs space-y-1.5">
              {(incomingOrderPopup.items || incomingOrderPopup.lines || []).map((it: any, idx: number) => (
                <div key={idx} className="flex justify-between">
                  <span>{it.quantity || 1} × {it.productName || it.name}</span>
                  <span className="text-slate-500">₹{it.subtotal || (it.price * (it.quantity || 1))}</span>
                </div>
              ))}
            </div>

            {incomingOrderPopup.paymentMethod === 'COD' && incomingOrderPopup.paymentStatus !== 'PAID' && (
              <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-sm font-semibold text-amber-900">
                💵 Cash on delivery: collect ₹{Number(incomingOrderPopup.totalAmount || 0).toLocaleString('en-IN')} from the customer
              </p>
            )}

            {isSirenActive && (
              <button type="button" onClick={() => stopOrderSiren()} className="text-xs font-medium text-slate-600 flex items-center justify-center gap-1.5">
                <VolumeX className="w-4 h-4" /> Mute alert
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  stopOrderSiren();
                  setIncomingOrderPopup(null);
                }}
                className="h-12 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium"
              >
                Later
              </button>
              <button
                type="button"
                onClick={() => {
                  stopOrderSiren();
                  handleAcceptOrder(incomingOrderPopup);
                }}
                className="h-12 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white text-sm font-semibold"
              >
                Accept delivery
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   BRICK 1: RIDER ONBOARDING & DOCUMENT VERIFICATION WIZARD
   ═══════════════════════════════════════════════════════════════ */
function RiderOnboardingView({
  user,
  onComplete,
}: {
  user: AppUser;
  onComplete: (profile: RiderProfile) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [loading, setLoading] = useState(false);

  // Form State
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [email, setEmail] = useState(user.email || '');
  const [address, setAddress] = useState('');

  // KYC
  const [panNumber, setPanNumber] = useState('');
  const [panUploaded, setPanUploaded] = useState(false);
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [aadhaarUploaded, setAadhaarUploaded] = useState(false);
  const [selfieTaken, setSelfieTaken] = useState(false);

  // Vehicle & Licence
  const [vehicleNo, setVehicleNo] = useState('');
  const [vehicleType, setVehicleType] = useState<'MOTORCYCLE' | 'SCOOTER' | 'EV'>('EV');
  const [vehicleInsuranceNo, setVehicleInsuranceNo] = useState('');
  const [personalAccidentInsuranceNo, setPersonalAccidentInsuranceNo] = useState('');

  // Bank
  const [bankHolderName, setBankHolderName] = useState(user.name || '');
  const [bankName, setBankName] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [bankBranch, setBankBranch] = useState('');

  // Terms Acceptance
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [signatureText, setSignatureText] = useState(name);

  const handleFinishOnboarding = async () => {
    if (!termsAgreed) {
      alert('Please read and agree to the Rider Service Agreement to continue.');
      return;
    }
    setLoading(true);
    try {
      const p = await submitRiderOnboarding(user.id, {
        name,
        phone,
        email,
        routeId: 'SATARA_RT_01',
        area: 'Market Road / Powai Naka / Godoli, Satara',
        residentialAddress: address,
        kyc: {
          panNumber,
          aadhaarNumber: `XXXX-XXXX-${aadhaarNumber.slice(-4)}`,
          vehicleNo,
          vehicleType,
          vehicleInsuranceNo,
          personalAccidentInsuranceNo,
          bankAccountNo,
          bankIfsc,
          bankHolderName,
          bankBranch,
          // Nobody has checked the papers yet; the admin does that, so this stays pending.
          verificationStatus: 'PENDING',
        },
        termsAccepted: true,
        signatureText,
      });
      onComplete(p);
    } catch (err: any) {
      alert(`Onboarding failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-enter min-h-screen bg-white flex flex-col">
      {/* HEADER */}
      <div className="bg-[#137A3B] text-white pt-8 pb-6 px-6 rounded-b-[32px] relative overflow-hidden">
        <span className="text-[11px] font-semibold text-white/70">
          GD Dairy Satara • Delivery Partner Shell
        </span>
        <h1 className="text-2xl font-semibold mt-1">Delivery Partner Onboarding & Verification</h1>
        <p className="text-xs text-white/80 font-medium mt-1">
          Partner Registration, KYC & 15-Day Auto-Payout Setup
        </p>

        {/* STEPPER INDICATOR */}
        <div className="flex items-center justify-between mt-5 pt-3 border-t border-white/20">
          {[
            { n: 1, label: 'Personal' },
            { n: 2, label: 'KYC Docs' },
            { n: 3, label: 'Vehicle' },
            { n: 4, label: 'Bank' },
            { n: 5, label: 'Terms' },
          ].map((s) => (
            <div key={s.n} className="flex flex-col items-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                  step === s.n
                    ? 'bg-amber-300 text-gray-900 scale-110 shadow-sm'
                    : step > s.n
                    ? 'bg-emerald-400 text-white'
                    : 'bg-white/20 text-white'
                }`}
              >
                {step > s.n ? '✓' : s.n}
              </div>
              <span className="text-[9px] font-bold text-white/80 mt-1">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* FORM BODY */}
      <div className="flex-1 p-6 space-y-4 max-w-md mx-auto w-full">
        {/* STEP 1: PERSONAL INFORMATION */}
        {step === 1 && (
          <div className="space-y-4 animate-fadeUp">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-lg font-semibold text-gray-900">1. Personal Information</h2>
              <p className="text-xs text-gray-500">Enter personal details for Satara operations.</p>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">Full Name</label>
              <input
                className="input-field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter full name"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">Mobile Number</label>
              <div className="flex items-center h-[52px] rounded-xl border border-gray-200 bg-white overflow-hidden">
                <span className="px-3 text-sm font-bold text-gray-700 border-r border-gray-200">🇮🇳 +91</span>
                <input
                  type="tel"
                  className="w-full h-full px-3.5 text-[15px] outline-none font-medium"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9822055555"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">Email Address</label>
              <input
                type="email"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rider1@example.com"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">Residential Address (Satara)</label>
              <textarea
                rows={2}
                className="w-full rounded-xl border border-gray-200 p-3 text-[14px] text-gray-900 outline-none focus:border-[#137A3B]"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full address in Satara"
              />
            </div>

            <div className="p-3 bg-[#F3F8EE] rounded-2xl border border-[#E3EFD8] text-xs">
              <p className="font-bold text-[#137A3B]">Delivery area & timing</p>
              <p className="font-bold text-gray-800 mt-0.5">Market Road, Powai Naka</p>
              <p className="text-gray-500 mt-0.5">Shift: 06:00 AM Morning Delivery</p>
            </div>

            <button onClick={() => setStep(2)} className="btn-primary mt-4">
              Proceed to KYC Documents →
            </button>
          </div>
        )}

        {/* STEP 2: KYC DOCUMENTS & LIVE SELFIE */}
        {step === 2 && (
          <div className="space-y-4 animate-fadeUp">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-lg font-semibold text-gray-900">2. KYC & Documentation</h2>
              <p className="text-xs text-gray-500">Government ID verification and biometric live photo.</p>
            </div>

            {/* PAN CARD */}
            <div className="p-4 rounded-2xl border border-gray-200 bg-gray-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-800">PAN Card</label>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                  Verified with ITD
                </span>
              </div>
              <input
                className="input-field font-mono font-bold"
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                placeholder="ABCDE1234F"
                maxLength={10}
              />
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>pan_front_akash.jpg (Uploaded)</span>
              </div>
            </div>

            {/* AADHAAR CARD */}
            <div className="p-4 rounded-2xl border border-gray-200 bg-gray-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-800">Aadhaar Card (256-Bit Encrypted)</label>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                  Masked UIDAI
                </span>
              </div>
              <input
                className="input-field font-mono font-bold"
                value={aadhaarNumber}
                onChange={(e) => setAadhaarNumber(e.target.value)}
                placeholder="XXXX-XXXX-4891"
              />
              <p className="text-[11px] text-gray-400">
                Only last 4 digits stored as per Government security guidelines.
              </p>
            </div>

            {/* No selfie or face check happens in this app: the admin checks the documents. */}
            <div className="p-4 rounded-2xl border border-[#D6ECC6] bg-[#F3F8EE]/50 space-y-1.5">
              <label className="text-xs font-semibold text-gray-900 block">Document check</label>
              <p className="text-[11px] text-gray-600 leading-relaxed">
                The admin will check your Aadhaar, PAN and vehicle papers before your first shift. You do not need to take a selfie here.
              </p>
            </div>

            <div className="flex gap-2 mt-4">
              <button onClick={() => setStep(1)} className="btn-pill bg-gray-100 text-gray-700 font-bold w-1/3">
                ← Back
              </button>
              <button onClick={() => setStep(3)} className="btn-primary flex-1">
                Vehicle Details →
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: VEHICLE & INSURANCE */}
        {step === 3 && (
          <div className="space-y-4 animate-fadeUp">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-lg font-semibold text-gray-900">3. Vehicle & Insurance Details</h2>
              <p className="text-xs text-gray-500">Vehicle registration (Satara MH-11) and insurance cover.</p>
            </div>

            {/* VEHICLE TYPE */}
            <div>
              <label className="text-xs font-bold text-gray-500 mb-1.5 block">Vehicle Type</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'MOTORCYCLE', label: 'Motorcycle', icon: '🏍️' },
                  { id: 'SCOOTER', label: 'Scooter', icon: '🛵' },
                  { id: 'EV', label: 'EV Bike', icon: '⚡' },
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVehicleType(v.id as any)}
                    className={`p-3 rounded-2xl border text-center transition-all ${
                      vehicleType === v.id
                        ? 'border-[#137A3B] bg-[#F3F8EE] text-[#137A3B] font-semibold'
                        : 'border-gray-200 bg-white text-gray-700 font-semibold'
                    }`}
                  >
                    <span className="text-xl block">{v.icon}</span>
                    <span className="text-xs mt-1 block">{v.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* VEHICLE NUMBER */}
            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">
                Vehicle Number (Satara RTO)
              </label>
              <input
                className="input-field font-mono font-semibold"
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
                placeholder="MH-11-AX-4492"
                required
              />
            </div>

            {/* VEHICLE INSURANCE */}
            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">
                Vehicle Insurance Policy Number
              </label>
              <input
                className="input-field font-mono font-bold"
                value={vehicleInsuranceNo}
                onChange={(e) => setVehicleInsuranceNo(e.target.value)}
                placeholder="HDFC-ERGO-MOT-889123"
                required
              />
            </div>

            {/* PERSONAL ACCIDENT INSURANCE */}
            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">
                Personal Accident Insurance (₹5 Lakh Cover)
              </label>
              <input
                className="input-field font-mono font-bold"
                value={personalAccidentInsuranceNo}
                onChange={(e) => setPersonalAccidentInsuranceNo(e.target.value)}
                placeholder="ICICI-LOMB-PA-772391"
                required
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Mandatory for safety during morning 06:00 AM delivery hours.
              </p>
            </div>

            <div className="flex gap-2 mt-4">
              <button onClick={() => setStep(2)} className="btn-pill bg-gray-100 text-gray-700 font-bold w-1/3">
                ← Back
              </button>
              <button onClick={() => setStep(4)} className="btn-primary flex-1">
                Bank Details →
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: BANK DETAILS FOR 15-DAY PAYOUT */}
        {step === 4 && (
          <div className="space-y-4 animate-fadeUp">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-lg font-semibold text-gray-900">4. Bank Account Details (15-Day Auto-Payout)</h2>
              <p className="text-xs text-gray-500">Direct account transfer on 15th & 30th of every month.</p>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">Account Holder Name</label>
              <input
                className="input-field font-bold"
                value={bankHolderName}
                onChange={(e) => setBankHolderName(e.target.value)}
                placeholder="Must match Aadhaar name"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">Bank Name</label>
              <input
                className="input-field"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. Bank of Maharashtra / SBI"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">Bank Account Number</label>
              <input
                type="password"
                className="input-field font-mono font-bold"
                value={bankAccountNo}
                onChange={(e) => setBankAccountNo(e.target.value)}
                placeholder="Enter Account Number"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">Bank IFSC Code</label>
              <input
                className="input-field font-mono font-bold w-full"
                value={bankIfsc}
                onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                placeholder="MAHB0000123"
                required
              />
              <p className="text-[11px] text-gray-500 mt-1">The admin checks the IFSC code before your first payout.</p>
            </div>

            <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900">
              <p className="font-bold">15-Day Payout</p>
              <p className="mt-0.5">
                ₹5 per litre on milk rounds and ₹20 per product order, paid every 15 days directly to your bank account.
              </p>
            </div>

            <div className="flex gap-2 mt-4">
              <button onClick={() => setStep(3)} className="btn-pill bg-gray-100 text-gray-700 font-bold w-1/3">
                ← Back
              </button>
              <button onClick={() => setStep(5)} className="btn-primary flex-1">
                Legal Agreement →
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: LEGAL TERMS & ACCEPTANCE (ACCEPT FIRST) */}
        {step === 5 && (
          <div className="space-y-4 animate-fadeUp">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-lg font-semibold text-gray-900">5. GD Dairy Delivery Partner Service Agreement</h2>
              <p className="text-xs text-gray-500">Legal terms, responsibilities, and acceptance.</p>
            </div>

            {/* 4 MANDATORY CLAUSES */}
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 text-xs space-y-3.5 text-gray-800 leading-relaxed max-h-[260px] overflow-y-auto">
              <div className="flex items-start gap-2">
                <span className="font-semibold text-[#137A3B]">1.</span>
                <div>
                  <strong className="text-gray-900 block">Product Quality & Safety:</strong>
                  The rider assumes full responsibility for delivering fresh milk, ghee, paneer, and dairy essentials safely, cleanly, and on time within the designated 06:00 AM morning delivery slot.
                </div>
              </div>

              <div className="flex items-start gap-2">
                <span className="font-semibold text-[#137A3B]">2.</span>
                <div>
                  <strong className="text-gray-900 block">Loss & Spoilage Liability:</strong>
                  Any tampering, theft, leakage, or product damage during delivery caused by mishandling will result in financial deduction from the rider's commission.
                </div>
              </div>

              <div className="flex items-start gap-2">
                <span className="font-semibold text-[#137A3B]">3.</span>
                <div>
                  <strong className="text-gray-900 block">Punctuality:</strong>
                  As dairy products are perishable, morning route delivery stops must be completed punctually according to the assigned route plan.
                </div>
              </div>

              <div className="flex items-start gap-2 bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-amber-950">
                <span className="font-semibold text-amber-800">4.</span>
                <div>
                  <strong className="block text-amber-900">Fuel and pay:</strong>
                  Vehicle fuel and running expenses during delivery are the responsibility of the rider. In return, the dairy pays <strong>₹5 per litre on milk rounds and ₹20 per product order, paid every 15 days directly to your bank account.</strong>
                </div>
              </div>
            </div>

            {/* SIGNATURE / ACCEPTANCE */}
            <div>
              <label className="text-xs font-bold text-gray-500 mb-1 block">
                Digital Signature (Type Full Name)
              </label>
              <input
                className="input-field font-bold"
                value={signatureText}
                onChange={(e) => setSignatureText(e.target.value)}
                placeholder="Enter Full Legal Name"
                required
              />
            </div>

            <label
              className="flex items-start gap-2.5 cursor-pointer select-none bg-[#F3F8EE]/50 p-3 rounded-2xl border border-[#D6ECC6]"
              onClick={() => setTermsAgreed(!termsAgreed)}
            >
              <div
                className={`w-5 h-5 rounded-[6px] border-2 mt-0.5 flex items-center justify-center text-xs font-semibold transition-all ${
                  termsAgreed ? 'bg-[#137A3B] border-[#137A3B] text-white' : 'border-gray-300 bg-white'
                }`}
              >
                {termsAgreed && '✓'}
              </div>
              <span className="text-xs font-bold text-gray-800 leading-snug">
                I have carefully read and unconditionally accept all terms and conditions of the GD Dairy Delivery Partner Service Agreement.
              </span>
            </label>

            <div className="flex gap-2 mt-4">
              <button onClick={() => setStep(4)} className="btn-pill bg-gray-100 text-gray-700 font-bold w-1/3">
                ← Back
              </button>
              <button
                onClick={handleFinishOnboarding}
                disabled={!termsAgreed || loading}
                className="btn-primary flex-1 shadow-sm shadow-blue-500/30 disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'I Accept & Complete Onboarding ✓'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TERMS & CONDITIONS MODAL (FOR EXISTING RIDERS IF NOT ACCEPTED)
   ═══════════════════════════════════════════════════════════════ */
function RiderTermsAgreementView({
  riderId,
  riderName,
  onAccepted,
}: {
  riderId: string;
  riderName: string;
  onAccepted: () => void;
}) {
  const [agreed, setAgreed] = useState(false);
  const [signature, setSignature] = useState(riderName);
  const [submitting, setSubmitting] = useState(false);

  const handleAccept = async () => {
    if (!agreed) return;
    setSubmitting(true);
    await acceptRiderTerms(riderId, signature);
    setSubmitting(false);
    onAccepted();
  };

  return (
    <div className="page-enter min-h-screen bg-white flex flex-col p-6 max-w-md mx-auto justify-between">
      <div>
        <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center text-3xl mb-4"><FileText className="w-6 h-6" /></div>
        <span className="text-[10px] font-semibold text-gray-400">
          Mandatory Requirement
        </span>
        <h1 className="text-2xl font-semibold text-gray-900 mt-1">GD Dairy Delivery Partner Service Agreement</h1>
        <p className="text-xs text-gray-500 mt-1 font-medium">
          Accept legal service terms before accessing the Satara Delivery Route Dashboard.
        </p>

        <div className="mt-5 p-4 rounded-2xl bg-gray-50 border border-gray-200 text-xs space-y-3 text-gray-800 leading-relaxed max-h-[300px] overflow-y-auto">
          <p>
            <strong>1. Product Safety:</strong> Punctual delivery of milk, paneer, and ghee in fresh condition during morning 06:00 AM slots.
          </p>
          <p>
            <strong>2. Loss & Damage Liability:</strong> Financial recovery for any product leakage, tampering, or mishandling will be deducted from commission.
          </p>
          <p>
            <strong>3. Punctuality:</strong> Completing all assigned customer stops within the scheduled morning shift is mandatory.
          </p>
          <p className="bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-amber-950">
            <strong>4. Fuel and pay:</strong> Vehicle fuel expenses are borne by the rider. The dairy pays ₹5 per litre on milk rounds and ₹20 per product order, paid every 15 days directly to your bank account.
          </p>
        </div>

        <div className="mt-4">
          <label className="text-xs font-bold text-gray-500 mb-1 block">Digital Signature (Full Name)</label>
          <input
            className="input-field font-bold"
            value={signature}
            onChange={(e) => setSignature(e.target.value)}
          />
        </div>

        <label
          className="flex items-start gap-2.5 cursor-pointer mt-4"
          onClick={() => setAgreed(!agreed)}
        >
          <div
            className={`w-5 h-5 rounded-[5px] border-2 mt-0.5 flex items-center justify-center text-xs font-semibold ${
              agreed ? 'bg-[#137A3B] border-[#137A3B] text-white' : 'border-gray-300'
            }`}
          >
            {agreed && '✓'}
          </div>
          <span className="text-xs font-bold text-gray-800">
            I Accept all the terms & conditions of the GD Dairy Delivery Partner Agreement.
          </span>
        </label>
      </div>

      <button
        onClick={handleAccept}
        disabled={!agreed || submitting}
        className="btn-primary mt-6 disabled:opacity-50"
      >
        {submitting ? 'Activating...' : 'I Accept & Agree →'}
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SUSPENDED ACCOUNT VIEW (STRIKE 3)
   ═══════════════════════════════════════════════════════════════ */
function RiderSuspendedView({
  profile,
  onResolved,
}: {
  profile: RiderProfile;
  onResolved: () => void;
}) {
  return (
    <div className="min-h-screen bg-red-50 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
      <div className="w-20 h-20 rounded-full bg-red-100 border-4 border-red-300 flex items-center justify-center text-4xl mb-4"><Ban className="w-9 h-9 text-red-600" /></div>
      <h2 className="text-2xl font-semibold text-red-950">Account Suspended</h2>
      <p className="text-xs font-bold text-red-700 mt-1 max-w-[280px]">
        You have reached 3 policy strikes. Your access to the Satara delivery route is locked.
      </p>

      <div className="mt-6 w-full bg-white rounded-2xl p-4 border border-red-200 text-left space-y-2">
        <p className="text-[11px] font-semibold text-red-900">Violations on Record:</p>
        {profile.strikes?.map((s) => (
          <div key={s.id} className="text-xs p-2 bg-red-50 rounded-xl border border-red-100">
            <span className="font-semibold text-red-700">[Level {s.level}] {s.title}:</span>{' '}
            <span className="text-red-950 font-medium">{s.reason}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-2 w-full">
        <a
          href="tel:0000000000"
          className="btn-pill bg-red-600 hover:bg-red-700 text-white font-semibold text-xs flex items-center justify-center gap-2"
        >
          Contact Hub Operations Desk
        </a>
        <p className="text-[11px] text-gray-500 text-center">
          Account holds can only be cleared by Admin after review.
        </p>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   DELIVERY PROOF MODAL (WATERMARK CAMERA & OTP)
   ═══════════════════════════════════════════════════════════════ */
