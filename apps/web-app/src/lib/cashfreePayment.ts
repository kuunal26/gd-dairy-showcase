'use client';

import { auth } from './firebase';
import { appCheckHeader } from './appCheck';
import { getLang } from './i18n';

declare global {
  interface Window {
    Cashfree?: any;
  }
}

export const CASHFREE_PROXY_URL = 'https://YOUR-SERVER.vercel.app/api/create-order';
export const CASHFREE_VERIFY_URL = 'https://YOUR-SERVER.vercel.app/api/verify-order';

export function loadCashfreeSDK(): Promise<any> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return resolve(null);
    if (window.Cashfree) {
      return resolve(window.Cashfree({ mode: 'production' }));
    }

    const existing = document.getElementById('cashfree-sdk-v3');
    if (existing) {
      existing.addEventListener('load', () => {
        resolve(window.Cashfree({ mode: 'production' }));
      });
      existing.addEventListener('error', () => reject(new Error('Cashfree SDK failed to load')));
      return;
    }

    const script = document.createElement('script');
    script.id = 'cashfree-sdk-v3';
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.onload = () => {
      if (window.Cashfree) {
        resolve(window.Cashfree({ mode: 'production' }));
      } else {
        reject(new Error('Cashfree object not found on window'));
      }
    };
    script.onerror = () => reject(new Error('Failed to load Cashfree script'));
    document.body.appendChild(script);
  });
}

export interface LaunchCashfreeParams {
  amount: number;
  orderId?: string;
  type?: 'wallet' | 'order' | 'ba_registration';
  returnPath?: string;
  returnUrl?: string;
  customer?: {
    id?: string;
    name?: string;
    phone?: string;
    email?: string;
  };
  note?: string;
  /** What an order payment is for, so the server can still make the order if the customer never returns. */
  order?: {
    items: { productId: string; unit: string; quantity: number }[];
    address: string;
    slot: string;
    pin: { lat: number; lng: number } | null;
    customerName: string;
  };
  /** A milk plan to start as soon as this wallet top-up is paid; the customer returns to the Milk plan screen. */
  plan?: Record<string, unknown>;
}

export interface CashfreeVerifyResult {
  success: boolean;
  paid: boolean;
  order_status?: string;
  order_id?: string;
  cf_order_id?: string;
  order_amount?: number;
  order_currency?: string;
  customer_details?: {
    customer_id?: string;
    customer_name?: string;
    customer_email?: string;
    customer_phone?: string;
  } | null;
  error?: string;
}

export async function verifyCashfreeOrder(orderId: string): Promise<CashfreeVerifyResult> {
  const cleanId = (orderId || '').trim();
  if (!cleanId) {
    return { success: false, paid: false, error: 'Missing Cashfree orderId' };
  }

  // The server answers only a signed-in account, and a customer only about their own payments.
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(await appCheckHeader()) };
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  } catch {}

  const res = await fetch(`${CASHFREE_VERIFY_URL}?orderId=${encodeURIComponent(cleanId)}`, {
    method: 'GET',
    headers,
  });

  const data = await res.json();
  if (!res.ok) {
    return {
      success: false,
      paid: false,
      error: data?.error || 'Failed to verify Cashfree order status',
    };
  }

  return data as CashfreeVerifyResult;
}

export async function launchCashfreeRedirect({
  amount,
  orderId,
  type = 'wallet',
  returnPath,
  returnUrl,
  customer,
  note,
  order,
  plan,
}: LaunchCashfreeParams): Promise<string> {
  if (typeof window === 'undefined') return '';

  const cleanPhone = String(customer?.phone || '')
    .replace(/\D/g, '')
    .slice(-10);
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    throw new Error('Valid 10-digit mobile number is required to start Cashfree checkout.');
  }

  const effectiveOrderId = orderId || `gd_${type}_${Date.now()}`;
  // Always use the official production domain for Cashfree whitelisting
  const origin = 'https://gddairy.in';
  const normalizedPath = returnPath ? (returnPath.startsWith('/') ? returnPath : `/${returnPath}`) : '/';
  const effectiveReturnUrl =
    returnUrl ||
    `${origin}${normalizedPath}?${plan ? 'tab=plan&' : ''}cf_order_id=${encodeURIComponent(effectiveOrderId)}&cf_type=${encodeURIComponent(type)}`;

  // A signed-in customer's token lets the server remember what this payment is for.
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(await appCheckHeader()) };
  if (type === 'order' || type === 'wallet') {
    try {
      const token = await auth.currentUser?.getIdToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch {}
  }

  // 1. Request real session from our Vercel serverless proxy
  const res = await fetch(CASHFREE_PROXY_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      amount: Number(amount),
      // The language of the screen goes with the order: the WhatsApp messages about it follow it.
      ...(type === 'order' && order ? { order: { ...order, lang: getLang() } } : {}),
      ...(type === 'wallet' && plan ? { plan } : {}),
      orderId: effectiveOrderId,
      returnUrl: effectiveReturnUrl,
      customer: {
        id: customer?.id || `u_${cleanPhone}`,
        name: customer?.name || 'GD Dairy Customer',
        phone: cleanPhone,
        email: customer?.email || `cust_${cleanPhone}@gddairy.in`,
      },
      note:
        note ||
        (type === 'wallet'
          ? `GD Dairy Wallet Top-Up ₹${amount}`
          : type === 'ba_registration'
          ? `GD Gramshakti Business Associate Registration Fee ₹${amount}`
          : `GD Dairy Order ₹${amount}`),
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.payment_session_id) {
    throw new Error(data.error || 'Failed to create Cashfree payment session');
  }

  // 2. Initialize official Cashfree SDK
  const cashfree = await loadCashfreeSDK();
  if (!cashfree) {
    throw new Error('Cashfree SDK is not available');
  }

  // 3. Immediately redirect browser to Cashfree official PG page
  cashfree.checkout({
    paymentSessionId: data.payment_session_id,
    redirectTarget: '_self', // Directly navigates to Cashfree official payment portal
  });

  return effectiveOrderId;
}
