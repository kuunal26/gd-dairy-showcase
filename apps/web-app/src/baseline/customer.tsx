'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Field, Icon } from './ui';
import { categories, products, rupees, cartKey, cartLines } from './demo';
import { CustomerHome } from './home';
import {
  Btn,
  Chips,
  Empty,
  Photo,
  ProductCard,
  SectionHead,
  Stepper,
  sellableProducts,
} from './portal';
import { statusText, tr, walletText } from '@/lib/i18n';
import { MR } from '@/lib/i18n-mr';
import { AreaNotify } from './area';
import PinPicker from '@/components/maps/PinPicker';
import { InstallCard } from './install';
import {
  placeLiveOrder,
  rechargeLiveWallet,
  saveLiveName,
  updateLiveAddress,
} from './backend';
import { callOps } from '@/lib/ops';
import { refreshCatalog } from '@/lib/liveCatalog';
import { PHONE_BOX_MAX, tenDigits } from '@/lib/phone';
import { shrinkPhoto } from '@/lib/photo';
import { orderNo } from '@/lib/orderNumber';
import { PLAN_MILK, MIN_REDEEM_COINS, COD_MAX_ORDER } from '@/lib/rules';
import { clearPlanDraft, MilkPlan, LowWalletBanner, MilkPlanDoc, SCHEDULE_LABEL } from './plan';
import { instantFee, storeStatus, distanceKm, HUB, RADIUS_KM, MIN_INSTANT_ORDER, FREE_DELIVERY_ABOVE, INSTANT_DELIVERY, nextRound, roundOf } from '@/lib/rules';
import { roundText } from '@/lib/rounds';
import { launchCashfreeRedirect, verifyCashfreeOrder } from '@/lib/cashfreePayment';
import { db } from '@/lib/firebase';
import { doc, onSnapshot, collection, query as fsQuery, where, limit, setDoc } from 'firebase/firestore';
import { COL_USERS, COL_ORDERS, COL_SUBSCRIPTIONS, COL_SUPPORT_TICKETS, COL_REFERRALS, COL_WALLET_TXNS } from '@/lib/models';
import LiveRiderTrackingMap from '@/components/LiveRiderTrackingMap';
import { allocateDeliveryPartnerBlinkit } from '@/lib/dispatch';

const methods = [
  'GD Wallet (Prepaid)',
  'UPI / Google Pay / Cards',
  'Cash on delivery',
];

// What the app sends as the delivery slot. While instant delivery is paused the server ignores it and gives the
// order the next milk round.
const ORDER_SLOT = INSTANT_DELIVERY ? 'Instant Delivery (15 Mins)' : 'Next delivery round';
// Anything that is not fresh milk (ghee, paneer, curd, sweets, garden care…). The customer is told these are sent
// in the next delivery batch (owner's request, 16 December 2026).
const hasByProducts = (lines: any[] = []) =>
  lines.some((l) => {
    const product = products.find((p) => String(p.id) === String(l.id)) || products.find((p) => p.name === l.name);
    return product?.category !== 'Fresh Milk';
  });

const defaultEmptySubscription = {
  product: 'None',
  quantity: '0',
  slot: 'Morning',
  date: '',
  address: '',
  schedule: 'Not active',
  status: 'Inactive',
};

const money = ({ price, quantity }: { price: number; quantity: number }) => price * quantity;

// The cart survives a refresh and signing in.
export const CART_KEY = 'gd_cart';
function loadCart(): Record<number, number> {
  const cart: Record<number, number> = {};
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
    for (const [raw, quantity] of Object.entries(saved)) {
      const key = Number(raw);
      const product = products[key % 1000];
      const variant = Math.floor(key / 1000);
      const known = product && (variant === 0 || !!product.variants?.[variant]);
      if (known && Number.isInteger(quantity) && (quantity as number) > 0 && (quantity as number) <= 100) {
        cart[key] = quantity as number;
      }
    }
  } catch {}
  return cart;
}

/** Why this pin cannot be served, in the chosen language, or null. */
const areaText = (pin: { lat: number; lng: number } | null) => {
  if (!pin) return tr('Add your exact location (map pin) so we can deliver.');
  const km = distanceKm(HUB, pin);
  return km <= RADIUS_KM
    ? null
    : tr('Sorry, we deliver within {radius} km of Market Road. You are {km} km away.', { radius: RADIUS_KM, km: km.toFixed(1) });
};
const addressOK = (value: string) => value.trim().length >= 10;

// ─── CUSTOMER HOOK WITH FIRESTORE SYNC ───
export function useCustomer(session?: any) {
  const customerId = session?.id || (session?.phone ? `u_${session.phone}` : '');
  const fallbackName = session?.phone ? `Customer ${session.phone.slice(-4)}` : 'GD Customer';
  const customerPhone = session?.phone || '';

  const [state, update] = useState(() => ({
    cart: loadCart(),
    orders: [] as any[],
    balance: 0,
    transactions: [] as any[],
    name: '',
    plan: null as MilkPlanDoc | null,
    deliveries: [] as any[],
    // GPS pin of the doorstep and the address text it belongs to
    pin: null as null | { lat: number; lng: number },
    pinFor: '',
    subscription: defaultEmptySubscription,
    history: [] as any[],
    coins: 0,
    address:
      session?.address?.formatted ||
      (session?.address?.society
        ? `${session.address.flatNo ? session.address.flatNo + ', ' : ''}${session.address.society}, ${session.address.area || 'Satara'}`
        : ''),
    tickets: [] as any[],
    // The doorstep code of each order, by order id. It lives apart from the order (riders cannot read it).
    codes: {} as Record<string, string>,
    toast: '',
    // Stays on screen until closed, for problems the customer must not miss (payments).
    alert: '',
    // True from the moment the app comes back from the payment page until that payment has been checked.
    checkingPayment: typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('cf_order_id'),
    customerId,
    phone: customerPhone,
  }));

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch {}
  }, [state.cart]);

  // The signup form's address can arrive after this hook first mounts; adopt it when it does.
  const sessionAddress: string = session?.address?.formatted || '';
  useEffect(() => {
    if (sessionAddress) update((old) => (old.address ? old : { ...old, address: sessionAddress }));
  }, [sessionAddress]);

  // Firestore sync for user balance & address
  useEffect(() => {
    if (!customerId) return;
    const unsubUser = onSnapshot(
      doc(db, COL_USERS, customerId),
      (snap) => {
        // Recreate a missing profile (only once the server, not the local cache, says it is missing).
        if (!snap.exists() && !snap.metadata.fromCache) {
          setDoc(doc(db, COL_USERS, customerId), {
            id: customerId,
            name: session?.name || '',
            phone: customerPhone,
            role: 'CUSTOMER',
            walletBalance: 0,
            createdAt: new Date().toISOString(),
          }).catch((err) => console.warn('Profile create failed:', err));
        }
        if (snap.exists()) {
          const data = snap.data();
          const bal = typeof data.walletBalance === 'number' ? data.walletBalance : undefined;
          const userCoins = typeof data.coins === 'number' ? data.coins : undefined;
          const addr =
            data.address?.formatted ||
            (data.address?.society
              ? `${data.address.flatNo ? data.address.flatNo + ', ' : ''}${data.address.society}, ${data.address.area || ''}, ${data.address.city || 'Satara'}`
              : undefined);
          update((old) => ({
            ...old,
            ...(bal !== undefined ? { balance: bal } : {}),
            ...(userCoins !== undefined ? { coins: userCoins } : {}),
            ...(addr ? { address: addr } : {}),
            ...(data.name ? { name: data.name } : {}),
            ...(data.address
              ? { pin: data.address.coordinates || null, pinFor: data.address.coordinates ? addr || '' : '' }
              : {}),
            customerId,
          }));
        }
      },
      (err) => console.warn('User live sync notice:', err)
    );

    // Wallet history, so it survives a refresh and matches on every device
    const unsubWallet = onSnapshot(
      fsQuery(collection(db, COL_WALLET_TXNS), where('customerId', '==', customerId)),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data())
          .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))
          .slice(0, 50)
          .map((t) => ({ name: t.description || 'Wallet', amount: t.type === 'DEBIT' ? -t.amount : t.amount }));
        update((old) => ({ ...old, transactions: list }));
      },
      (err) => console.warn('Wallet history sync notice:', err)
    );

    // Milk plan and its daily deliveries
    const unsubPlan = onSnapshot(
      doc(db, 'milk_plans', customerId),
      (snap) => {
        const plan = snap.exists() ? (snap.data() as MilkPlanDoc) : null;
        const live = plan && plan.status !== 'CANCELLED' ? plan : null;
        update((old) => ({
          ...old,
          plan,
          subscription: live
            ? {
                ...defaultEmptySubscription,
                product: Array.from(new Set(live.lines.map((l) => PLAN_MILK.find((m) => m.productId === l.productId)?.name || 'Milk'))).join(' + '),
                quantity: String(live.lines.reduce((sum, l) => sum + l.litres, 0)),
                slot: Array.from(new Set(live.lines.map((l) => (l.slot === 'MORNING' ? 'Morning' : 'Evening')))).join(' & '),
                schedule: SCHEDULE_LABEL[live.schedule],
                address: live.address,
                status: live.status === 'ACTIVE' ? 'Active' : 'Paused tomorrow',
              }
            : defaultEmptySubscription,
        }));
      },
      (err) => console.warn('Plan live sync notice:', err)
    );
    const unsubDeliveries = onSnapshot(
      fsQuery(collection(db, 'plan_deliveries'), where('customerId', '==', customerId)),
      (snap) => {
        const list: any[] = snap.docs.map((d) => d.data());
        list.sort((a, b) => `${b.date}${b.slot === 'EVENING' ? 1 : 0}`.localeCompare(`${a.date}${a.slot === 'EVENING' ? 1 : 0}`));
        update((old) => ({ ...old, deliveries: list }));
      },
      (err) => console.warn('Deliveries sync notice:', err)
    );

    // Sync orders
    const ordersQuery = fsQuery(
      collection(db, COL_ORDERS),
      where('customerId', '==', customerId)
    );
    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        if (!snap.empty) {
          // Newest first.
          const newest = [...snap.docs].sort((a, b) =>
            String(b.data().createdAt || '').localeCompare(String(a.data().createdAt || ''))
          );
          const liveOrders = newest.map((d) => {
            const o = d.data();
            const items = o.items || [];
            const mappedLines = o.lines || (items.length ? items.map((it: any) => ({
              id: it.productId,
              name: it.productName,
              unit: it.unit || '1 unit',
              price: it.price || 0,
              quantity: it.quantity || 1,
            })) : []);
            const isSingle = o.deliveryType === 'SINGLE_PRODUCT_INSTANT' || mappedLines.length === 1;
            return {
              id: d.id,
              orderNumber: o.orderNumber,
              lines: mappedLines,
              total: o.totalAmount || 0,
              address: o.address || (o.deliveryAddress ? `${o.deliveryAddress.society || ''}, ${o.deliveryAddress.area || ''}` : ''),
              slot: o.slot || (isSingle ? 'Instant Delivery' : 'Morning'),
              method: o.paymentMethod || 'Prepaid',
              paymentStatus: o.paymentStatus,
              orderStatus: o.orderStatus || (o.status?.includes('preparing') ? 'PREPARING' : o.status?.includes('packed') ? 'PACKED' : o.status?.includes('Out for Delivery') ? 'OUT_FOR_DELIVERY' : 'PLACED'),
              status: o.status || 'Confirmed',
              deliveryType: o.deliveryType || (isSingle ? 'SINGLE_PRODUCT_INSTANT' : 'SUBSCRIPTION_MORNING'),
              packed: o.packed || false,
              assignedRiderId: o.assignedRiderId,
              assignedRiderName: o.assignedRiderName,
              assignedRiderPhone: o.assignedRiderPhone,
              assignedRiderVehicle: o.assignedRiderVehicle,
              assignedRiderRating: o.assignedRiderRating,
              riderLocation: o.riderLocation,
              hubLocation: o.hubLocation,
              customerLocation: o.customerLocation,
              refundedAmount: o.refundedAmount,
              etaMinutes: o.etaMinutes,
              estimatedDeliveryTime: o.estimatedDeliveryTime,
              otpCode: o.otpCode,
            };
          });
          update((old) => ({ ...old, orders: liveOrders }));
        } else {
          update((old) => ({ ...old, orders: [] }));
        }
      },
      (err) => console.warn('Orders live sync notice:', err)
    );

    // Doorstep codes: only this customer can read them, and only the server writes them.
    const unsubCodes = onSnapshot(
      fsQuery(collection(db, 'order_secrets'), where('customerId', '==', customerId)),
      (snap) => {
        const codes: Record<string, string> = {};
        snap.docs.forEach((d) => {
          codes[d.id] = String(d.data().code || '');
        });
        update((old) => ({ ...old, codes }));
      },
      (err) => console.warn('Doorstep codes sync notice:', err)
    );

    return () => {
      unsubUser();
      unsubWallet();
      unsubPlan();
      unsubDeliveries();
      unsubOrders();
      unsubCodes();
    };
  }, [customerId]);

  const changeCart = (id: number, by: number) =>
    update((old) => ({
      ...old,
      cart: { ...old.cart, [id]: Math.max(0, (old.cart[id] || 0) + by) },
    }));

  const subscription = (record: any) =>
    update((old) => ({
      ...old,
      subscription: record,
      history: [
        { ...record, event: record.status === 'Active' ? 'Subscription saved' : record.status },
        ...old.history,
      ],
    }));

  const customerName = state.name || session?.name || fallbackName;
  return { state, update, changeCart, subscription, customerId, customerName, customerPhone };
}

// ─── MAIN CUSTOMER COMPONENT ───
export function Customer({
  tab,
  detail,
  open,
  goTab,
  placed,
  model,
  signedIn,
  askLogin,
}: {
  tab: string;
  detail: any;
  open: (route: string, data?: any) => void;
  goTab: (tab: string) => void;
  placed: (orderId: string) => void;
  model: ReturnType<typeof useCustomer>;
  signedIn: boolean;
  askLogin: () => void;
}) {
  const { state, update, changeCart, subscription } = model;
  const [query, search] = useState('');
  const [category, setCategory] = useState('');
  const [address, setAddress] = useState(state.address || '');
  const [method, setMethod] = useState(methods[0]);
  const [amount, setAmount] = useState('100');
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState('5');
  const [request, setRequest] = useState('Order Issue');
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [productPhoto, setProductPhoto] = useState<string | null>(null);
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
  const [liveTickets, setLiveTickets] = useState<any[]>([]);
  // Milk chosen elsewhere in the app, to open the plan editor with it
  const [preselect, setPreselect] = useState('');
  const [error, setError] = useState('');
  const [recharging, setRecharging] = useState(false);
  const [referralName, setReferralName] = useState('');
  const [referralPhone, setReferralPhone] = useState('');
  const [referralNotice, setReferralNotice] = useState('');
  const [referredList, setReferredList] = useState<Array<{ name: string; phone: string; date: string }>>([]);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState<Record<number, number>>({});

  const submitReferral = async () => {
    if (!referralName.trim() || referralName.trim().length < 2) {
      return setReferralNotice('कृपया ग्राहकाचे नाव प्रविष्ट करा (Please enter consumer name).');
    }
    const cleanPh = referralPhone.trim().replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPh)) {
      return setReferralNotice('कृपया वैध १०-अंकी मोबाईल नंबर प्रविष्ट करा (Please enter 10-digit mobile number).');
    }
    if (cleanPh === (model.customerPhone || '').replace(/\D/g, '').slice(-10)) {
      return setReferralNotice('तुम्ही स्वतःचा नंबर संदर्भित करू शकत नाही (Self-referral is not permitted).');
    }
    if (referredList.some((r) => r.phone === cleanPh)) {
      return setReferralNotice('हा मोबाईल नंबर आधीच संदर्भित केला आहे (Already referred).');
    }

    const refDocId = `ref_${model.customerId || 'cust'}_${cleanPh}`;
    const newRef = {
      id: refDocId,
      referrerId: model.customerId,
      referrerName: model.customerName,
      referrerPhone: model.customerPhone || '',
      consumerName: referralName.trim(),
      consumerPhone: cleanPh,
      pointsEarned: 0,
      createdAt: new Date().toISOString(),
      date: new Date().toLocaleDateString('en-IN'),
      status: 'PENDING',
    };

    try {
      await setDoc(doc(db, COL_REFERRALS, refDocId), newRef);
      update((old) => ({
        ...old,
        toast: tr("🎉 {name} referred! You get reward points after their first monthly subscription.", { name: referralName.trim() }),
      }));

      setReferredList((old) => [
        { name: referralName.trim(), phone: cleanPh, date: new Date().toLocaleDateString('en-IN') },
        ...old,
      ]);
      setReferralNotice(tr('✓ {name} referred! Points arrive after they subscribe.', { name: referralName.trim() }));
      setReferralName('');
      setReferralPhone('');
    } catch (err: any) {
      setReferralNotice(err?.message || tr('Unable to submit referral right now.'));
    }
  };

  // Sync customer referrals from Firestore
  useEffect(() => {
    if (!model.customerId) return;
    try {
      const q = fsQuery(
        collection(db, COL_REFERRALS),
        where('referrerId', '==', model.customerId),
        limit(50)
      );
      const unsub = onSnapshot(
        q,
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => {
              const data = d.data();
              return {
                name: data.consumerName || 'Consumer',
                phone: data.consumerPhone || '',
                date: data.date || new Date(data.createdAt || Date.now()).toLocaleDateString('en-IN'),
              };
            });
            setReferredList(list);
          }
        },
        (err) => console.warn('Referrals sync note:', err)
      );
      return () => unsub();
    } catch (e) {
      console.warn('Referrals listener notice:', e);
    }
  }, [model.customerId]);

  // Sync live support tickets from Firestore
  useEffect(() => {
    if (!model.customerId) return;
    try {
      const q = fsQuery(
        collection(db, COL_SUPPORT_TICKETS),
        where('customerId', '==', model.customerId),
        limit(20)
      );
      const unsub = onSnapshot(
        q,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort(
            (a: any, b: any) =>
              new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
          );
          setLiveTickets(list);
        },
        (err) => console.warn('Customer tickets sync notice:', err)
      );
      return () => unsub();
    } catch (e) {
      // offline fallback
    }
  }, [model.customerId]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setError(tr('That photo is too large. Please choose a smaller one.'));
      input.value = '';
      return;
    }
    setError('');
    try {
      // The photo is saved inside the ticket, and a database record may not pass 1 MB, so a camera photo
      // is shrunk first (about 100-250 KB); a busy picture gets a second, smaller try.
      let photo = '';
      for (const [side, quality] of [[1024, 0.7], [800, 0.55], [640, 0.45]] as const) {
        photo = await shrinkPhoto(file, side, quality);
        if (photo.length < 800_000) break;
      }
      if (photo.length >= 800_000) throw new Error('That photo is too large. Please choose a smaller one.');
      setProductPhoto(photo);
    } catch (err: any) {
      setError(tr(err?.message || 'That file is not a photo.'));
      input.value = '';
    }
  };

  const handleSubmitTicket = async () => {
    if (message.trim().length < 6) {
      return setError(tr('Please enter at least 6 characters describing your issue/feedback.'));
    }
    setIsSubmittingTicket(true);
    setError('');

    try {
      const tId = `tick_${Date.now()}`;
      const tNum = `TICK-${Date.now().toString().slice(-6)}`;
      const matchedOrder = state.orders.find((o: any) => o.id === selectedOrderId);
      const orderDetailsStr = matchedOrder
        ? `${matchedOrder.lines?.map((l: any) => `${l.quantity}× ${l.name}`).join(', ') || 'Dairy Products'} (₹${matchedOrder.total})`
        : null;

      const ticketDoc = {
        id: tId,
        ticketNumber: tNum,
        customerId: model.customerId,
        customerName: model.customerName,
        customerPhone: model.customerPhone || '',
        category: request,
        orderId: selectedOrderId || null,
        orderDetails: orderDetailsStr,
        photoUrl: productPhoto || null,
        message: message.trim(),
        rating: request === 'Feedback' ? rating : null,
        status: 'OPEN',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await setDoc(doc(db, COL_SUPPORT_TICKETS, tId), ticketDoc);

      setMessage('');
      setProductPhoto(null);
      setSelectedOrderId('');
      update((old) => ({
        ...old,
        toast: tr('Ticket {ticket} submitted! Our team will review it.', { ticket: tNum }),
      }));
    } catch (err: any) {
      console.error('Error saving support ticket:', err);
      // Never show the database's own wording to a customer.
      setError(tr('Could not send your request. Check your internet and try again.'));
    } finally {
      setIsSubmittingTicket(false);
    }
  };

  // Keep the checkout / location field in step with the saved profile address.
  useEffect(() => {
    if (state.address) setAddress(state.address);
  }, [state.address]);

  // Handle return redirect from official Cashfree checkout (server-verified & idempotent)
  useEffect(() => {
    if (typeof window === 'undefined' || !model.customerId) return;
    const urlParams = new URLSearchParams(window.location.search);
    const cfOrderId = urlParams.get('cf_order_id');
    const cfType = urlParams.get('cf_type') || 'wallet';

    if (!cfOrderId) return;

    window.history.replaceState(window.history.state, '', window.location.pathname);

    // The check must finish even if the customer opens another screen meanwhile (this screen then
    // closes). Everything it changes lives in the app shell, not in this screen, so nothing is cancelled.
    const payProblem = (message: string) => {
      setError(message);
      update((old) => ({ ...old, alert: message }));
    };
    (async () => {
      try {
        const res = await verifyCashfreeOrder(cfOrderId);

        if (!res.success || !res.paid || !Number.isFinite(res.order_amount) || (res.order_amount || 0) <= 0) {
          payProblem(tr('Payment for {id} is {status}. No amount was credited.', { id: cfOrderId, status: res.order_status || 'UNVERIFIED' }));
          return;
        }

        // Whose payment it is has already been checked by the server (it refuses another account's payment).
        const verifiedAmount = Number(res.order_amount);

        if (cfType === 'order') {
          const pendingKey = `gddairy_pending_cf_order_${cfOrderId}`;
          const rawPending = window.sessionStorage.getItem(pendingKey);
          if (rawPending) {
            const pending = JSON.parse(rawPending);
            if (verifiedAmount + 0.01 < Number(pending.total || 0)) {
              payProblem(tr('Verified Cashfree payment amount does not match order total.'));
              return;
            }
            const orderRes = await placeLiveOrder({
              customerId: model.customerId,
              customerName: model.customerName,
              address: pending.address,
              slot: pending.slot,
              method: methods[1],
              lines: pending.lines,
              pin: pending.pin,
              paymentReference: cfOrderId,
            });
            if (orderRes.success && orderRes.orderId) {
              window.sessionStorage.removeItem(pendingKey);
              update((old) => ({
                ...old,
                cart: {},
                toast: !INSTANT_DELIVERY && hasByProducts(pending.lines)
                  ? tr('🎉 Payment {amount} received. Your products will be sent in the next delivery batch.', { amount: rupees(verifiedAmount) })
                  : tr('🎉 Payment {amount} verified and order confirmed!', { amount: rupees(verifiedAmount) }),
              }));
              goTab('Orders');
            } else {
              payProblem(`${tr(orderRes.error || 'Failed to record paid order.')} ${tr('Your payment reference is {id}; please contact support.', { id: cfOrderId })}`);
            }
          } else {
            payProblem(`${tr('Your payment arrived but the order was not placed.')} ${tr('Your payment reference is {id}; please contact support.', { id: cfOrderId })}`);
          }
          return;
        }

        const rechargeRes = await rechargeLiveWallet({
          customerId: model.customerId,
          amount: verifiedAmount,
          cfOrderId,
          description: `Cashfree PG Recharge (${cfOrderId})`,
        });

        if (rechargeRes.success) {
          // A top-up made from "Save plan": the server saves the plan once the money is in.
          const amount = rupees(verifiedAmount);
          if (rechargeRes.planSaved || rechargeRes.planPending) clearPlanDraft();
          update((old) => ({
            ...old,
            balance: typeof rechargeRes.newBalance === 'number' ? rechargeRes.newBalance : old.balance,
            toast: rechargeRes.planSaved
              ? tr('✅ {amount} added to your wallet and your milk plan is saved.', { amount })
              : rechargeRes.planPending
                ? tr('{amount} received. Your milk plan is being saved and will appear here in a moment.', { amount })
                : rechargeRes.alreadyCredited
                  ? tr('Cashfree order {id} was already verified and credited.', { id: cfOrderId })
                  : tr('🎉 Recharge of {amount} verified!', { amount }),
          }));
          if (rechargeRes.planSaved === false) {
            payProblem(tr('Your {amount} is in your wallet, but the plan was not saved: {reason}', { amount, reason: tr(rechargeRes.planError || '') }));
          }
        } else {
          payProblem(tr(rechargeRes.error || 'Could not credit verified wallet recharge.'));
        }
      } catch (err: any) {
        payProblem(err?.message || tr('Unable to verify Cashfree transaction.'));
      } finally {
        update((old) => ({ ...old, checkingPayment: false }));
      }
    })();
  }, [model.customerId, model.customerPhone]);

  const lines = cartLines(state.cart);
  const byProducts = !INSTANT_DELIVERY && hasByProducts(lines);

  const subtotal = lines.reduce((sum, item) => sum + money(item), 0);
  // Delivery fee for instant orders; there are no coupons.
  const deliveryFee = lines.length ? instantFee(subtotal) : 0;
  const total = subtotal + deliveryFee;
  const belowMinimum = subtotal < MIN_INSTANT_ORDER;
  const count = lines.reduce((sum, item) => sum + item.quantity, 0);

  const navigate = (route: string, data?: any) => {
    setError('');
    if (route.toLowerCase() === 'subscriptions' || route.toLowerCase() === 'subscription') {
      goTab('Subscriptions');
      return;
    }
    open(route, data);
  };

  // The pin counts only for the address it was captured with.
  const pinForOrder = state.pin && state.pinFor === address.trim() ? state.pin : null;
  const [placing, setPlacing] = useState(false);
  const placingRef = useRef(false);
  const attemptRef = useRef({ key: '', id: '' });
  const [picking, setPicking] = useState(false);

  const openPinMap = () => {
    if (!addressOK(address)) return setError(tr('Type your full address first, then add your location.'));
    setError('');
    setPicking(true);
  };
  const savePin = (pin: { lat: number; lng: number }) =>
    update((old) => ({ ...old, pin, pinFor: address.trim(), toast: tr('Exact location added 📍') }));

  const outsideArea = pinForOrder ? areaText(pinForOrder) : null;
  const pinRow = (
    <div className="flex flex-col gap-1.5">
      <Btn block tone="soft" icon="map-pin" onClick={openPinMap}>
        {tr(pinForOrder ? 'Update exact location' : 'Add my exact location on the map')}
      </Btn>
      {picking && <PinPicker start={state.pin} onPick={savePin} onClose={() => setPicking(false)} />}
      {outsideArea ? (
        <>
          <p role="alert" className="text-[13px] font-semibold text-red-700">{outsideArea}</p>
          <AreaNotify pin={pinForOrder} phone={model.customerPhone} />
        </>
      ) : (
        <p className="gd-muted">
          {tr(pinForOrder
            ? '📍 Exact location added. The rider can navigate to your door.'
            : 'Needed so we can check your area and the rider can find your door.')}
        </p>
      )}
    </div>
  );

  const [store, setStore] = useState<{ open: boolean; message: string; whatsapp?: boolean } | null>(null);
  const route = detail?.route;
  const [fullName, setFullName] = useState(state.name || '');
  useEffect(() => {
    if (state.name) setFullName(state.name);
  }, [state.name]);
  // Wallet when it can cover the order, otherwise online payment, until the customer chooses.
  const [methodChosen, setMethodChosen] = useState(false);
  useEffect(() => {
    if (route === 'checkout' && !methodChosen) setMethod(state.balance >= total ? methods[0] : methods[1]);
  }, [route, state.balance, total, methodChosen]);

  const reorder = (order: any) => {
    const wanted: Record<number, number> = {};
    (order.lines || []).forEach((line: any) => {
      const product = products.find((p) => String(p.id) === String(line.id)) || products.find((p) => p.name === line.name);
      if (!product || product.available === false) return;
      const variant = product.variants ? product.variants.findIndex((v) => v.unit === line.unit) : 0;
      if (variant < 0 || product.variants?.[variant]?.available === false) return;
      const key = cartKey(product.id, variant);
      wanted[key] = (wanted[key] || 0) + (Number(line.quantity) || 1);
    });
    if (!Object.keys(wanted).length) {
      update((old) => ({ ...old, toast: tr('These items are no longer available.') }));
      return;
    }
    update((old) => {
      const cart = { ...old.cart };
      // Tapping twice does not double the order.
      Object.entries(wanted).forEach(([key, quantity]) => (cart[Number(key)] = Math.max(cart[Number(key)] || 0, quantity)));
      return { ...old, cart, toast: tr('Added to your cart.') };
    });
    goTab('Cart');
  };
  useEffect(() => {
    if (route !== 'checkout' && route !== 'cart') return;
    setStore(storeStatus(false));
    callOps('STORE_STATUS').then((res) => {
      if (res.success) setStore({ open: res.open, message: res.message, whatsapp: res.whatsappAlerts === true });
    });
  }, [route]);

  const cancelOrder = async (orderId: string, cash = false) => {
    if (!window.confirm(tr(cash ? 'Cancel this order?' : 'Cancel this order? The money goes back to your wallet.'))) return;
    const res = await callOps('CANCEL_ORDER', { orderId });
    if (!res.success) return setError(tr(res.error || 'Could not cancel.'));
    update((old) => ({ ...old, toast: res.refund ? tr('Order cancelled. {amount} is back in your wallet.', { amount: rupees(res.refund) }) : tr('Order cancelled.') }));
  };

  const [redeeming, setRedeeming] = useState(false);
  const redeemCoins = async () => {
    setRedeeming(true);
    setError('');
    const res = await callOps('REDEEM_COINS');
    setRedeeming(false);
    if (!res.success) return setError(tr(res.error || 'Could not redeem.'));
    update((old) => ({ ...old, toast: tr('₹{amount} added to your wallet from coins.', { amount: res.rupees }) }));
  };

  const placeOrder = () => {
    if (placingRef.current) return; // ignore repeat taps
    if (!model.customerId) return askLogin();
    if (!lines.length) return setError(tr('Add a product before checking out.'));
    if (fullName.trim().length < 2) return setError(tr('Enter your name.'));
    if (!addressOK(address)) return setError(tr('Enter your full address: flat, society and landmark.'));
    if (belowMinimum) return setError(tr('Minimum order is {amount}', { amount: rupees(MIN_INSTANT_ORDER) }));
    const outside = areaText(pinForOrder);
    if (outside) return setError(outside);
    if (store && !store.open) return setError(tr(store.message));
    if (method === methods[0] && state.balance < total) {
      return setError(tr('Your wallet balance is too low ({amount}). Recharge or pay online.', { amount: rupees(state.balance) }));
    }
    if (method === methods[2] && total > COD_MAX_ORDER) {
      return setError(tr('Cash on delivery is for orders up to {amount}. Please pay online or from your wallet.', { amount: rupees(COD_MAX_ORDER) }));
    }
    // The name is saved first so the order carries it, but a slow or stalled connection must not hold the
    // order back: after 2.5 seconds the order goes ahead (the name is still sent with it, and still saved).
    const nameSaved = fullName.trim() !== state.name ? saveLiveName(model.customerId, fullName.trim()) : Promise.resolve(true);
    const saveName = Promise.race([nameSaved, new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 2500))]);

    // Cashfree Official Redirect Flow
    if (method === methods[1]) {
      const cleanPhone = String(model.customerPhone || '').replace(/\D/g, '').slice(-10);
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        return setError(tr('Please add a valid 10-digit mobile number to your profile before online checkout.'));
      }
      const cfOrderId = `gd_ord_${Date.now()}`;
      setRecharging(true);
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(
          `gddairy_pending_cf_order_${cfOrderId}`,
          JSON.stringify({
            lines,
            address: address.trim(),
            slot: ORDER_SLOT,
            total,
            pin: pinForOrder,
          })
        );
      }
      saveName.then(() => callOps('STORE_STATUS')).then((now) => {
        if (now.success && !now.open) {
          setError(tr(now.message));
          setRecharging(false);
          return;
        }
        return launchCashfreeRedirect({
        amount: total,
        type: 'order',
        orderId: cfOrderId,
        returnPath: '/app',
        customer: {
          id: model.customerId,
          name: fullName.trim(),
          phone: cleanPhone,
        },
        note: `GD Dairy Order (${count} items)`,
        order: {
          items: lines.map((l) => ({ productId: String(l.id), unit: l.unit, quantity: l.quantity })),
          address: address.trim(),
          slot: ORDER_SLOT,
          pin: pinForOrder,
          customerName: fullName.trim(),
        },
        });
      }).catch((err) => {
        console.warn('Cashfree redirect error:', err);
        setError(tr(err?.message || 'Could not redirect to Cashfree payment page'));
        setRecharging(false);
        refreshCatalog(true); // a price may have changed since this screen last updated
      });
      return;
    }

    const id = `ord_${Date.now()}`;
    const orderSlot = ORDER_SLOT;

    // Same cart and address = same attempt, so a retry after a dropped connection cannot charge twice.
    const key = JSON.stringify([lines.map((l) => [l.key, l.quantity]), address.trim()]);
    if (attemptRef.current.key !== key) {
      attemptRef.current = { key, id: `${Date.now()}${Math.floor(100 + Math.random() * 900)}` };
    }
    placingRef.current = true;
    setPlacing(true);
    setError('');

    saveName.then(() => placeLiveOrder({
      customerId: model.customerId,
      customerName: fullName.trim(),
      address: address.trim(),
      slot: orderSlot,
      method,
      lines,
      pin: pinForOrder,
      requestId: attemptRef.current.id,
      // The total this screen showed: if the prices moved since, the server charges nothing and says so.
      expectedTotal: total,
    })).then((res) => {
      placingRef.current = false;
      setPlacing(false);
      if (!res?.success) {
        if (res?.code === 'PRICE_CHANGED') refreshCatalog(true);
        setError(tr(res?.error || 'Could not place order. Please check your wallet balance.'));
        return;
      }
      attemptRef.current = { key: '', id: '' };
      if (address.trim() !== state.address || pinForOrder) {
        updateLiveAddress({ customerId: model.customerId, address: address.trim(), pin: pinForOrder });
      }
      update((old) => ({
        ...old,
        cart: {},
        address: address.trim(),
        toast: method === methods[2]
          ? tr('Order placed! Please keep {amount} in cash ready for the delivery partner.', { amount: rupees(total) })
          : byProducts ? tr('Order placed! Your products will be sent in the next delivery batch.') : tr('Order placed! We are preparing it.'),
      }));
      placed(res.orderId || id);
    });
  };

  const errorText = error ? (
    <div role="alert" className="bg-[#FDF0F1] border border-[#FACED3] text-[#A52939] text-xs font-semibold px-3.5 py-3 rounded-2xl flex items-start gap-2 animate-fadeIn">
      <Icon name="alert-circle" size={15} color="#A52939" />
      <span>{error}</span>
    </div>
  ) : null;

  const selectMilk = (product: string) => {
    setPreselect(product);
    goTab('Subscriptions');
  };

  const togglePlan = () => {
    const status = state.subscription.status === 'Active' ? 'PAUSED' : 'ACTIVE';
    callOps('SET_PLAN_STATUS', { status }).then((res) => {
      update((old) => ({
        ...old,
        toast: tr(res.success ? (status === 'PAUSED' ? 'Plan paused.' : 'Plan resumed.') : res.error || 'Could not save the change.'),
      }));
    });
  };

  const isExpress = (order: any) =>
    order.deliveryType === 'SINGLE_PRODUCT_INSTANT' ||
    (order.lines && order.lines.length === 1 && !order.slot?.toLowerCase().includes('morning')) ||
    order.slot?.toLowerCase().includes('instant') ||
    order.slot?.toLowerCase().includes('express');

  // ─── 1. ROUTE DISPATCHER ───
  switch (detail?.route) {
    case 'rewards-info':
      return (
        <div className="gd-card">
          <h2 className="gd-title">{tr('How GD Rewards work')}</h2>
          <p className="gd-muted">
            {tr('You earn 1 GD coin for every ₹1 spent on delivered orders and milk. 100 coins = ₹1. From 500 coins you can move them into your wallet.')}
          </p>
          <Btn block onClick={() => navigate('rewards')}>{tr('View redeem options')}</Btn>
          <Btn block tone="soft" onClick={() => navigate('rewards-pouch')}>
            {tr('Milk pouch return reward scheme')}
          </Btn>
        </div>
      );

    case 'rewards-pouch':
      return (
        <>
          <Photo src="/portal/pouring.webp" alt={tr('Milk being poured into a collection can')}>
            <span className="gd-pill gd-pill--sun">{tr('10 GD coins per pouch')}</span>
            <h2>{tr('Milk pouch return reward')}</h2>
            <p>{tr('Give us your empty milk pouches and earn reward points · a greener Satara 🌿')}</p>
          </Photo>
          <div className="gd-card gd-card--leaf">
            <p className="gd-muted">
              <strong>{tr('How it works')}</strong> {tr('Hand your washed and dried empty milk pouches to the delivery partner who brings your milk each morning.')}
            </p>
            <div className="gd-list bg-white rounded-2xl px-3">
              <div className="gd-total py-3">
                <span>{tr('1 empty pouch')}</span>
                <b className="text-[#137A3B]">= {tr('10 GD coins')}</b>
              </div>
              <div className="gd-total py-3">
                <span>{tr('10 GD coins')}</span>
                <b className="text-[#137A3B]">= {tr('₹0.10 wallet credit')}</b>
              </div>
            </div>
            <Btn block onClick={() => navigate('rewards')}>
              {tr('Move GD coins to wallet')}
            </Btn>
          </div>
        </>
      );

    case 'product': {
      const product = products.find((p) => p.id === detail.data) || products[0];
      // A pack the admin switched off is never chosen (it keeps its place, so the numbers still line up).
      const packOn = (i: number) => i === 0 || (!!product.variants?.[i] && product.variants[i].available !== false);
      const chosen = selectedVariantIdx[product.id];
      const variantIdx = chosen !== undefined && packOn(chosen) ? chosen : product.variants?.[detail.pack] && packOn(detail.pack) ? detail.pack : 0;
      const offSale = product.available === false;
      const variant = product.variants?.[variantIdx];
      const price = variant ? variant.price : product.price;
      const unit = variant ? variant.unit : product.unit;
      const key = cartKey(product.id, variantIdx);
      const inCart = state.cart[key] || 0;
      const shop = storeStatus(false);
      const related = sellableProducts()
        .filter((p) => p.category === product.category && p.id !== product.id)
        .slice(0, 4);

      return (
        <>
          <div className="gd-split gd-split--even">
            <div>
              <div className="gd-card !p-3">
                <span className="gd-stage max-h-[260px] sm:max-h-[440px]">
                  <img key={product.id} src={product.image} alt={tr(product.name)} className="animate-scaleIn" />
                </span>
              </div>
            </div>
            <div>
              <div className="gd-card">
                <span className="gd-pill gd-pill--leaf self-start">{tr(product.category)}</span>
                <h2 className="gd-display text-[28px] font-extrabold leading-tight">{tr(product.name)}</h2>
                <p className="gd-muted">{tr(product.description)}</p>

                {product.variants && product.variants.filter((v) => v.available !== false).length > 1 && (
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-bold">{tr('Pack size')}</span>
                    <div className="gd-chips gd-chips--wrap">
                      {product.variants.map((v, idx) =>
                        v.available === false ? null : (
                          <button
                            key={v.unit}
                            type="button"
                            className="gd-chip"
                            aria-pressed={variantIdx === idx}
                            onClick={() => setSelectedVariantIdx((old) => ({ ...old, [product.id]: idx }))}
                          >
                            {tr(v.unit)} · {rupees(v.price)}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}

                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#176B49]">
                  <Icon name="clock" size={14} color="#176B49" /> {!INSTANT_DELIVERY ? tr(product.category === 'Fresh Milk' ? 'Next delivery: {when}' : 'Sent in the next delivery batch: {when}', { when: roundText(nextRound()) }) : shop.open ? tr('Delivered in 15 minutes') : tr(shop.message)}
                </p>

                {product.category === 'Fresh Milk' && (
                  <Btn block tone="soft" icon="calendar" onClick={() => selectMilk(product.name)}>
                    {tr('Get it every day with a milk plan')}
                  </Btn>
                )}
              </div>
            </div>
          </div>

          {related.length > 0 && (
            <section className="gd-section">
              <SectionHead title={tr('More like this')} />
              <div className="gd-grid">
                {related.map((p, index) => (
                  <ProductCard
                    key={p.id}
                    index={index}
                    product={p}
                    quantity={state.cart[p.id] || 0}
                    onOpen={() => navigate('product', p.id)}
                    onChange={(by) => changeCart(p.id, by)}
                  />
                ))}
              </div>
            </section>
          )}

          <div className="gd-buybar">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <b className="block text-[19px] leading-tight">{rupees(price)}</b>
                <span className="gd-muted">{tr(unit)}</span>
              </div>
              {offSale ? (
                <span className="gd-muted font-semibold">{tr('Currently unavailable')}</span>
              ) : inCart > 0 ? (
                <>
                  <Stepper value={inCart} name={`${tr(product.name)} ${tr(unit)}`} onMinus={() => changeCart(key, -1)} onPlus={() => changeCart(key, 1)} />
                  <Btn onClick={() => goTab('Cart')}>{tr('View cart')}</Btn>
                </>
              ) : (
                <Btn icon="shopping-cart" onClick={() => changeCart(key, 1)}>
                  {tr('Add to cart')}
                </Btn>
              )}
            </div>
          </div>
        </>
      );
    }

    case 'cart':
      if (!lines.length) {
        return (
          <Empty title={tr('Your cart is empty.')} text={tr('Add milk, ghee, paneer and more.')} image="/products/cow-milk.webp">
            <Btn onClick={() => goTab('Home')}>{tr('Browse products')}</Btn>
          </Empty>
        );
      }
      return (
        <>
          <div className="gd-card gd-list !gap-0 !py-1">
            {lines.map((line) => (
              <div key={line.key} className="gd-item !py-3">
                <span className="gd-thumb !w-[68px] !h-[68px]">
                  <img src={line.image} alt="" />
                </span>
                <div className="gd-item__body flex flex-col gap-1.5 items-start">
                  <div>
                    <b>{tr(line.name)}</b>
                    <small>
                      {tr(line.unit)} · {rupees(line.price)}
                    </small>
                  </div>
                  <Stepper value={line.quantity} name={`${tr(line.name)} ${tr(line.unit)}`} onMinus={() => changeCart(line.key, -1)} onPlus={() => changeCart(line.key, 1)} />
                </div>
                <span className="gd-item__end">{rupees(money(line))}</span>
              </div>
            ))}
          </div>
          <div className="gd-card">
            <div className="gd-total">
              <span>{tr('Subtotal')}</span>
              <b>{rupees(subtotal)}</b>
            </div>
            <div className="gd-total">
              <span>{tr('Delivery fee')}</span>
              <b>{deliveryFee ? rupees(deliveryFee) : tr('Free')}</b>
            </div>
            {!!deliveryFee && <p className="gd-muted">{tr('Free delivery on orders above {amount}.', { amount: rupees(FREE_DELIVERY_ABOVE) })}</p>}
            <div className="gd-total gd-total--big">
              <span>{tr('Total')}</span>
              <span>{rupees(total)}</span>
            </div>
            <Btn block tone="soft" onClick={() => goTab('Home')}>{tr('Add more items')}</Btn>
          </div>
          <div className="gd-buybar">
            {store && !store.open && <p className="text-xs font-semibold text-amber-900">🕗 {tr(store.message)}</p>}
            {byProducts ? (
              <p className="rounded-xl bg-[#E7F3DF] px-3 py-2 text-[13px] font-bold text-[#14532D]">📦 {tr('Your products will be sent in the next delivery batch: {when}.', { when: roundText(nextRound()) })}</p>
            ) : !INSTANT_DELIVERY && (
              <p className="text-xs font-semibold text-[#176B49]">🚚 {tr('Next delivery: {when}', { when: roundText(nextRound()) })}</p>
            )}
            <Btn block disabled={belowMinimum} onClick={() => navigate('checkout')}>
              {belowMinimum
                ? tr('Minimum order is {amount}', { amount: rupees(MIN_INSTANT_ORDER) })
                : tr('Checkout · {amount}', { amount: rupees(total) })}
            </Btn>
          </div>
        </>
      );

    case 'checkout': {
      if (!lines.length) {
        return (
          <Empty title={tr('Your cart is empty.')}>
            <Btn onClick={() => goTab('Home')}>{tr('Browse products')}</Btn>
          </Empty>
        );
      }
      const walletShort = state.balance < total;
      return (
        <>
          <div className="gd-card">
            <h2 className="gd-title">{tr('Deliver to')}</h2>
            <Field label={tr('Your name')} value={fullName} onChangeText={setFullName} placeholder={tr('Full name')} name="name" autoComplete="name" autoCapitalize="words" />
            <Field label={tr('Delivery address')} value={address} onChangeText={setAddress} placeholder={tr('Flat, society, landmark')} name="address" autoComplete="street-address" />
            {pinRow}
          </div>

          <div className="gd-card">
            <h2 className="gd-title">{tr('Payment')}</h2>
            {methods.map((option, index) => {
              // Cash on delivery is for orders up to a limit; above it the option is shown but cannot be chosen.
              const cashTooBig = index === 2 && total > COD_MAX_ORDER;
              return (
                <button
                  key={option}
                  type="button"
                  className="gd-option"
                  aria-pressed={method === option}
                  disabled={cashTooBig}
                  style={cashTooBig ? { opacity: 0.55 } : undefined}
                  onClick={() => {
                    setMethod(option);
                    setMethodChosen(true);
                    setError('');
                  }}
                >
                  <span className="gd-badge">
                    <Icon name={index === 0 ? 'wallet' : index === 1 ? 'credit-card' : 'banknote'} size={19} color="currentColor" />
                  </span>
                  <span className="min-w-0">
                    <b>{tr(index === 0 ? 'GD Wallet' : index === 1 ? 'UPI / Google Pay / Cards' : 'Cash on delivery')}</b>
                    <small>
                      {index === 0
                        ? `${tr('Balance {amount}', { amount: rupees(state.balance) })}${walletShort ? ` · ${tr('not enough')}` : ''}`
                        : index === 1
                        ? tr('Pay online now')
                        : cashTooBig
                        ? tr('Available for orders up to {amount}', { amount: rupees(COD_MAX_ORDER) })
                        : tr('Pay cash to the delivery partner')}
                    </small>
                  </span>
                  {method === option && <Icon name="check-circle" size={20} color="#137A3B" />}
                </button>
              );
            })}
            {method === methods[2] && (
              <p className="rounded-xl bg-[#E7F3DF] px-3 py-2 text-[13px] font-bold text-[#14532D]">
                💵 {tr('Pay {amount} in cash to the delivery partner when your order arrives. Please keep the exact amount ready.', { amount: rupees(total) })}
              </p>
            )}
            {method === methods[0] && walletShort && (
              <Btn block tone="soft" onClick={() => navigate('wallet')}>{tr('Recharge wallet')}</Btn>
            )}
          </div>

          <div className="gd-card">
            <h2 className="gd-title">{tr('Order summary')}</h2>
            {lines.map((line) => (
              <div key={line.key} className="gd-total">
                <span>
                  {line.quantity} × {tr(line.name)} <span className="gd-muted">({tr(line.unit)})</span>
                </span>
                <span>{rupees(money(line))}</span>
              </div>
            ))}
            <div className="gd-total">
              <span>{tr('Delivery fee')}</span>
              <span>{deliveryFee ? rupees(deliveryFee) : tr('Free')}</span>
            </div>
            <div className="gd-total gd-total--big">
              <span>{tr('Total')}</span>
              <span>{rupees(total)}</span>
            </div>
            {byProducts ? (
              <p className="rounded-xl bg-[#E7F3DF] px-3 py-2 text-[13px] font-bold text-[#14532D]">📦 {tr('Your products will be sent in the next delivery batch: {when}. Keep your 4-digit code ready at the door.', { when: roundText(nextRound()) })}</p>
            ) : !INSTANT_DELIVERY && (
              <p className="gd-muted">🚚 {tr('Your order comes: {when}. Keep your 4-digit code ready at the door.', { when: roundText(nextRound()) })}</p>
            )}
            {/* Shown only while the server is set up to send them (see ops.js, STORE_STATUS). */}
            {store?.whatsapp && (
              <p className="gd-muted">💬 {tr('By placing this order you agree to get your order updates and delivery code from GD Dairy on WhatsApp. Reply STOP any time to stop.')}</p>
            )}
          </div>

          <div className="gd-buybar">
            {store && !store.open && <p role="status" className="text-xs font-semibold text-amber-900">🕗 {tr(store.message)}</p>}
            {errorText}
            <Btn block disabled={recharging || placing || belowMinimum || (!!store && !store.open)} onClick={placeOrder}>
              {placing
                ? tr('Placing your order… please wait')
                : recharging
                ? tr('Opening payment…')
                : method === methods[1]
                ? tr('Pay {amount} and place order', { amount: rupees(total) })
                : tr('Place order · {amount}', { amount: rupees(total) })}
            </Btn>
          </div>
        </>
      );
    }

    case 'order': {
      const order = state.orders.find((item: any) => String(item.id) === String(detail.data)) || state.orders[0];
      if (!order) {
        return (
          <Empty title={tr('Order not found.')}>
            <Btn onClick={() => goTab('Orders')}>{tr('All orders')}</Btn>
          </Empty>
        );
      }
      // A round order (instant delivery paused) is handed over against the doorstep code, like an instant order.
      const round = order.deliveryType === 'SCHEDULED_ROUND' ? roundOf(order.estimatedDeliveryTime) : null;
      const express = !!round || isExpress(order);

      return (
        <>
          <SectionHead
            title={tr(round ? (round.slot === 'MORNING' ? '🌅 Morning delivery' : '🌆 Evening delivery') : express ? '⚡ Instant delivery' : '🌅 Morning milk delivery')}
            action={tr('All orders')}
            onAction={() => goTab('Orders')}
          />

          {express ? (
            <LiveRiderTrackingMap order={{ ...order, otpCode: state.codes[order.id] || order.otpCode || '' }} byProducts={hasByProducts(order.lines)} onBack={() => goTab('Orders')} />
          ) : (
            <>
              <div className="gd-card gd-card--dark">
                <span className="gd-pill gd-pill--glass self-start">{tr('Early Morning Delivery (6–9 AM)')}</span>
                <h3 className="gd-display text-[22px] font-extrabold">{tr('Silent Doorstep Bag Drop')}</h3>
                <p className="text-[12.5px] text-white/85">
                  {tr('Scheduled for tomorrow morning. Fresh chilled milk pouches placed silently in your doorstep bag without ringing the bell.')}
                </p>
                <span className="text-[11px] font-bold text-white/70">{tr('Order')} #{orderNo(order)}</span>
              </div>
              <div className="gd-card gd-list !gap-0 !py-1">
                {[
                  ['🔕', 'Zero Disturbance Guarantee', 'Delivery partners do not ring doorbells for morning milk. Pouches are placed safely in your dedicated GD insulated bag.'],
                  ['❄️', 'Cold Chain Integrity (4°C)', 'Chilled at GD Central Warehouse (17, Hub Building, Khed) within 2 hours of milking and transported in refrigerated crates to preserve pure A2 enzymes and taste.'],
                  ['📸', 'Watermarked Photo Proof', 'Rider captures a GPS and timestamp-verified photo of the doorstep bag upon completion. Visible in your order history.'],
                ].map(([emoji, title, text]) => (
                  <div key={title} className="gd-item !items-start">
                    <span className="gd-badge text-xl">{emoji}</span>
                    <span className="gd-item__body">
                      <b>{tr(title)}</b>
                      <small>{tr(text)}</small>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="gd-card">
            <div className="gd-total">
              <b>{tr('Order Items')}</b>
              <span className="gd-muted">{round ? roundText(round) : statusText(order.slot || 'Scheduled')}</span>
            </div>
            {(order.lines || []).map((item: any, index: number) => (
              <div key={index} className="gd-total">
                <span>
                  {item.quantity} × {tr(item.name)} <span className="gd-muted">({tr(item.unit || 'unit')})</span>
                </span>
                <span>{rupees(money(item))}</span>
              </div>
            ))}
            <div className="gd-total gd-total--big">
              <span>{tr('Order total')}</span>
              <span>{rupees(order.total)}</span>
            </div>
            {order.method === 'COD' ? (
              order.orderStatus === 'DELIVERED' || order.paymentStatus === 'PAID' ? (
                <p className="gd-muted">{tr('Paid in cash on delivery')}</p>
              ) : ['CANCELLED', 'FAILED'].includes(order.orderStatus) ? (
                <p className="gd-muted">{tr('Cash on delivery · nothing was charged')}</p>
              ) : (
                <p className="rounded-xl bg-[#E7F3DF] px-3 py-2 text-[13px] font-bold text-[#14532D]">
                  💵 {tr('Cash on delivery: please pay {amount} in cash to the delivery partner.', { amount: rupees(order.total) })}
                </p>
              )
            ) : (
              <p className="gd-muted">{tr(order.method === 'WALLET' ? 'Paid from GD Wallet' : 'Paid online')}</p>
            )}
          </div>

          <Btn block icon="repeat" onClick={() => reorder(order)}>
            {tr('Order again')}
          </Btn>
          <InstallCard />

          {order.orderStatus === 'CANCELLED' || order.orderStatus === 'FAILED' ? (
            <p className="gd-muted">{statusText(order.status)}</p>
          ) : ['PLACED', 'PREPARING'].includes(order.orderStatus) && !order.packed ? (
            <>
              {errorText}
              <Btn block tone="soft" onClick={() => cancelOrder(order.id, order.method === 'COD')}>
                {tr('Cancel order')}
              </Btn>
            </>
          ) : null}
          <Btn block tone="soft" onClick={() => navigate('support')}>
            {tr('Report a problem (within 24 hours)')}
          </Btn>

          <Btn
            block
            tone="soft"
            icon="share"
            onClick={async () => {
              const text = [
                tr('GD Dairy · Order Summary'),
                `${tr('Order')} #${orderNo(order)}`,
                ...((order.lines || []).map((item: any) => `${item.quantity} × ${tr(item.name)}`)),
                `${tr('Total')}: ${rupees(order.total)}`,
                `${tr('Status')}: ${statusText(order.status)}`,
              ].join('\n');
              const say = (toast: string) => update((old) => ({ ...old, toast }));
              try {
                // The phone's own share sheet (WhatsApp and so on) where there is one; otherwise copy.
                if (typeof navigator.share === 'function') {
                  await navigator.share({ title: tr('GD Dairy · Order Summary'), text });
                } else {
                  await navigator.clipboard.writeText(text);
                  say(tr('Order summary copied to clipboard!'));
                }
              } catch (err: any) {
                if (err?.name !== 'AbortError') say(tr('Could not share. Please try again.'));
              }
            }}
          >
            {tr('Share Order Summary')}
          </Btn>
        </>
      );
    }

    case 'wallet':
      return (
        <div className="gd-split">
          <div>
            <div className="gd-card gd-card--dark">
              <span className="text-[12px] font-semibold text-white/70">{tr('Available Balance')}</span>
              <span className="gd-display text-[46px] font-extrabold leading-none">{rupees(state.balance)}</span>
              {state.balance < 200 && <span className="gd-pill gd-pill--sun self-start">{tr('Low balance · below ₹200')}</span>}
            </div>

            <div className="gd-card">
              <div className="flex items-center justify-between gap-2">
                <h2 className="gd-title">{tr('Select recharge amount')}</h2>
                <span className="gd-pill gd-pill--leaf">{tr('₹1 to ₹10,000')}</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[1, 100, 250, 500, 1000, 2000, 5000, 10000].map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    className="gd-chip !px-0 whitespace-nowrap max-[420px]:!text-[11.5px]"
                    aria-pressed={amount === String(quick)}
                    onClick={() => {
                      setAmount(String(quick));
                      setError('');
                    }}
                  >
                    +{rupees(quick)}
                  </button>
                ))}
              </div>
              <Field label={tr('Recharge amount (₹)')} value={amount} type="number" min="1" max="10000" onChangeText={setAmount} />
              {errorText}
              <Btn
                block
                disabled={recharging}
                onClick={async () => {
                  if (!/^\d+$/.test(amount) || Number(amount) < 1 || Number(amount) > 10000) {
                    return setError(tr('Enter an amount from ₹1 to ₹10,000.'));
                  }
                  const credit = Number(amount);
                  setRecharging(true);
                  setError('');

                  try {
                    const cleanPhone = String(model.customerPhone || '').replace(/\D/g, '').slice(-10);
                    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
                      setRecharging(false);
                      return setError(tr('Please add a valid 10-digit mobile number before recharging.'));
                    }
                    await launchCashfreeRedirect({
                      amount: credit,
                      type: 'wallet',
                      returnPath: '/app',
                      customer: {
                        id: model.customerId,
                        name: model.customerName,
                        phone: cleanPhone,
                      },
                      note: `GD Dairy Wallet Recharge ₹${credit}`,
                    });
                  } catch (err: any) {
                    console.warn('Cashfree launch error:', err);
                    setError(err?.message || tr('Could not redirect to Cashfree. Please try again.'));
                    setRecharging(false);
                  }
                }}
              >
                {recharging
                  ? tr('Connecting to Cashfree...')
                  : tr('⚡ Pay {amount} via Cashfree (Google Pay / Cards / UPI)', { amount: rupees(Number(amount || 100)) })}
              </Btn>
            </div>
          </div>

          <div>
            <div className="gd-card">
              <h2 className="gd-title">{tr('Transactions')}</h2>
              {state.transactions.length ? (
                <div className="gd-list">
                  {state.transactions.map((item: any, i: number) => (
                    <div key={i} className="gd-item">
                      <span className={`gd-badge ${item.amount < 0 ? 'gd-badge--sun' : ''}`}>
                        <Icon name={item.amount < 0 ? 'shopping-bag' : 'plus'} size={18} color="currentColor" />
                      </span>
                      <span className="gd-item__body">
                        <b>{walletText(item.name)}</b>
                      </span>
                      <span className={`gd-item__end ${item.amount < 0 ? '' : 'text-[#176B49]'}`}>{rupees(item.amount)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="gd-muted">{tr('No transactions yet.')}</p>
              )}
            </div>
          </div>
        </div>
      );

    case 'rewards':
      return (
        <div className="gd-split gd-split--even">
          <div>
            <div className="gd-card gd-card--dark">
              <span className="gd-pill gd-pill--glass self-start">{tr('GD Coins')}</span>
              <span className="gd-display text-[40px] font-extrabold leading-none">{tr('{coins} coins', { coins: state.coins })}</span>
              <div className="gd-meter">
                <i style={{ width: `${Math.min(100, (state.coins / MIN_REDEEM_COINS) * 100)}%` }} />
              </div>
              <span className="text-[12px] text-white/75">
                {tr('1 coin per ₹1 spent · 100 coins = ₹1 · redeem from {min} coins', { min: MIN_REDEEM_COINS })}
              </span>
              {errorText}
              <Btn block tone="sun" disabled={state.coins < MIN_REDEEM_COINS || redeeming} onClick={redeemCoins}>
                {redeeming ? tr('Adding to wallet…') : state.coins < MIN_REDEEM_COINS ? tr('{coins} more coins to redeem', { coins: MIN_REDEEM_COINS - state.coins }) : tr('Move coins to wallet')}
              </Btn>
            </div>

            <button type="button" className="gd-card gd-card--leaf !flex-row items-start text-left" onClick={() => navigate('rewards-pouch')}>
              <span className="gd-badge">
                <Icon name="recycle" size={21} color="currentColor" />
              </span>
              <span className="min-w-0">
                <b className="block text-[14px] leading-snug">{tr('Give us your milk pouches and earn reward points')}</b>
                <span className="gd-muted block mt-1">
                  {tr('Hand washed empty milk pouches to the delivery partner who brings your morning milk and get 10 reward points per pouch!')}
                </span>
              </span>
            </button>
          </div>

          {/* ─── CONSUMER REFERRAL (NO CODE: ENTER NAME & PHONE, EARN 10 PTS) ─── */}
          <div>
            <div className="gd-card">
              <h2 className="gd-title">{tr('Refer a consumer and earn points')}</h2>
              <p className="gd-muted">{tr('10 points for every consumer you refer (100 coins = ₹1)')}</p>
              <Field
                label={tr("Consumer's full name")}
                placeholder={tr('e.g. Ramesh Patil')}
                value={referralName}
                onChangeText={setReferralName}
              />
              <Field
                label={tr("Consumer's mobile number")}
                placeholder={tr('10-digit mobile number')}
                prefix="🇮🇳 +91"
                value={referralPhone}
                onChangeText={(v: string) => setReferralPhone(tenDigits(v))}
                maxLength={PHONE_BOX_MAX}
                inputMode="numeric"
                autoComplete="off"
              />
              {referralNotice && (
                <div className="p-3 rounded-2xl bg-[#E9F6DF] text-xs text-[#0A4D27] font-semibold">{referralNotice}</div>
              )}
              <Btn block icon="users" onClick={submitReferral}>{tr('Refer consumer (+10 reward points)')}</Btn>

              {referredList.length > 0 && (
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] font-bold">{tr('Your referred consumers ({count})', { count: referredList.length })}</span>
                  <div className="gd-list">
                    {referredList.map((r, i) => (
                      <div key={i} className="gd-item">
                        <span className="gd-item__body">
                          <b>{r.name}</b>
                          <small>+91 {r.phone} · {r.date}</small>
                        </span>
                        <span className="gd-pill gd-pill--leaf">{tr('+10 pts earned')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      );

    case 'support': {
      const combinedTickets = [
        ...liveTickets,
        ...state.tickets.filter((t: any) => !liveTickets.some((lt) => lt.id === t.id)),
      ];
      const aboutOrder = request !== 'Feedback' && request !== 'General Enquiry';

      return (
        <div className="gd-split">
          <div>
            <div className="gd-card">
              <h2 className="gd-title">{tr('Customer Support & Order Help')}</h2>
              <Chips
                wrap
                options={['Order Issue', 'Replacement request', 'Refund request', 'Feedback', 'General Enquiry']}
                label={(option) => tr(option)}
                value={request}
                onChange={(val) => {
                  setRequest(val);
                  setError('');
                }}
              />

              {aboutOrder && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">📦 {tr('Select order to report')}</span>
                    {selectedOrderId && (
                      <button type="button" onClick={() => setSelectedOrderId('')} className="text-[11px] text-[#55705F] bg-transparent border-none">
                        {tr('Clear')}
                      </button>
                    )}
                  </div>
                  {state.orders.length > 0 ? (
                    <select value={selectedOrderId} onChange={(e) => setSelectedOrderId(e.target.value)} className="gd-select" aria-label={tr('Order to report')}>
                      <option value="">{tr('-- Choose an order to report --')}</option>
                      {state.orders.map((o: any) => (
                        <option key={o.id} value={o.id}>
                          {tr('Order')} #{orderNo(o)} · ₹{o.total} · {o.lines?.map((l: any) => `${l.quantity}× ${tr(l.name)}`).join(', ') || tr('Items')}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="gd-muted">{tr('No recent orders found. You can still report your issue below.')}</p>
                  )}
                </div>
              )}

              {aboutOrder && (
                <div className="flex flex-col gap-2 p-3.5 rounded-2xl bg-[#F6F8EE]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">📸 {tr('Upload product / damage photo')}</span>
                    {productPhoto && (
                      <button type="button" onClick={() => setProductPhoto(null)} className="text-[11px] text-[#A52939] font-bold bg-transparent border-none">
                        {tr('Remove photo')}
                      </button>
                    )}
                  </div>
                  <p className="gd-muted">{tr('Attach a clear picture of the milk pouch, seal defect, leakage, or incorrect item.')}</p>
                  {productPhoto ? (
                    <img src={productPhoto} alt={tr('Defect proof preview')} className="w-full max-w-[220px] h-32 object-cover rounded-2xl" />
                  ) : (
                    <label className="gd-btn gd-btn--soft cursor-pointer">
                      📁 {tr('Choose image / take photo')}
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
                    </label>
                  )}
                </div>
              )}

              {request === 'Feedback' && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold">{tr('Rating out of 5')}</span>
                  <Chips
                    wrap
                    options={['1', '2', '3', '4', '5']}
                    value={rating}
                    onChange={setRating}
                    label={(value) => `${value} ★`}
                  />
                </div>
              )}

              <Field
                label={tr(request === 'Feedback' ? 'Your feedback / experience' : 'Issue description / details')}
                value={message}
                onChangeText={setMessage}
                multiline
                placeholder={tr(
                  request === 'Feedback'
                    ? 'Share your experience, milk quality review, or suggestions...'
                    : 'Explain the issue (e.g. burst milk pouch, missed morning drop, sour milk)...'
                )}
                style={{ minHeight: 110 }}
              />
              {errorText}
              <Btn block disabled={isSubmittingTicket} onClick={handleSubmitTicket}>
                {tr(isSubmittingTicket ? 'Sending…' : 'Submit support request')}
              </Btn>
            </div>
          </div>

          <div>
            <div className="gd-card">
              <h2 className="gd-title">{tr('Your support requests')}</h2>
              {combinedTickets.length ? (
                <div className="gd-list">
                  {combinedTickets.map((ticket: any, i: number) => (
                    <div key={ticket.id || i} className="py-3 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold">
                          {tr(ticket.category || ticket.request || '')}
                          {ticket.ticketNumber && <span className="ml-2 text-[10px] font-mono text-[#55705F]">{ticket.ticketNumber}</span>}
                        </span>
                        <span className={`gd-pill ${ticket.status === 'RESOLVED' ? 'gd-pill--leaf' : 'gd-pill--amber'}`}>
                          {tr(ticket.status || 'OPEN')}
                        </span>
                      </div>
                      {ticket.orderDetails && <span className="text-[11px] font-semibold text-[#137A3B]">📦 {tr('Reported order')}: {ticket.orderDetails}</span>}
                      <p className="gd-muted">{ticket.message}</p>
                      {ticket.rating && <span className="text-[11px] font-bold text-[#8a5300]">★ {tr('Rating')}: {ticket.rating}/5</span>}
                      {ticket.photoUrl && (
                        <button type="button" className="self-start p-0 border-none bg-transparent" onClick={() => window.open(ticket.photoUrl, '_blank')} aria-label={tr('Open attached photo')}>
                          <img src={ticket.photoUrl} alt={tr('Product photo')} className="w-16 h-16 object-cover rounded-xl" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="gd-muted">{tr('No support requests yet.')}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a href="tel:+910000000000" className="gd-btn gd-btn--primary">
                <Icon name="phone" size={16} color="currentColor" /> {tr('Call')}
              </a>
              <a href="https://wa.me/910000000000" target="_blank" rel="noreferrer" className="gd-btn gd-btn--soft">
                <Icon name="message-circle" size={16} color="currentColor" /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      );
    }

    case 'location':
      return (
        <div className="gd-card">
          <h2 className="gd-title">{tr('Where should we deliver?')}</h2>
          <Field label={tr('Delivery address')} value={address} onChangeText={setAddress} placeholder={tr('Flat, society, landmark')} name="address" autoComplete="street-address" />
          {pinRow}
          {errorText}
          <Btn
            block
            icon="map-pin"
            onClick={() => {
              if (!addressOK(address)) {
                return setError(tr('Enter your full address: flat, society and landmark.'));
              }
              update((old) => ({
                ...old,
                address: address.trim(),
                toast: tr('Delivery address saved.'),
              }));
              updateLiveAddress({
                customerId: model.customerId,
                address: address.trim(),
                pin: pinForOrder,
              });
              goTab('Home');
            }}
          >
            {tr('Save address')}
          </Btn>
        </div>
      );

    default:
      break;
  }

  // ─── 2. TAB DISPATCHER ───
  if (tab === 'Categories') {
    const words = query.trim().toLowerCase();
    const matches = sellableProducts().filter(
      (p) =>
        (!category || category === 'All' || p.category === category) &&
        `${p.name} ${MR[p.name] ?? ''} ${tr(p.name)}`.toLowerCase().includes(words)
    );

    return (
      <section className="gd-section">
        <Field label={tr('Search products')} icon="search" value={query} onChangeText={search} placeholder={tr('Search milk, ghee, paneer…')} />
        <Chips options={['All', ...categories.map((item) => item.name)]} value={category || 'All'} onChange={setCategory} label={(option) => tr(option)} />

        {category === 'Fruits & Vegetables' ? (
          <Empty title={tr('Coming soon')} text={tr('Fruits and vegetables are launching soon in Satara.')} image="/products/fruits-veggies.webp" />
        ) : matches.length ? (
          <div className="gd-grid">
            {matches.map((p, index) => (
              <ProductCard
                key={p.id}
                index={index}
                product={p}
                quantity={state.cart[p.id] || 0}
                onOpen={() => navigate('product', p.id)}
                onChange={(by) => changeCart(p.id, by)}
              />
            ))}
          </div>
        ) : (
          <Empty title={tr('No products match your search.')} />
        )}
      </section>
    );
  }

  if (tab === 'Subscriptions') {
    return (
      <>
        <div className="gd-card gd-card--dark">
          <h2 className="gd-display text-[22px] font-extrabold leading-tight">{tr('Fresh milk at your door every day')}</h2>
          <p className="text-[12.5px] text-white/80">{tr('Morning 6–9 AM or evening 5:30–7:30 PM. Free delivery, pause any time.')}</p>
        </div>
        <MilkPlan
          plan={state.plan}
          deliveries={state.deliveries}
          balance={state.balance}
          savedName={state.name}
          savedAddress={state.address}
          savedPin={state.pin}
          preselect={preselect}
          onPreselectUsed={() => setPreselect('')}
          signedIn={signedIn}
          customerId={model.customerId}
          onNeedLogin={() => askLogin()}
          onRecharge={() => navigate('wallet')}
          phone={model.customerPhone}
          checkingPayment={state.checkingPayment}
        />
      </>
    );
  }

  if (tab === 'Orders') {
    if (!signedIn) {
      return (
        <Empty title={tr('Your orders')} text={tr('Log in to see your orders.')}>
          <Btn onClick={() => askLogin()}>{tr('Log in')}</Btn>
        </Empty>
      );
    }
    if (!state.orders.length) {
      return (
        <Empty title={tr('No orders yet.')} text={tr('Your deliveries will appear here.')}>
          <Btn onClick={() => goTab('Home')}>{tr('Browse products')}</Btn>
        </Empty>
      );
    }
    return (
      <section className="gd-section">
        {state.orders.map((order: any) => {
          const first = products.find((p) => String(p.id) === String(order.lines?.[0]?.id)) || products.find((p) => p.name === order.lines?.[0]?.name);
          // The round an open order is waiting for (orders placed while instant delivery is paused).
          const round = order.deliveryType === 'SCHEDULED_ROUND' && !['DELIVERED', 'CANCELLED', 'FAILED'].includes(order.orderStatus) ? roundOf(order.estimatedDeliveryTime) : null;
          return (
            <article key={order.id} className="gd-card">
              <button type="button" className="flex items-center gap-3 border-none bg-transparent p-0 text-left" onClick={() => navigate('order', order.id)}>
                <span className="gd-thumb !w-[64px] !h-[64px]">
                  {first ? <img src={first.image} alt="" /> : <span className="text-2xl">🛵</span>}
                </span>
                <span className="flex-1 min-w-0 flex flex-col gap-1 items-start">
                  <b className="text-[14px]">{tr('Order #{number}', { number: orderNo(order) })}</b>
                  <span className="gd-muted truncate w-full">
                    {order.lines?.map((l: any) => `${l.quantity}× ${tr(l.name)}`).join(', ') || order.slot}
                  </span>
                  <span className="text-[12px] font-bold text-[#137A3B]">{statusText(order.status)}</span>
                  {round && <span className="gd-muted">🚚 {hasByProducts(order.lines) ? tr('Next delivery batch: {when}', { when: roundText(round) }) : roundText(round)}</span>}
                </span>
                <b className="shrink-0 text-[15px]">{rupees(order.total)}</b>
              </button>
              <div className="gd-btns">
                <Btn tone="soft" onClick={() => navigate('order', order.id)}>{tr('Details')}</Btn>
                <Btn icon="repeat" onClick={() => reorder(order)}>{tr('Order again')}</Btn>
              </div>
            </article>
          );
        })}
      </section>
    );
  }

  // ─── 3. DEFAULT: HOME ───
  return (
    <>
      <LowWalletBanner plan={state.plan} balance={state.balance} onRecharge={() => navigate('wallet')} />
      <CustomerHome
        phone={model.customerPhone}
        cart={state.cart}
        changeCart={changeCart}
        open={navigate}
        goTab={goTab}
        onCategory={(name) => {
          setCategory(name);
          search('');
          goTab('Categories');
        }}
        lastOrder={state.orders.find((o: any) => o.lines?.length && o.orderStatus !== 'CANCELLED')}
        onReorder={reorder}
        subscription={state.subscription}
        onTogglePlan={togglePlan}
      />
    </>
  );
}
