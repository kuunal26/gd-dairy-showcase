const { handlePreflight, normalizeIndianPhone, clientIp, passesLimits } = require('./_security');
const { passesAppCheck } = require('./_appCheck');
const { getFirebaseAdmin } = require('./_firebaseAdmin');
const { Refusal, priceCart, buildOrder } = require('./_orders');
const { loadCatalog } = require('./_catalogStore');
const { cleanPlan, isDate } = require('./_plans');

const ALLOWED_RETURN_HOSTS = new Set([
  'gddairy.in',
  'www.gddairy.in',
  'YOUR_PROJECT.web.app',
  'YOUR_PROJECT.firebaseapp.com',
]);

// Where Cashfree reports a finished payment, even if the customer never comes back to the app.
const NOTIFY_URL = process.env.CASHFREE_WEBHOOK_URL || 'https://YOUR-SERVER.vercel.app/api/cashfree-webhook';

const text = (value, max) => String(value ?? '').trim().slice(0, max);
const round2 = (n) => Math.round(n * 100) / 100;

function isSafeReturnUrl(urlStr) {
  if (!urlStr) return false;
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'https:' && ALLOWED_RETURN_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

// A signed-in customer lets us remember what the payment is for, so the order or top-up can still be
// completed if the customer never returns to the app. Without a valid customer token the payment
// works exactly as before; the app then finishes it when the customer returns.
async function customerFrom(req) {
  const header = String(req.headers.authorization || '');
  const idToken = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!idToken) return null;
  try {
    const { adminAuth, adminDb } = getFirebaseAdmin();
    const decoded = await adminAuth.verifyIdToken(idToken, true);
    const emailPhone = /^(\d{10})@customer\.gddairy\.in$/.exec(decoded.email || '')?.[1];
    // Staff and admin logins have their own e-mail and do not pay as customers. A customer account made by phone
    // sign-in has a mobile number and no e-mail: the app and the rest of this server treat it as a customer.
    if (decoded.email ? !emailPhone : !decoded.phone_number) return null;
    return { adminDb, uid: decoded.uid, phone: normalizeIndianPhone(decoded.phone_number || emailPhone) };
  } catch (err) {
    console.warn('create-order: customer token not used:', err.code || err.message);
    return null;
  }
}

// Saves what a payment is for. The server prices the cart again and checks the address and area
// now, so a bad order is refused before any money is taken.
async function rememberPayment(who, orderId, amount, order, plan) {
  const wallet = orderId.startsWith('gd_wallet_');
  const record = {
    id: orderId,
    uid: who.uid,
    phone: who.phone || '',
    purpose: wallet ? 'WALLET' : 'ORDER',
    amount: round2(amount),
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  };

  // A top-up made from "Save plan": the plan is checked now, before any money is taken, and started once it is paid
  // (_planPayment.js).
  if (wallet && plan) record.plan = { ...cleanPlan(plan), startDate: isDate(plan.startDate) ? plan.startDate : '' };

  if (!wallet) {
    if (!Array.isArray(order?.items)) return null; // an older app version: nothing to remember
    const items = order.items.map((i) => ({ productId: String(i?.productId ?? ''), unit: String(i?.unit ?? ''), quantity: Number(i?.quantity) }));
    const catalog = await loadCatalog(who.adminDb);
    const { lines, subtotal, deliveryFee, total } = priceCart(items, catalog);
    if (Math.abs(total - amount) > 0.01) {
      throw new Refusal('The amount does not match your cart. Please refresh the page and try again.', 'PRICE_CHANGED');
    }
    const lat = Number(order.pin?.lat);
    const lng = Number(order.pin?.lng);
    const body = {
      items,
      address: typeof order.address === 'string' ? text(order.address, 500) : '',
      slot: text(order.slot, 80),
      customerName: text(order.customerName, 120),
      pin: Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null,
      // The language of the customer's screen, kept for their WhatsApp messages (see _waAlerts.js).
      lang: order.lang === 'mr' ? 'mr' : 'en',
    };
    const profile = (await who.adminDb.collection('users').doc(who.uid).get()).data() || {};
    // Dry run: throws for an incomplete address or a location outside the delivery area.
    buildOrder({ id: 'check', orderNumber: 'GD-ORD-CHECK', uid: who.uid, profile, phone: who.phone, body, lines, subtotal, deliveryFee, total, paymentMethod: 'UPI_CASHFREE', paymentReference: orderId });
    record.order = body;
    // The prices as priced now: a payment that finishes later is honoured at these (see wallet-action.js).
    record.priced = { lines, subtotal, deliveryFee, total };
  }

  const ref = who.adminDb.collection('pending_payments').doc(orderId);
  try {
    await ref.create(record);
    return { record, created: true, ref };
  } catch (err) {
    if (err.code !== 6) throw err; // 6 = already exists: the same checkout asking again
    const old = (await ref.get()).data();
    if (old?.uid !== who.uid) throw new Refusal('Please try again.');
    return { record: old, created: false, ref };
  }
}

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (!(await passesAppCheck(req, res))) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  const CASHFREE_APP_ID = process.env.CASHFREE_APP_ID;
  const CASHFREE_SECRET_KEY = process.env.CASHFREE_SECRET_KEY;
  if (!CASHFREE_APP_ID || !CASHFREE_SECRET_KEY) {
    return res.status(500).json({ success: false, error: 'Payment gateway credentials not configured' });
  }

  let remembered = null;
  try {
    const { amount, orderId, customer, note, returnUrl } = req.body || {};
    const numAmount = Number(amount);

    if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 100000) {
      return res.status(400).json({ success: false, error: 'Amount must be between ₹1 and ₹1,00,000' });
    }

    const cleanPhone = normalizeIndianPhone(customer?.phone);
    if (!cleanPhone) {
      return res.status(400).json({ success: false, error: 'Valid 10-digit customer mobile number is required' });
    }

    const effectiveOrderId = orderId ? String(orderId).trim() : `gd_ord_${Date.now()}`;
    // Only the payments this app makes: an order (gd_ord_), a wallet top-up (gd_wallet_) or the associate fee (gd_ba_).
    if (!/^[A-Za-z0-9_-]{4,80}$/.test(effectiveOrderId) || !/^gd_(ord|wallet|ba)_/.test(effectiveOrderId)) {
      return res.status(400).json({ success: false, error: 'Invalid orderId format' });
    }

    const effectiveReturnUrl = isSafeReturnUrl(returnUrl)
      ? returnUrl
      : `https://gddairy.in/?cf_order_id=${encodeURIComponent(effectiveOrderId)}`;

    const safeCustomerId = String(customer?.id || `u_${cleanPhone}`)
      .replace(/[^A-Za-z0-9_-]/g, '')
      .slice(0, 48) || `u_${cleanPhone}`;

    const safeEmail =
      customer?.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(customer.email))
        ? String(customer.email)
        : `cust_${cleanPhone}@gddairy.in`;

    // Who the gateway records as the payer. A customer's payment is made in the signed-in account's own name
    // and number (set below), never in ones typed into the request.
    let payerId = safeCustomerId;
    let payerPhone = cleanPhone;

    const { adminDb: limitDb } = getFirebaseAdmin();
    const slowDown = (verdict) =>
      verdict === 'limited'
        ? res.status(429).json({ success: false, error: 'Too many payment attempts. Please wait a few minutes.' })
        : res.status(503).json({ success: false, error: 'Please try again in a moment.' });

    if (/^gd_(ord|wallet)_/.test(effectiveOrderId)) {
      // An order or a wallet top-up belongs to a signed-in customer (the app always sends the sign-in token).
      // It is remembered, so Cashfree's notice can still finish it if the customer never returns.
      const who = await customerFrom(req);
      if (!who) return res.status(401).json({ success: false, error: 'Please sign in again.' });
      payerId = who.uid.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48) || payerId;
      payerPhone = who.phone || payerPhone;
      const verdict = await passesLimits(limitDb, [[`pay_${who.uid}`, 12, 10 * 60 * 1000]]);
      if (verdict !== 'ok') return slowDown(verdict);
      try {
        remembered = await rememberPayment(who, effectiveOrderId, numAmount, req.body?.order, req.body?.plan);
      } catch (err) {
        if (err instanceof Refusal) throw err; // a bad cart or address is refused before any money is taken
        // The safety net failing (database trouble) must never stop a customer from paying.
        console.error('create-order: payment details not saved:', err.code || err.message);
        // Except for "Save plan": without the saved plan the money would arrive and no plan would start.
        if (req.body?.plan && effectiveOrderId.startsWith('gd_wallet_')) return slowDown('unavailable');
        remembered = null;
      }
    } else {
      // Other payments (the Business Associate registration fee) have no customer sign-in, so they are limited
      // by address and by number instead.
      const verdict = await passesLimits(limitDb, [
        [`pay_ip_${clientIp(req)}`, 20, 10 * 60 * 1000],
        [`pay_phone_${cleanPhone}`, 10, 10 * 60 * 1000],
      ]);
      if (verdict !== 'ok') return slowDown(verdict);
    }

    const response = await fetch('https://api.cashfree.com/pg/orders', {
      method: 'POST',
      headers: {
        'x-client-id': CASHFREE_APP_ID,
        'x-client-secret': CASHFREE_SECRET_KEY,
        'x-api-version': '2023-08-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        order_id: effectiveOrderId,
        order_amount: Number(numAmount.toFixed(2)),
        order_currency: 'INR',
        customer_details: {
          customer_id: payerId,
          customer_name: String(customer?.name || 'GD Dairy Customer').slice(0, 80),
          customer_email: safeEmail,
          customer_phone: payerPhone,
        },
        order_meta: {
          return_url: effectiveReturnUrl,
          ...(remembered ? { notify_url: NOTIFY_URL } : {}),
        },
        order_note: String(note || 'GD Dairy Payment').slice(0, 200),
      }),
    });

    const data = await response.json();

    if (response.ok && data.payment_session_id) {
      return res.status(200).json({
        success: true,
        orderId: effectiveOrderId,
        payment_session_id: data.payment_session_id,
      });
    }

    // No payment page was made, so there is nothing to remember. The gateway's own wording stays in the log.
    if (remembered?.created) await remembered.ref.delete().catch(() => {});
    console.error('create-order: gateway refused:', String(data.message || response.status).slice(0, 200));
    return res.status(response.status >= 400 && response.status < 500 ? 400 : 502).json({
      success: false,
      error: 'Could not start the payment. Please try again.',
    });
  } catch (err) {
    if (remembered?.created) await remembered.ref.delete().catch(() => {});
    if (err instanceof Refusal) return res.status(400).json({ success: false, error: err.message, ...(err.code ? { code: err.code } : {}) });
    console.error('create-order failed:', err?.code || err?.message);
    return res.status(500).json({
      success: false,
      error: 'Could not start the payment. Please try again.',
    });
  }
};
