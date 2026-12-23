'use client';

import { creditWallet, placeServerOrder } from '@/lib/wallet';
import { db } from '@/lib/firebase';
import { allocateDeliveryPartnerBlinkit } from '@/lib/dispatch';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  runTransaction,
} from 'firebase/firestore';
import {
  COL_USERS,
  COL_ORDERS,
  COL_SUBSCRIPTIONS,
  COL_WALLET_TXNS,
  COL_DAILY_ROUTES,
  COL_WAREHOUSE_BATCHES,
  COL_TRANSPORT_TRIPS,
  COL_SUPPLIER_ENTRIES,
  UserAddress,
  OrderItem,
  InstantOrder,
  Subscription,
  WalletTransaction,
} from '@/lib/models';
import { operations } from './operations';

export const DEFAULT_USER_IDS: Record<string, { id: string; name: string; phone: string; address: string }> = {};

// ─── 1. CUSTOMER BACKEND ADAPTER ───

export interface LiveCustomerState {
  userId: string;
  name: string;
  phone: string;
  address: string;
  balance: number;
  orders: any[];
  subscription: {
    product: string;
    quantity: string;
    slot: string;
    date: string;
    address: string;
    schedule: string;
    status: string;
  };
  history: any[];
  transactions: any[];
  coins: number;
  tickets: any[];
  cart: Record<number, number>;
  toast: string;
  isLive: boolean;
}

/** Saves the display name on the customer's profile. */
export async function saveLiveName(customerId: string, name: string): Promise<boolean> {
  try {
    await updateDoc(doc(db, COL_USERS, customerId), { name, updatedAt: new Date().toISOString() });
    return true;
  } catch (err) {
    console.warn('Name save failed:', err);
    return false;
  }
}

/**
 * Places a paid order (wallet or verified online payment) through the server.
 */
export async function placeLiveOrder({
  customerId,
  customerName,
  address,
  slot,
  method,
  lines,
  paymentReference,
  requestId,
  pin,
  expectedTotal,
}: {
  customerId: string;
  customerName: string;
  address: string;
  slot: string;
  method: string;
  lines: any[];
  paymentReference?: string;
  requestId?: string;
  pin?: { lat: number; lng: number } | null;
  /** The total the screen showed. A wallet order is refused (PRICE_CHANGED) if the prices moved since. */
  expectedTotal?: number;
}): Promise<{ success: boolean; orderId?: string; error?: string; code?: string }> {
  try {
    if (!customerId) {
      return { success: false, error: 'Customer authentication required.' };
    }
    const allocation = allocateDeliveryPartnerBlinkit(address);
    const res = await placeServerOrder({
      items: lines.map((item) => ({ productId: String(item.id), unit: item.unit, quantity: item.quantity })),
      address,
      slot,
      paymentMethod: method.toLowerCase().includes('wallet') ? 'WALLET' : method.toLowerCase().includes('cash on delivery') ? 'COD' : 'UPI_CASHFREE',
      paymentReference: paymentReference || '',
      customerName,
      location: allocation.customerLocation,
      etaMinutes: allocation.etaMinutes,
      requestId,
      pin,
      expectedTotal,
    });
    return res.success ? { success: true, orderId: res.orderId } : { success: false, error: res.error, code: res.code };
  } catch (err: any) {
    console.error('Failed to place live order:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Recharges customer wallet in Firestore (strictly server-verified on Cashfree orderId)
 */
export async function rechargeLiveWallet({
  customerId,
  amount,
  cfOrderId,
  description = 'Prepaid Wallet Top-up',
}: {
  customerId: string;
  amount: number;
  cfOrderId: string;
  description?: string;
}): Promise<{ success: boolean; newBalance?: number; alreadyCredited?: boolean; error?: string; planSaved?: boolean; planError?: string; planPending?: boolean }> {
  const numAmt = Number(amount);
  const cleanOrderId = String(cfOrderId || '').replace(/[^A-Za-z0-9_-]/g, '');
  if (!customerId || !Number.isFinite(numAmt) || numAmt <= 0 || !cleanOrderId) {
    return { success: false, error: 'Valid customer, positive amount, and verified order ID are required.' };
  }

  const res = await creditWallet(customerId, numAmt, description, cleanOrderId);
  if (!res.success) {
    return { success: false, error: res.error };
  }
  return {
    success: true,
    newBalance: res.newBalance,
    alreadyCredited: res.alreadyCredited,
    planSaved: res.planSaved,
    planError: res.planError,
    planPending: res.planPending,
  };
}

/**
 * Updates user delivery address in Firestore
 */
export async function updateLiveAddress({
  customerId,
  address,
  pin,
}: {
  customerId: string;
  address: string;
  pin?: { lat: number; lng: number } | null;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const userRef = doc(db, COL_USERS, customerId);
    // Replace the whole address so a stale `formatted` value from signup can't override the new one.
    const next = {
      formatted: address,
      society: address,
      city: 'Satara',
      pincode: address.match(/\b\d{6}\b/)?.[0] || '415001',
      deliveryPreference: 'SILENT_BAG',
      ...(pin ? { coordinates: { lat: pin.lat, lng: pin.lng } } : {}),
    };
    const patch = { address: next, updatedAt: new Date().toISOString() };
    await updateDoc(userRef, patch).catch(() => setDoc(userRef, patch, { merge: true }));
    return { success: true };
  } catch (err: any) {
    console.error('Update address error:', err);
    return { success: false, error: err.message };
  }
}

// ─── 2. STAFF BACKEND ADAPTER ───

/**
 * Loads staff records for a specific role & section from Firestore
 */
export async function fetchLiveStaffRecords(roleId: string, section: string): Promise<any[]> {
  try {
    if (roleId === 'rider' && (section === 'Deliveries' || section === 'Route')) {
      const q = query(collection(db, COL_ORDERS), limit(15));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => {
          const data = d.data();
          const itemsText = (data.items || []).map((i: any) => `${i.quantity}x ${i.productName || i.name}`).join(', ');
          const addr = data.deliveryAddress?.society || data.deliveryAddress?.area || 'Satara';
          return {
            id: d.id,
            title: `Order #${data.orderNumber || d.id.slice(-5)} · ${data.customerName || 'Customer'}`,
            detail: `${itemsText} · ${addr}`,
            status: data.orderStatus === 'DELIVERED' ? 'Delivered' : data.status || 'Pending',
            data,
          };
        });
      }
    }

    if (roleId === 'warehouse' && (section === 'Inventory' || section === 'Packing')) {
      const q = query(collection(db, COL_WAREHOUSE_BATCHES), limit(10));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: `${data.productName || 'Batch'} · ${data.batchNumber || d.id}`,
            detail: `Available: ${data.availableUnits || 100} units · FEFO Best Before: ${data.expiryDate || 'Tomorrow'}`,
            status: data.status || 'In Stock',
            data,
          };
        });
      }
    }

    if (roleId === 'farmer' && section === 'Milk Records') {
      const q = query(collection(db, COL_SUPPLIER_ENTRIES), limit(10));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: `${data.date || 'Today'} · ${data.shift || 'Morning'} Milk Pouring`,
            detail: `${data.litres || 40} Litres · Fat: ${data.fat || '4.0'}% · SNF: ${data.snf || '8.5'}% · ₹${data.totalAmount || 1400}`,
            status: data.status || 'Recorded',
            data,
          };
        });
      }
    }

    if (roleId === 'transport' && (section === 'Routes' || section === 'Collections')) {
      const q = query(collection(db, COL_TRANSPORT_TRIPS), limit(10));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: `Chiller Tanker Trip #${data.tripId || d.id.slice(-4)}`,
            detail: `Route: ${data.route || 'Satara Rural Chiller Hubs'} · Temp: ${data.temp || '3.2°C'}`,
            status: data.status || 'Scheduled',
            data,
          };
        });
      }
    }
  } catch (err) {
    console.warn(`Firestore read failed for ${roleId}/${section}, falling back to built-in operations:`, err);
  }

  // Graceful fallback to pre-configured operation modules
  const mod = operations[roleId]?.modules?.[section];
  return mod?.rows ? [...mod.rows] : [];
}

/**
 * Updates a staff record's status in Firestore
 */
export async function updateLiveStaffStatus(
  roleId: string,
  section: string,
  record: any,
  newStatus: string
): Promise<boolean> {
  try {
    if (roleId === 'rider' && record.data?.id) {
      const orderRef = doc(db, COL_ORDERS, record.data.id);
      await updateDoc(orderRef, {
        orderStatus: newStatus.toLowerCase().includes('deliver') ? 'DELIVERED' : newStatus,
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });
      return true;
    }

    if (roleId === 'warehouse' && record.data?.id) {
      const batchRef = doc(db, COL_WAREHOUSE_BATCHES, record.data.id);
      await updateDoc(batchRef, {
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });
      return true;
    }

    if (roleId === 'farmer' && record.data?.id) {
      const entryRef = doc(db, COL_SUPPLIER_ENTRIES, record.data.id);
      await updateDoc(entryRef, {
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });
      return true;
    }

    if (roleId === 'transport' && record.data?.id) {
      const tripRef = doc(db, COL_TRANSPORT_TRIPS, record.data.id);
      await updateDoc(tripRef, {
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });
      return true;
    }
  } catch (err) {
    console.error('Update staff status in Firestore error:', err);
  }
  return false;
}

/**
 * Adds a new staff record (e.g. farmer milk entry or warehouse batch) to Firestore
 */
export async function addLiveStaffEntry(
  roleId: string,
  section: string,
  title: string,
  description: string
): Promise<boolean> {
  try {
    if (roleId === 'farmer') {
      const ref = doc(collection(db, COL_SUPPLIER_ENTRIES));
      const { auth } = await import('../lib/firebase');
      const uid = auth.currentUser?.uid;
      if (!uid) return false;
      await setDoc(ref, {
        id: ref.id,
        supplierId: uid,
        supplierName: auth.currentUser?.displayName || 'Registered Farmer',
        date: new Date().toISOString().split('T')[0],
        title,
        detail: description,
        status: 'Recorded',
        createdAt: new Date().toISOString(),
      });
      return true;
    }

    if (roleId === 'warehouse') {
      const ref = doc(collection(db, COL_WAREHOUSE_BATCHES));
      await setDoc(ref, {
        id: ref.id,
        productName: title,
        batchNumber: `BAT-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'Active',
        notes: description,
        createdAt: new Date().toISOString(),
      });
      return true;
    }
  } catch (err) {
    console.error('Add staff entry in Firestore error:', err);
  }
  return false;
}

// ─── 3. RIDER SPECIALIZED BACKEND HELPERS & LIVE SYNC ───

export interface LiveRiderStop {
  id: string;
  orderNumber: string;
  sequence: number;
  customerName: string;
  phone: string;
  society: string;
  area: string;
  flat: string;
  wing: string;
  addressString: string;
  lat: number;
  lng: number;
  items: { productName: string; quantity: number; unit: string; price: number }[];
  itemCount: number;
  totalAmount: number;
  paymentMethod: 'WALLET' | 'UPI' | 'COD';
  paymentStatus: 'PAID' | 'PENDING';
  status: 'Pending' | 'Out for Delivery' | 'Delivered' | 'Failed';
  deliveryPreference: 'SILENT_BAG' | 'RING_BELL' | 'SECURITY_GUARD';
  specialInstructions: string;
  deliveryCode: string;
  deliveredAt?: string;
  proofPhotoUrl?: string;
  gpsCoordinates?: { lat: number; lng: number };
  failureReason?: string;
  createdAt?: string;
}

export const INITIAL_SATARA_RIDER_STOPS: LiveRiderStop[] = [];

export function subscribeLiveRiderDeliveries(
  onUpdate: (stops: LiveRiderStop[]) => void
): () => void {
  try {
    const q = query(collection(db, COL_ORDERS), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          onUpdate([]);
          return;
        }

        const liveStops: LiveRiderStop[] = snap.docs.map((docSnap, index) => {
          const data = docSnap.data();
          const items = (data.items || []).map((i: any) => ({
            productName: i.productName || i.name || 'Dairy Product',
            quantity: Number(i.quantity || 1),
            unit: i.unit || 'unit',
            price: Number(i.price || 0),
          }));

          const rawStatus = (data.orderStatus || data.status || 'PENDING').toUpperCase();
          let stopStatus: LiveRiderStop['status'] = 'Pending';
          if (rawStatus.includes('DELIVERED')) stopStatus = 'Delivered';
          else if (rawStatus.includes('OUT') || rawStatus.includes('TRANSIT')) stopStatus = 'Out for Delivery';
          else if (rawStatus.includes('FAIL') || rawStatus.includes('CANCEL')) stopStatus = 'Failed';

          const addr = data.deliveryAddress || {};
          const society = addr.society || 'Satara Residence';
          const area = addr.area || 'Market Road';
          const flat = addr.flat || '';
          const wing = addr.wing || '';
          const addressString = [flat, wing, society, area, 'Satara'].filter(Boolean).join(', ');

          const lat = data.lat || (17.6888 + (index * 0.003 - 0.006));
          const lng = data.lng || (74.0041 + (index * 0.004 - 0.008));

          return {
            id: docSnap.id,
            orderNumber: data.orderNumber || `GD-ORD-${docSnap.id.slice(-4)}`,
            sequence: index + 1,
            customerName: data.customerName || 'GD Customer',
            phone: data.phone || '',
            society,
            area,
            flat,
            wing,
            addressString,
            lat,
            lng,
            items,
            itemCount: items.reduce((s: number, it: any) => s + it.quantity, 0),
            totalAmount: Number(data.totalAmount || 0),
            paymentMethod: data.paymentMethod === 'COD' ? 'COD' : (data.paymentMethod === 'WALLET' ? 'WALLET' : 'UPI'),
            paymentStatus: data.paymentStatus === 'PAID' ? 'PAID' : 'PENDING',
            status: stopStatus,
            deliveryPreference: addr.deliveryPreference || 'SILENT_BAG',
            specialInstructions: addr.specialInstructions || 'Silent morning drop in milk bag outside door grill.',
            deliveryCode: data.deliveryCode || '',
            deliveredAt: data.deliveredAt,
            proofPhotoUrl: data.proofPhotoUrl,
            gpsCoordinates: data.gpsCoordinates,
            failureReason: data.failureReason,
            createdAt: data.createdAt,
          };
        });

        onUpdate(liveStops);
      },
      (err) => {
        console.warn('Live rider subscription notice:', err);
        onUpdate([]);
      }
    );

    return unsubscribe;
  } catch (err) {
    console.error('Failed to subscribe to rider deliveries:', err);
    onUpdate([]);
    return () => {};
  }
}

export async function updateRiderDeliveryStatus({
  orderId,
  status,
  code,
  proofPhotoUrl,
  gpsCoordinates,
  failureReason,
}: {
  orderId: string;
  status: 'Out for Delivery' | 'Delivered' | 'Failed';
  code?: string;
  proofPhotoUrl?: string;
  gpsCoordinates?: { lat: number; lng: number };
  failureReason?: string;
}): Promise<boolean> {
  try {

    const orderRef = doc(db, COL_ORDERS, orderId);
    const updates: Record<string, any> = {
      orderStatus: status === 'Delivered' ? 'DELIVERED' : (status === 'Out for Delivery' ? 'OUT_FOR_DELIVERY' : 'FAILED'),
      status: status === 'Delivered'
        ? 'Delivered · Doorstep Drop Verified'
        : (status === 'Out for Delivery' ? 'Out for Delivery · Morning Drop' : `Delivery Failed · ${failureReason || 'Inaccessible'}`),
      updatedAt: new Date().toISOString(),
    };

    if (status === 'Delivered') {
      updates.deliveredAt = new Date().toISOString();
      if (proofPhotoUrl) updates.proofPhotoUrl = proofPhotoUrl;
      if (gpsCoordinates) updates.gpsCoordinates = gpsCoordinates;
      if (code) updates.deliveryCodeVerified = code;
    }

    if (status === 'Failed' && failureReason) {
      updates.failureReason = failureReason;
    }

    await updateDoc(orderRef, updates);
    return true;
  } catch (err) {
    console.error('Failed to update rider delivery status in Firestore:', err);
    return false;
  }
}
