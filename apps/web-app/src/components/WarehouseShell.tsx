'use client';

import WarehouseMilkToday from './WarehouseMilkToday';
import WarehouseOrders, { itemLine, orderItems, type OrderView } from './WarehouseOrders';
import RiderCashPanel from './RiderCashPanel';
import { Banknote, Boxes, CircleCheck, LogOut, Package, Thermometer, TriangleAlert, User, Volume2, VolumeX, Wallet, Warehouse, X } from 'lucide-react';
import ChangePasswordButton from '@/components/auth/ChangePassword';
import React, { useState, useEffect, useRef } from 'react';
import { db } from '../lib/firebase';
import { callOps } from '../lib/ops';
import { doc, onSnapshot, collection, updateDoc, setDoc, query, limit, orderBy, runTransaction } from 'firebase/firestore';
import { playOrderSiren, stopOrderSiren, subscribeToSirenState } from '../lib/sound';
import {
  COL_WAREHOUSE_MANAGERS,
  COL_WAREHOUSE_BATCHES,
  COL_WAREHOUSE_WASTAGE,
  COL_ORDERS,
  WarehouseManagerProfile,
  WarehouseBatch,
  WarehouseWastageEntry,
  AppUser,
} from '../lib/models';
import { allocateDeliveryPartnerBlinkit } from '../lib/dispatch';
import { orderRoundText, roundSortKey } from '../lib/rounds';
import {
  getWarehouseProfile,
  acceptWarehouseTerms,
  updateColdRoomTemp,
  toggleProtocolTask,
  issueWarehouseReminder,
  resolveWarehouseReminders,
  redeemDiwaliReward,
  createWarehouseBatch,
  dispatchWarehouseBatch,
  recordWarehouseWastage,
  DEFAULT_WH_MANAGER,
} from '../lib/warehouse';

interface WarehouseShellProps {
  user?: AppUser;
  onSwitchToCustomer?: () => void;
  onSwitchRole?: (role: string) => void;
  onLogout?: () => void;
}

const waitingToPack = (o: any) =>
  (o.orderStatus === 'PREPARING' || o.orderStatus === 'PLACED' || Boolean(o.status?.toLowerCase().includes('preparing'))) && !o.packed;

export default function WarehouseShell({
  user,
  onLogout,
}: WarehouseShellProps) {
  const [profile, setProfile] = useState<WarehouseManagerProfile>({
    ...DEFAULT_WH_MANAGER,
    id: user?.id || 'u_wh',
    name: user?.name || 'Warehouse Manager',
    phone: user?.phone || '',
    email: user?.email || '',
  });
  const [batches, setBatches] = useState<WarehouseBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState(false);
  const [activeTab, setActiveTab] = useState<'STORAGE' | 'PACKING' | 'CASH' | 'BATCHES' | 'BILLING' | 'PROFILE'>('STORAGE');
  // Riders holding cash on delivery money: the number shows on the Cash tab until each has handed it over.
  const [ridersWithCash, setRidersWithCash] = useState(0);
  useEffect(
    () =>
      onSnapshot(
        collection(db, 'rider_cash_balance'),
        (snap) => setRidersWithCash(snap.docs.filter((d) => Number(d.data().owed) > 0).length),
        (err) => console.warn('Rider cash sync notice:', err)
      ),
    []
  );
  const [lang, setLang] = useState<'EN' | 'MR'>('EN');
  const [orderView, setOrderView] = useState<OrderView>('PACK');
  // The order whose alert was opened or closed: it does not ring again.
  const seenAlert = useRef('');

  // Modals & Action States
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showAddBatchModal, setShowAddBatchModal] = useState(false);
  const [showWastageModal, setShowWastageModal] = useState(false);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [showPayslipModal, setShowPayslipModal] = useState(false);
  const [tempDraft, setTempDraft] = useState('');
  const [tempSaving, setTempSaving] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<WarehouseBatch | null>(null);
  const [actionToast, setActionToast] = useState('');

  // Live Retail Order Packing Queue, Siren Alert & Real-time Popups
  const [liveOrders, setLiveOrders] = useState<any[]>([]);
  const [newOrderPopup, setNewOrderPopup] = useState<any | null>(null);
  const [isSirenActive, setIsSirenActive] = useState(false);

  useEffect(() => {
    return subscribeToSirenState(setIsSirenActive);
  }, []);

  // 1. Sync Warehouse Manager Profile in real-time
  useEffect(() => {
    const managerId = user?.id || 'u_wh';
    const unsub = onSnapshot(doc(db, COL_WAREHOUSE_MANAGERS, managerId), (snap) => {
      if (snap.exists()) {
        const p = snap.data() as WarehouseManagerProfile;
        setProfile((prev) => ({ ...prev, ...p }));
        setShowTermsModal(!p.termsAccepted);
      } else {
        getWarehouseProfile(managerId).then((p) => {
          setProfile((prev) => ({ ...prev, ...p }));
          setShowTermsModal(!p.termsAccepted);
        });
      }
      setLoading(false);
    }, (err) => {
      console.warn('Warehouse profile access refused:', err);
      setAccessError(true);
      setLoading(false);
    });

    return () => unsub();
  }, [user?.id]);

  // 2. Sync Warehouse Batches from Firestore
  useEffect(() => {
    const unsub = onSnapshot(collection(db, COL_WAREHOUSE_BATCHES), (snap) => {
      setBatches(snap.docs.map((d) => d.data() as WarehouseBatch));
    });
    return () => unsub();
  }, []);

  // 3. Real-time Retail Orders listener for instant packing queue & siren alert
  useEffect(() => {
    const q = query(collection(db, COL_ORDERS), orderBy('createdAt', 'desc'), limit(100));
    const unsub = onSnapshot(q, (snap) => {
      const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      orders.sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      setLiveOrders(orders);

      const freshPreparing = orders.find(waitingToPack);
      if (freshPreparing && freshPreparing.id !== seenAlert.current) {
        setNewOrderPopup((current: any) => {
          if (!current || current.id !== freshPreparing.id) {
            playOrderSiren(15);
            return freshPreparing;
          }
          return current;
        });
      } else {
        // Nothing new to pack (packed, cancelled or already seen): take the alert away.
        setNewOrderPopup((current: any) => {
          if (current) stopOrderSiren();
          return null;
        });
      }
    });
    return () => unsub();
  }, []);

  const handlePackOrder = async (order: any) => {
    try {
      stopOrderSiren();
      const area = order.deliveryAddress?.area || order.address || 'Satara';
      const allocation = allocateDeliveryPartnerBlinkit(area);
      const assignedRider = allocation?.rider;

      const ref = doc(db, COL_ORDERS, order.id);
      await runTransaction(db, async (t) => {
        const current = (await t.get(ref)).data();
        if (!current || !['PLACED', 'PREPARING'].includes(current.orderStatus)) {
          throw new Error(current?.orderStatus === 'CANCELLED' ? 'The customer cancelled this order.' : 'This order is already packed.');
        }
        t.update(ref, {
        orderStatus: 'PACKED',
        status: 'Order packed · awaiting rider pickup',
        packed: true,
        packedAt: new Date().toISOString(),
        assignedRiderId: assignedRider?.id || null,
        assignedRiderName: assignedRider?.name || 'Pending Rider Dispatch',
        assignedRiderPhone: assignedRider?.phone || '',
        assignedRiderVehicle: assignedRider?.vehicleNo || '',
        assignedRiderRating: assignedRider?.rating || null,
        // 15 minutes is promised only to an instant order; a round order has its round on it already
        ...(order.deliveryType === 'SCHEDULED_ROUND' ? {} : { etaMinutes: 15 }),
        riderLocation: allocation && assignedRider?.currentLocation
          ? {
              lat: assignedRider.currentLocation.lat,
              lng: assignedRider.currentLocation.lng,
              area: assignedRider.currentLocation.area,
              updatedAt: new Date().toISOString(),
            }
          : null,
        });
      });

      setNewOrderPopup(null);
      triggerToast(`Order #${order.orderNumber || String(order.id).slice(-4)} packed! Dispatched to rider.`);
      // The customer's WhatsApp messages (packed, and the doorstep code). Never waited for and never an error here:
      // the server checks the order really is packed and sends each message once (ops.js, NOTIFY_PACKED).
      void callOps('NOTIFY_PACKED', { orderId: order.id });
    } catch (err: any) {
      console.error('Failed to pack order:', err);
      triggerToast('Error packing order: ' + err.message);
    }
  };

  const triggerToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(''), 3500);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[460px] text-slate-500 gap-3">
        <div className="w-8 h-8 border-3 border-[#137A3B] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-700">
          Loading warehouse…
        </p>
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

  // Checkpoint 1: Mandatory Legal Agreement Acceptance
  if (showTermsModal || !profile.termsAccepted) {
    return (
      <WarehouseTermsModal
        managerId={profile.id}
        managerName={profile.name}
        lang={lang}
        onAccepted={() => {
          setShowTermsModal(false);
          triggerToast('Terms accepted. Warehouse console unlocked.');
        }}
      />
    );
  }

  // Checkpoint 2: Suspended Account
  if (profile.status === 'SUSPENDED' || profile.remindersCount >= 3) {
    return (
      <WarehouseSuspendedView
        profile={profile}
        lang={lang}
        onResolve={async () => {
          const ok = await resolveWarehouseReminders(profile.id);
          triggerToast(ok ? 'Reminders resolved by management.' : 'Only admin can lift this hold. Please call admin.');
          if (!ok) alert('Only admin can lift this hold. Please call admin.');
        }}
      />
    );
  }

  // No sensor is connected to this app. A temperature counts only once the manager has typed a reading in.
  const tempLoggedAt = profile.protocol?.coldRoomTempAt;
  const hasTemp = !!tempLoggedAt && typeof profile.protocol?.coldRoomTempCelsius === 'number';
  const currentTemp: number = hasTemp ? profile.protocol.coldRoomTempCelsius : 0;
  const isTempAlarm = hasTemp && (currentTemp > 4.5 || currentTemp < 1.0);
  const isTempWarning = hasTemp && currentTemp > 4.0 && currentTemp <= 4.5;

  const saveTemp = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(tempDraft);
    if (!tempDraft.trim() || !Number.isFinite(value) || value < -10 || value > 25) {
      triggerToast(lang === 'MR' ? 'योग्य तापमान टाका (−10 ते 25 °C).' : 'Enter a temperature between −10 and 25 °C.');
      return;
    }
    setTempSaving(true);
    try {
      await updateColdRoomTemp(profile.id, Math.round(value * 10) / 10);
      setTempDraft('');
      triggerToast(lang === 'MR' ? 'तापमान नोंदवले.' : 'Reading saved.');
    } catch {
      triggerToast(lang === 'MR' ? 'नोंद करता आली नाही. पुन्हा प्रयत्न करा.' : 'Could not save the reading. Try again.');
    }
    setTempSaving(false);
  };

  // Salary details come from the admin; nothing is shown that was not entered.
  const bill = profile.monthlyBilling;
  const hasBill = Number(bill?.netPayable) > 0;
  const inr = (n: number) => '₹' + Number(n || 0).toLocaleString('en-IN');
  const bankLast4 = (profile.kyc?.bankAccountNo || '').replace(/\D/g, '').slice(-4);

  // Capacity Stats (5,000 LPD Plant Size)
  const totalChilledLiters = batches.reduce((sum, b) => sum + (b.quantityLiters || 0), 0);
  const totalAllocatedLiters = batches.reduce((sum, b) => sum + (b.allocatedLiters || 0), 0);
  const availableLiters = Math.max(0, totalChilledLiters - totalAllocatedLiters);

  // Earliest delivery round first (the sort keeps the existing order inside a round).
  const pendingPackingOrders = liveOrders
    .filter(waitingToPack)
    .sort((a, b) => roundSortKey(a).localeCompare(roundSortKey(b)));
  const inTransitOrders = liveOrders.filter(
    (o) => o.orderStatus === 'PACKED' || o.orderStatus === 'OUT_FOR_DELIVERY'
  );

  return (
    <div className="flex flex-col h-[100dvh] bg-[#F6F7F3] text-[#0C2B1C]">
      {/* ─── HEADER ─── */}
      <header className="shrink-0 bg-white border-b border-slate-200 z-30">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#EAF5E1] text-[#137A3B] flex items-center justify-center shrink-0">
            <Warehouse className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold truncate">{lang === 'MR' ? 'गोदाम' : 'Warehouse'} · {profile.name}</p>
            <p className="text-[11px] text-slate-500 truncate">17, Hub Building, Market Road, Khed, Satara</p>
          </div>
          <button
            type="button"
            onClick={() => setLang(lang === 'EN' ? 'MR' : 'EN')}
            className="h-9 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
          >
            {lang === 'EN' ? 'मराठी' : 'EN'}
          </button>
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
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Cold room status */}
        <div className="max-w-3xl mx-auto px-4 pb-3">
          <div
            className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
              !hasTemp ? 'bg-slate-100 text-slate-700' : isTempAlarm ? 'bg-red-50 text-red-800' : isTempWarning ? 'bg-amber-50 text-amber-900' : 'bg-emerald-50 text-emerald-900'
            }`}
          >
            <span className="flex items-center gap-2 font-medium">
              <Thermometer className="w-4 h-4" aria-hidden="true" />
              {lang === 'MR' ? 'शीतगृह तापमान' : 'Cold room'}{' '}
              {hasTemp ? `+${currentTemp.toFixed(1)}°C` : lang === 'MR' ? 'नोंद नाही' : 'not logged yet'}
            </span>
            <span className="font-semibold">
              {!hasTemp ? (lang === 'MR' ? 'स्टोरेजमध्ये नोंद करा' : 'Log it in Storage') : isTempAlarm ? 'Alarm' : isTempWarning ? 'Warning' : 'Optimal'}
            </span>
          </div>
        </div>
      </header>

      {/* ─── ACTION TOAST ─── */}
      {actionToast && (
        <div role="status" className="max-w-3xl w-[calc(100%-2rem)] mx-auto mt-3 px-3.5 py-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CircleCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            {actionToast}
          </span>
          <button type="button" onClick={() => setActionToast('')} aria-label="Dismiss" className="text-emerald-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ─── NEW ORDER ALERT ─── */}
      {newOrderPopup && (
        <div role="alert" className="max-w-3xl w-[calc(100%-2rem)] mx-auto mt-3 p-3.5 bg-white border border-red-200 border-l-4 border-l-red-600 rounded-xl flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
              {lang === 'MR' ? 'पॅक करायची नवीन ऑर्डर' : 'New order to pack'}
            </p>
            <p className="text-sm font-medium truncate mt-0.5">
              #{newOrderPopup.orderNumber || String(newOrderPopup.id).slice(-4)} · {newOrderPopup.customerName || 'Customer'}
            </p>
            <p className="text-sm font-bold text-slate-900">{orderItems(newOrderPopup).map(itemLine).join(', ')}</p>
            {orderRoundText(newOrderPopup) && <p className="text-xs text-slate-600">🚚 {orderRoundText(newOrderPopup)}</p>}
            {pendingPackingOrders.length > 1 && (
              <p className="text-xs text-slate-500">
                {lang === 'MR' ? `अजून ${pendingPackingOrders.length - 1} ऑर्डर वाट पाहत आहेत` : `${pendingPackingOrders.length - 1} more waiting`}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                stopOrderSiren();
                seenAlert.current = newOrderPopup.id;
                setNewOrderPopup(null);
                setOrderView('PACK');
                setActiveTab('PACKING');
              }}
              className="h-9 px-3.5 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white text-xs font-semibold"
            >
              {lang === 'MR' ? 'ऑर्डर पहा' : 'See order'}
            </button>
            <button
              type="button"
              onClick={() => {
                stopOrderSiren();
                seenAlert.current = newOrderPopup.id;
                setNewOrderPopup(null);
              }}
              className="w-9 h-9 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center"
              aria-label="Mute alert and dismiss"
              title="Mute alert and dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ─── SCROLLABLE MAIN CONTENT CANVAS (MINIMAL & CLEAN) ─── */}
      <main className="flex-1 overflow-y-auto"><div className="max-w-3xl mx-auto px-4 py-4 space-y-4">
        {/* ══════════════════════════════════════════════════════════
            TAB 1: COLD STORAGE & PROTOCOL
            ══════════════════════════════════════════════════════════ */}
        {activeTab === 'STORAGE' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Minimal Cold Room Temperature Cockpit */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block">
                    {lang === 'MR' ? 'शीतगृह तापमान (तुम्ही नोंदवलेले)' : 'Cold room temperature (logged by you)'}
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span
                      className={`text-3xl font-semibold tabular-nums tracking-tight ${
                        !hasTemp ? 'text-slate-400' : isTempAlarm ? 'text-rose-600' : isTempWarning ? 'text-amber-500' : 'text-[#137A3B]'
                      }`}
                    >
                      {hasTemp ? `+${currentTemp.toFixed(1)}°C` : '—'}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">Target: 2.0°C – 4.0°C</span>
                  </div>
                  {hasTemp && (
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      Logged {new Date(tempLoggedAt as string).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                <div
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    !hasTemp
                      ? 'bg-slate-50 text-slate-500 border border-slate-200'
                      : isTempAlarm
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : isTempWarning
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {!hasTemp ? (lang === 'MR' ? 'नोंद नाही' : 'No reading yet') : isTempAlarm ? '⚠️ Breach Alarm' : isTempWarning ? '🌡️ Warning' : '✓ Optimal'}
                </div>
              </div>

              <form onSubmit={saveTemp} className="mt-3 flex items-end gap-2">
                <div className="flex-1">
                  <label htmlFor="cold-room-temp" className="text-[11px] font-bold text-slate-500 block mb-1">
                    {lang === 'MR' ? 'थर्मामीटरची आजची नोंद (°C)' : "Today's thermometer reading (°C)"}
                  </label>
                  <input
                    id="cold-room-temp"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="-10"
                    max="25"
                    value={tempDraft}
                    onChange={(e) => setTempDraft(e.target.value)}
                    placeholder="3.2"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#137A3B]/30"
                  />
                </div>
                <button
                  type="submit"
                  disabled={tempSaving || !tempDraft.trim()}
                  className="h-11 px-4 rounded-xl bg-[#137A3B] text-white text-xs font-bold border-none cursor-pointer disabled:opacity-50"
                >
                  {tempSaving ? '…' : lang === 'MR' ? 'नोंद करा' : 'Log reading'}
                </button>
              </form>

              {/* Minimal Capacity Progress Bar */}
              <div className="mt-3.5">
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-700">
                    {lang === 'MR' ? 'साठा प्रमाण' : 'Plant Stock Level'}
                  </span>
                  <span className="text-[#137A3B] tabular-nums">
                    {totalChilledLiters} L / 5,000 LPD
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                  <div
                    className="bg-emerald-500 h-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (totalAllocatedLiters / 5000) * 100)}%` }}
                  />
                  <div
                    className="bg-[#137A3B] h-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (availableLiters / 5000) * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between mt-2 text-[11px] text-slate-500 font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Allocated: <strong className="text-slate-800">{totalAllocatedLiters} L</strong>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#137A3B]" />
                    Buffer Available: <strong className="text-slate-800">{availableLiters} L</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Daily Protocol Checklist */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-900">
                  {lang === 'MR' ? 'दैनिक अन्न सुरक्षा प्रोटोकॉल' : 'Daily Food Safety Protocol'}
                </h3>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  {lang === 'MR' ? 'दैनिक चेकलिस्ट' : 'Daily checklist'}
                </span>
              </div>

              <div className="space-y-2">
                {[
                  {
                    key: 'morningColdRoomCheck',
                    title: lang === 'MR' ? 'सकाळचे शीतगृह तापमान नोंदणी (२-४°C)' : 'Morning Cold Room Temp Log (2–4°C)',
                    checked: profile.protocol?.morningColdRoomCheck,
                  },
                  {
                    key: 'packingTargetDone',
                    title: lang === 'MR' ? 'दैनंदिन पिशवी पॅकिंग टार्गेट पूर्ण' : 'Daily Pouch Packaging Sealed & Crated',
                    checked: profile.protocol?.packingTargetDone,
                  },
                  {
                    key: 'fefoScanCompleted',
                    title: lang === 'MR' ? 'एफईएफओ स्कॅनिंग व बॅच रोटेशन' : 'FEFO Scanning & Expiry Rotation Verified',
                    checked: profile.protocol?.fefoScanCompleted,
                  },
                  {
                    key: 'closingAuditCompleted',
                    title: lang === 'MR' ? 'रात्रीचा अंतिम साठा ऑडिट' : 'Night Closing Physical Inventory Audit',
                    checked: profile.protocol?.closingAuditCompleted,
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    onClick={() => {
                      toggleProtocolTask(profile.id, item.key as any, !item.checked);
                      triggerToast(`${item.checked ? 'Reset' : 'Completed'}: ${item.title}`);
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between text-xs ${
                      item.checked
                        ? 'bg-emerald-50/60 border-emerald-200 text-slate-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 font-medium hover:border-[#137A3B]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-semibold transition-colors ${
                          item.checked
                            ? 'bg-emerald-600 text-white'
                            : 'border border-slate-300 bg-white'
                        }`}
                      >
                        {item.checked && '✓'}
                      </div>
                      <span>{item.title}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Minimal Chiller Cards */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-xs text-center">
                <span className="text-[10px] text-slate-400 font-bold block truncate">Chiller-A (Milk)</span>
                <span className="text-base font-semibold text-slate-900 tabular-nums mt-0.5 block">
                  +{currentTemp.toFixed(1)}°C
                </span>
                <span className="text-[9px] text-emerald-600 font-bold">Optimal</span>
              </div>

              <div className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-xs text-center">
                <span className="text-[10px] text-slate-400 font-bold block truncate">Chiller-B (Dahi)</span>
                <span className="text-base font-semibold text-slate-900 tabular-nums mt-0.5 block">+2.9°C</span>
                <span className="text-[9px] text-emerald-600 font-bold">Optimal</span>
              </div>

              <div className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-xs text-center">
                <span className="text-[10px] text-slate-400 font-bold block truncate">Deep (Sweets)</span>
                <span className="text-base font-semibold text-slate-900 tabular-nums mt-0.5 block">+2.2°C</span>
                <span className="text-[9px] text-emerald-600 font-bold">Optimal</span>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════
            TAB 2: PACKING QUEUE & REAL-TIME DISPATCH
            ══════════════════════════════════════════════════════════ */}
        {activeTab === 'PACKING' && (
          <div className="space-y-4 animate-fadeIn">
            <WarehouseMilkToday />
            <WarehouseOrders lang={lang} view={orderView} onView={setOrderView} toPack={pendingPackingOrders} onTheWay={inTransitOrders} onPack={handlePackOrder} />
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════
            TAB: RIDER CASH (cash on delivery money the riders hand over)
            ══════════════════════════════════════════════════════════ */}
        {activeTab === 'CASH' && (
          <div className="animate-fadeIn">
            <RiderCashPanel lang={lang} />
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════
            TAB 3: FEFO BATCHES
            ══════════════════════════════════════════════════════════ */}
        {activeTab === 'BATCHES' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Quick Actions Bar */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddBatchModal(true)}
                className="flex-1 py-2 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>+</span>
                <span>Add Batch</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDispatchModal(true)}
                className="flex-1 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Dispatch</span>
              </button>
              <button
                type="button"
                onClick={() => setShowWastageModal(true)}
                className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition-all cursor-pointer"
                title="Log Wastage"
              >
                Log
              </button>
            </div>

            {/* Batches List */}
            <div className="space-y-2.5">
              {batches.map((b) => (
                <div
                  key={b.id || b.batchCode}
                  className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums font-bold text-slate-900">{b.batchCode}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[#F3F8EE] text-[#137A3B]">
                        {b.milkType}
                      </span>
                      <span className="text-[10px] text-slate-400">{b.storageChiller?.split(' ')[0]}</span>
                    </div>
                    <span className="text-slate-500 text-[11px] block mt-0.5">
                      Expiry: <strong className="text-amber-700">{b.expiryDate}</strong>
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="tabular-nums font-semibold text-slate-900 text-sm block">
                      {b.quantityLiters} L
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Allocated: {b.allocatedLiters || 0} L
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════
            TAB 4: SALARY & BILLING
            ══════════════════════════════════════════════════════════ */}
        {activeTab === 'BILLING' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Earnings Card: shows what the admin entered, nothing else */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 block">
                {lang === 'MR' ? 'मासिक वेतन तपशील' : 'Monthly Salary'}
              </span>
              {hasBill ? (
                <>
                  <div className="text-2xl font-semibold text-[#137A3B] tabular-nums mt-0.5">{inr(bill.netPayable)}</div>
                  <span className="text-[11px] text-emerald-700 font-bold block mt-0.5">
                    {bill.payoutStatus === 'TRANSFERRED' ? 'Paid' : 'Payout scheduled'}
                    {bill.payoutDate ? ` · ${bill.payoutDate}` : ''}
                  </span>

                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Base Manager Salary:</span>
                      <span className="font-bold text-slate-800">{inr(bill.baseSalary)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Incentive:</span>
                      <span className="font-bold text-emerald-700">+{inr(bill.performanceIncentive)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Penalties / Deductions:</span>
                      <span className="font-bold text-slate-800">{inr(bill.penalties)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPayslipModal(true)}
                    className="mt-4 w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>View &amp; Print Payslip</span>
                  </button>
                </>
              ) : (
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {lang === 'MR'
                    ? 'तुमचे वेतन तपशील अजून जोडलेले नाहीत. पेस्लिप हवी असल्यास अॅडमिनला विचारा.'
                    : 'Your salary details have not been added yet. The admin adds them; ask the admin if you need a payslip.'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════
            TAB 5: MANAGER PROFILE & COMPLIANCE
            ══════════════════════════════════════════════════════════ */}
        {activeTab === 'PROFILE' && (
          <div className="space-y-4 animate-fadeIn">
            <ChangePasswordButton />
            {/* Identity Card */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{profile.name}</h3>
                  <span className="text-xs text-slate-500">{profile.phone}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#F3F8EE] text-[#137A3B] border border-[#D6ECC6] text-[10px] font-bold">
                  Manager
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                <div>
                  <span className="text-slate-400">Facility: </span>
                  <strong className="text-slate-800">17, Hub Building, Market Road, Khed, Satara</strong>
                </div>
                <div>
                  <span className="text-slate-400">FSSAI License: </span>
                  <strong className="tabular-nums text-slate-800">FSSAI-LICENCE-NUMBER</strong>
                </div>
                <div>
                  <span className="text-slate-400">Bank Salary A/C: </span>
                  <strong className="tabular-nums text-slate-800">
                    {bankLast4 ? `${profile.kyc?.bankBranch || 'Bank'} (••••${bankLast4})` : 'Not added'}
                  </strong>
                </div>
              </div>
            </div>

            {/* Documents on file: what was actually entered, and whether the admin has checked it */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2 text-xs">
              <span className="text-[10px] font-bold text-slate-400 block">
                Documents
              </span>
              <div className="grid grid-cols-2 gap-2 text-slate-700">
                {([
                  ['Aadhaar', profile.kyc?.aadhaarNumber],
                  ['PAN', profile.kyc?.panNumber],
                  ['Insurance', profile.kyc?.insurancePolicyNo],
                  ['Forklift licence', profile.kyc?.equipmentForkliftLicenseNo],
                ] as const).map(([label, value]) => {
                  const checked = profile.kyc?.verificationStatus === 'VERIFIED';
                  return (
                    <span
                      key={label}
                      className={`p-2 rounded-lg font-bold ${
                        !value ? 'bg-slate-100 text-slate-500' : checked ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {label}: {!value ? 'not added' : checked ? 'verified' : 'added, not yet checked'}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Role Switching Disabled in Production */}
          </div>
        )}
      </div></main>

      {/* ─── BOTTOM NAVIGATION ─── */}
      <nav aria-label="Warehouse" className="shrink-0 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)] z-40">
        <div className="max-w-3xl mx-auto grid grid-cols-6">
          {([
            { id: 'STORAGE', label: lang === 'MR' ? 'शीतगृह' : 'Storage', Icon: Thermometer },
            { id: 'PACKING', label: lang === 'MR' ? 'पॅकिंग' : 'Packing', Icon: Package, badge: pendingPackingOrders.length },
            { id: 'CASH', label: lang === 'MR' ? 'रोख' : 'Cash', Icon: Banknote, badge: ridersWithCash },
            { id: 'BATCHES', label: lang === 'MR' ? 'साठा' : 'Batches', Icon: Boxes },
            { id: 'BILLING', label: lang === 'MR' ? 'पगार' : 'Salary', Icon: Wallet },
            { id: 'PROFILE', label: lang === 'MR' ? 'प्रोफाइल' : 'Manager', Icon: User },
          ] as const).map((item) => {
            const active = activeTab === item.id;
            const badge = 'badge' in item ? item.badge : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`h-16 flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                  active ? 'text-[#137A3B] font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span className={`relative w-12 h-7 rounded-full flex items-center justify-center ${active ? 'bg-[#EAF5E1]' : ''}`}>
                  <item.Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                  {badge > 0 && (
                    <span className="absolute -top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-semibold flex items-center justify-center">
                      {badge}
                    </span>
                  )}
                </span>
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* ─── MODAL: SCAN / ADD NEW PRODUCTION BATCH ─── */}
      {showAddBatchModal && (
        <AddBatchModal
          onClose={() => setShowAddBatchModal(false)}
          onAdd={async (newBatch) => {
            await createWarehouseBatch(newBatch);
            setShowAddBatchModal(false);
            triggerToast(`New batch ${newBatch.batchCode} logged into ${newBatch.storageChiller}!`);
          }}
        />
      )}

      {/* ─── MODAL: DISPATCH BATCH ─── */}
      {showDispatchModal && (
        <DispatchBatchModal
          batches={batches}
          onClose={() => setShowDispatchModal(false)}
          onDispatch={async (batchId, litres) => {
            await dispatchWarehouseBatch(batchId, litres);
            setShowDispatchModal(false);
            triggerToast(`Dispatched ${litres} L from batch ${batchId}!`);
          }}
        />
      )}

      {/* ─── MODAL: RECORD SPOILAGE / WASTAGE ─── */}
      {showWastageModal && (
        <WastageModal
          batches={batches}
          onClose={() => setShowWastageModal(false)}
          onRecord={async (entry) => {
            await recordWarehouseWastage(entry as any);
            setShowWastageModal(false);
            triggerToast(`Recorded ${entry.quantityLost} L wastage: ${entry.notes || entry.reason}`);
          }}
        />
      )}

      {/* ─── MODAL: PAYSLIP ─── */}
      {showPayslipModal && (
        <SalarySlipModal
          profile={profile}
          onClose={() => setShowPayslipModal(false)}
        />
      )}
    </div>
  );
}

// ─── MODALS ───

function AddBatchModal({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (batch: WarehouseBatch) => void;
}) {
  const [milkType, setMilkType] = useState<'COW' | 'BUFFALO'>('COW');
  const [quantityLiters, setQuantityLiters] = useState(300);
  const [storageChiller, setStorageChiller] = useState('Chiller-A (Liquid Milk)');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-200">
        <h3 className="text-base font-bold text-slate-900">Scan / Add Production Batch</h3>
        <p className="text-xs text-slate-500 mt-0.5">Log fresh pasteurized milk batch into cold storage.</p>

        <div className="mt-4 space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Milk Type:</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMilkType('COW')}
                className={`py-2 rounded-xl font-bold cursor-pointer transition-colors ${
                  milkType === 'COW' ? 'bg-[#137A3B] text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                Cow Milk (गाय)
              </button>
              <button
                type="button"
                onClick={() => setMilkType('BUFFALO')}
                className={`py-2 rounded-xl font-bold cursor-pointer transition-colors ${
                  milkType === 'BUFFALO' ? 'bg-[#137A3B] text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                Buffalo Milk (म्हैस)
              </button>
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Quantity (Liters):</label>
            <input
              type="number"
              value={quantityLiters}
              onChange={(e) => setQuantityLiters(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#137A3B]"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Storage Unit:</label>
            <select
              value={storageChiller}
              onChange={(e) => setStorageChiller(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#137A3B]"
            >
              <option value="Chiller-A (Liquid Milk)">Chiller-A (Liquid Milk 2–4°C)</option>
              <option value="Chiller-B (Fermented & Dahi)">Chiller-B (Dahi & Paneer 2–4°C)</option>
              <option value="Deep Chiller (Sweets)">Deep Chiller (Sweets 2°C)</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const code = `BATCH-${milkType === 'COW' ? 'CM' : 'BM'}-${Math.floor(100 + Math.random() * 900)}`;
              onAdd({
                id: code.toLowerCase(),
                batchCode: code,
                milkType,
                quantityLiters,
                allocatedLiters: 0,
                packedDate: new Date().toLocaleString(),
                expiryDate: new Date(Date.now() + 36 * 3600 * 1000).toLocaleString(),
                storageChiller,
                tempCelsius: 2.8,
                status: 'CHILLED',
              });
            }}
            className="px-5 py-2 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white font-bold text-xs shadow-xs cursor-pointer"
          >
            Save Batch
          </button>
        </div>
      </div>
    </div>
  );
}

function DispatchBatchModal({
  batches,
  onClose,
  onDispatch,
}: {
  batches: WarehouseBatch[];
  onClose: () => void;
  onDispatch: (batchId: string, litres: number) => void;
}) {
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id || '');
  const [litres, setLitres] = useState(50);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-200">
        <h3 className="text-base font-bold text-slate-900">Dispatch Batch (FEFO)</h3>
        <p className="text-xs text-slate-500 mt-0.5">Allocate chilled liters for morning delivery partners.</p>

        <div className="mt-4 space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Select Batch:</label>
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#137A3B]"
            >
              {batches.map((b) => (
                <option key={b.id || b.batchCode} value={b.id || b.batchCode}>
                  {b.batchCode} ({b.milkType} - {b.quantityLiters}L, Exp: {b.expiryDate})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Litres to Dispatch:</label>
            <input
              type="number"
              value={litres}
              onChange={(e) => setLitres(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#137A3B]"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onDispatch(selectedBatchId, litres)}
            className="px-5 py-2 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white font-bold text-xs shadow-xs cursor-pointer"
          >
            Confirm Dispatch
          </button>
        </div>
      </div>
    </div>
  );
}

function WastageModal({
  batches,
  onClose,
  onRecord,
}: {
  batches: WarehouseBatch[];
  onClose: () => void;
  onRecord: (entry: WarehouseWastageEntry) => void;
}) {
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id || '');
  const [litres, setLitres] = useState(2);
  const [reason, setReason] = useState('Pouch Leakage during Crating');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-200">
        <h3 className="text-base font-bold text-slate-900">Record Spillage / Wastage</h3>
        <p className="text-xs text-slate-500 mt-0.5">Logs mandatory FSSAI waste compliance record.</p>

        <div className="mt-4 space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Batch:</label>
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#137A3B]"
            >
              {batches.map((b) => (
                <option key={b.id || b.batchCode} value={b.id || b.batchCode}>
                  {b.batchCode} ({b.milkType})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Quantity Lost (Liters):</label>
            <input
              type="number"
              value={litres}
              onChange={(e) => setLitres(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#137A3B]"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Reason:</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium outline-none focus:border-[#137A3B]"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const b = batches.find((x) => (x.id || x.batchCode) === selectedBatchId);
              onRecord({
                id: `waste_${Date.now()}`,
                batchId: selectedBatchId,
                batchCode: b?.batchCode || selectedBatchId,
                productName: `${b?.milkType || 'COW'} Milk`,
                quantityLost: litres,
                unit: 'Liters',
                estimatedCost: litres * 60,
                reason: 'POUCH_BURST',
                notes: reason,
                timestamp: new Date().toISOString(),
                status: 'PENDING_REVIEW',
                dueProcessWindowHours: 48,
              });
            }}
            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs cursor-pointer"
          >
            Log Wastage
          </button>
        </div>
      </div>
    </div>
  );
}

function SalarySlipModal({
  profile,
  onClose,
}: {
  profile: WarehouseManagerProfile;
  onClose: () => void;
}) {
  const inr = (n: number | undefined) => '₹' + Number(n || 0).toLocaleString('en-IN');
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-200">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-semibold text-[#137A3B] block">
              OFFICIAL PAYSLIP
            </span>
            <h3 className="text-base font-semibold text-slate-900">GD Dairy Satara</h3>
          </div>
          <span className="text-xs text-slate-500 font-bold">{profile.monthlyBilling?.month || ''}</span>
        </div>

        <div className="mt-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Employee Name:</span>
            <span className="font-bold text-slate-900">{profile.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Designation:</span>
            <span className="font-bold text-slate-900">Central Warehouse Manager</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Facility:</span>
            <span className="font-bold text-slate-900">Khed Satara Facility</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Bank Account:</span>
            <span className="tabular-nums text-slate-900">
              {(profile.kyc?.bankAccountNo || '').replace(/\D/g, '').slice(-4)
                ? `${profile.kyc?.bankBranch || 'Bank'} (••••${(profile.kyc?.bankAccountNo || '').replace(/\D/g, '').slice(-4)})`
                : 'Not added'}
            </span>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-1.5 tabular-nums">
            <div className="flex justify-between font-sans">
              <span>Base Pay:</span>
              <span className="font-bold">{inr(profile.monthlyBilling?.baseSalary)}</span>
            </div>
            <div className="flex justify-between font-sans">
              <span>Incentive:</span>
              <span className="font-bold text-emerald-700">+{inr(profile.monthlyBilling?.performanceIncentive)}</span>
            </div>
            <div className="flex justify-between font-sans">
              <span>Penalties / Deductions:</span>
              <span className="font-bold">{inr(profile.monthlyBilling?.penalties)}</span>
            </div>
            <div className="flex justify-between font-sans pt-2 border-t border-slate-100 text-sm font-bold text-[#137A3B]">
              <span>Net Payable:</span>
              <span>{inr(profile.monthlyBilling?.netPayable)}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
          >
            Print
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white font-bold text-xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function WarehouseTermsModal({
  managerId,
  managerName,
  lang,
  onAccepted,
}: {
  managerId: string;
  managerName: string;
  lang: 'EN' | 'MR';
  onAccepted: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [signature, setSignature] = useState(managerName);

  return (
    <div className="min-h-screen bg-[#F6F7F3] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">
          {lang === 'MR' ? 'गोदाम व्यवस्थापक नियम व अटी' : 'Warehouse Manager Safety Protocol'}
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Mandatory compliance acknowledgment for Cold Storage (2°C – 4°C) &amp; FEFO Dispatch.
        </p>

        <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
          <p>1. <strong>Temperature Standard:</strong> Cold room temperature must strictly remain between 2.0°C and 4.0°C.</p>
          <p>2. <strong>FEFO Protocol:</strong> Batches with earliest expiration must always be dispatched first.</p>
          <p>3. <strong>Sanitation:</strong> Daily hygiene protocols and audit reconciliation must be completed every shift.</p>
        </div>

        <div className="mt-4">
          <label className="text-xs font-bold text-slate-700 block mb-1">Type Legal Name to Accept:</label>
          <input
            type="text"
            value={signature}
            onChange={(e) => setSignature(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold outline-none focus:border-[#137A3B]"
          />
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            setSaveError('');
            setSaving(true);
            const ok = await acceptWarehouseTerms(managerId, signature);
            setSaving(false);
            if (ok) onAccepted();
            else setSaveError('Could not save. Check your internet and try again. If it still fails, ask admin to check this login in Staff & Access.');
          }}
          className="mt-6 w-full py-3 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white font-bold text-xs shadow-sm cursor-pointer transition-all"
        >
          {saving ? 'Saving…' : 'Accept Terms & Unlock Console ➔'}
        </button>
        {saveError && (
          <p role="alert" className="mt-3 text-xs text-red-700 bg-red-50 rounded-xl p-3">{saveError}</p>
        )}
      </div>
    </div>
  );
}

function WarehouseSuspendedView({
  profile,
  lang,
  onResolve,
}: {
  profile: WarehouseManagerProfile;
  lang: 'EN' | 'MR';
  onResolve: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#F6F7F3] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center shadow-xl border border-rose-300">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center text-2xl mx-auto mb-3"><TriangleAlert className="w-6 h-6" /></div>
        <h2 className="text-lg font-semibold text-slate-900">Account On Hold</h2>
        <p className="text-xs text-slate-600 mt-2">
          Multiple temperature or protocol breaches logged. Please contact management for clearance.
        </p>

        <button
          type="button"
          onClick={onResolve}
          className="mt-6 px-6 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer"
        >
          Resolve with Admin
        </button>
      </div>
    </div>
  );
}
