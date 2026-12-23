// All money movements. The customer's app can read its wallet and orders but cannot write either.
//   CREDIT_CASHFREE  add a verified wallet recharge
//   PLACE_ORDER      price the cart, take payment (wallet or verified Cashfree) and create the order, or, for cash on
//                    delivery, create it unpaid: the rider collects the cash at the door (ops.js COMPLETE_ORDER)
// Every Cashfree payment is recorded in payment_claims, so it can be used exactly once.
const { randomInt } = require('crypto');
const { handlePreflight, normalizeIndianPhone } = require('./_security');
const { passesAppCheck } = require('./_appCheck');
const { getFirebaseAdmin } = require('./_firebaseAdmin');
const { Refusal, priceCart, buildOrder, round2, newDoorstepCode } = require('./_orders');
const { loadCatalog } = require('./_catalogStore');
const { morningRoundDone, reservedAmount } = require('./_plans');
const RULES = require('./_rules');
const { storeStatus, ist } = RULES;
const { startPaidPlan } = require('./_planPayment');
const A = require('./_waAlerts');

// Which payment may be used for what is fixed by the id the checkout creates.
const WALLET_PAYMENT = /^gd_wallet_[A-Za-z0-9_-]{4,60}$/;
const ORDER_PAYMENT = /^gd_ord_[A-Za-z0-9_-]{4,60}$/;

async function fetchPaidPayment(orderId, uid, tokenPhone) {
  const appId = process.env.CASHFREE_APP_ID;
  const secret = process.env.CASHFREE_SECRET_KEY;
  if (!appId || !secret) throw new Error('Payment gateway not configured');

  const res = await fetch(`https://api.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`, {
    headers: {
      'x-client-id': appId,
      'x-client-secret': secret,
      'x-api-version': '2023-08-01',
      'Content-Type': 'application/json',
    },
  });
  const data = await res.json();
  if (!res.ok || data.order_status !== 'PAID') {
    throw new Refusal(`Payment is not complete (status: ${data.order_status || 'unknown'}).`);
  }
  const amount = round2(Number(data.order_amount || 0));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000 || (data.order_currency || 'INR') !== 'INR') {
    throw new Refusal('Invalid payment amount.');
  }
  // Ownership comes from the signed-in token only, never from the editable profile.
  const payerPhone = normalizeIndianPhone(data.customer_details?.customer_phone);
  const owns =
    String(data.customer_details?.customer_id || '') === uid || (payerPhone && tokenPhone && payerPhone === tokenPhone);
  if (!owns) throw new Refusal('This payment does not belong to the signed-in account.');
  return amount;
}

async function creditWallet({ adminDb, uid, tokenPhone, body }) {
  const orderId = String(body.orderId || '');
  if (!WALLET_PAYMENT.test(orderId)) throw new Refusal('This payment is not a wallet recharge.');
  const amount = await fetchPaidPayment(orderId, uid, tokenPhone);

  const userRef = adminDb.collection('users').doc(uid);
  const txnRef = adminDb.collection('wallet_transactions').doc(`cf_${orderId}`);
  const claimRef = adminDb.collection('payment_claims').doc(orderId);

  return adminDb.runTransaction(async (t) => {
    const [claim, txn, user] = await Promise.all([t.get(claimRef), t.get(txnRef), t.get(userRef)]);
    const balance = Number(user.data()?.walletBalance || 0);
    const done = { success: true, newBalance: balance, alreadyCredited: true, transactionId: txnRef.id, verifiedAmount: amount };

    if (txn.exists) {
      if (txn.data().customerId !== uid) throw new Refusal('This payment was already used.');
      return done;
    }
    if (claim.exists) throw new Refusal('This payment was already used.');

    const newBalance = round2(balance + amount);
    const now = new Date().toISOString();
    t.set(userRef, { id: uid, walletBalance: newBalance, updatedAt: now }, { merge: true });
    t.set(txnRef, {
      id: txnRef.id,
      customerId: uid,
      type: 'CREDIT',
      amount,
      paymentId: orderId,
      description: `Cashfree PG Recharge (${orderId})`,
      balanceAfter: newBalance,
      timestamp: now,
    });
    t.create(claimRef, { uid, purpose: 'WALLET_RECHARGE', amount, at: now });
    return { ...done, newBalance, alreadyCredited: false };
  });
}

// An online payment is honoured at the prices the customer saw when the payment page was made, even if the price
// list was changed while they paid. This only stops a payment page left open for days from buying at an old price.
const PRICE_LOCK_MINUTES = 90;

/** The priced cart saved by create-order for this payment, if it is this customer's and recent; otherwise null. */
async function lockedPrice(adminDb, reference, uid) {
  const saved = (await adminDb.collection('pending_payments').doc(reference).get()).data();
  if (!saved || saved.uid !== uid || saved.purpose !== 'ORDER' || !saved.priced) return null;
  const age = Date.now() - Date.parse(saved.createdAt || '');
  if (!(age >= 0 && age <= PRICE_LOCK_MINUTES * 60 * 1000)) return null;
  const { lines, subtotal, deliveryFee, total } = saved.priced;
  if (!Array.isArray(lines) || !lines.length || !Number.isFinite(total)) return null;
  return { lines, subtotal, deliveryFee, total };
}

// Cash orders a customer has waiting (not yet delivered, cancelled or failed).
const OPEN_CASH_STATUS = ['PLACED', 'PREPARING', 'PACKED', 'OUT_FOR_DELIVERY'];

async function placeOrder({ adminDb, uid, tokenPhone, body }) {
  const online = body.paymentMethod === 'UPI_CASHFREE';
  const cod = body.paymentMethod === 'COD';
  const reference = online ? String(body.paymentReference || '') : '';
  const locked = online && ORDER_PAYMENT.test(reference) ? await lockedPrice(adminDb, reference, uid) : null;
  // Prices come from the list in force now (always read fresh: this is where money is decided).
  const { lines, subtotal, deliveryFee, total } = locked || priceCart(body.items, await loadCatalog(adminDb));
  if (total <= 0 || total > 50000) throw new Refusal('Order total must be between ₹1 and ₹50,000.');

  // The app says what total the customer was shown. If the prices moved since, nothing is charged.
  if (!online && body.expectedTotal !== undefined && body.expectedTotal !== null) {
    // An app left open from before delivery became free (16 December 2026) still adds the old fee to what it shows.
    // The customer is charged the lower, correct total instead of being refused.
    const oldFee = !RULES.INSTANT_DELIVERY && subtotal <= RULES.FREE_DELIVERY_ABOVE ? RULES.DELIVERY_FEE : 0;
    const shown = Number(body.expectedTotal);
    if (!(Math.abs(shown - total) <= 0.01 || (oldFee && Math.abs(shown - total - oldFee) <= 0.01))) {
      throw new Refusal('Prices have changed. Please check your cart and try again.', 'PRICE_CHANGED');
    }
  }

  if (!online && !cod && body.paymentMethod !== 'WALLET') throw new Refusal('Choose a payment method.');
  if (cod && total > RULES.COD_MAX_ORDER) {
    throw new Refusal(`Cash on delivery is for orders up to ₹${RULES.COD_MAX_ORDER}. Please pay online or from your wallet.`);
  }

  if (online) {
    if (!ORDER_PAYMENT.test(reference)) throw new Refusal('This payment cannot be used for an order.');
    const paid = await fetchPaidPayment(reference, uid, tokenPhone);
    if (paid + 0.01 < total) throw new Refusal(`The payment of ₹${paid} does not cover the order total of ₹${total}.`);
  }

  const orders = adminDb.collection('orders');
  // The app sends one requestId per checkout, so repeated taps and retries make one order.
  const requestId = /^\d{13,20}$/.test(String(body.requestId || '')) ? String(body.requestId) : '';
  const orderRef = online
    ? orders.doc(`ord_${reference}`)
    : orders.doc(`ord_${requestId || `${Date.now()}${randomInt(100, 1000)}`}`);
  const userRef = adminDb.collection('users').doc(uid);
  const claimRef = online ? adminDb.collection('payment_claims').doc(reference) : null;

  // Opening hours are checked before any money moves. An online payment has already been made
  // (the app checks hours before sending the customer to pay), so it is not refused for time.
  if (!online && !(await orderRef.get()).exists) {
    const minutes = ist().minutes;
    const done = minutes >= 480 && minutes < 540 ? await morningRoundDone(adminDb) : true;
    const store = storeStatus(done);
    if (!store.open) throw new Refusal(store.message);
  }

  // Order numbers count up from GD-ORD-10001, one per order, so no two orders ever share a number.
  const counterRef = adminDb.collection('counters').doc('orders');
  const secretRef = adminDb.collection('order_secrets').doc(orderRef.id);
  // The language of the customer's screen: their WhatsApp messages follow it (_waAlerts.js).
  const lang = body.lang === 'mr' ? 'mr' : 'en';

  let made = null;
  const placed = await adminDb.runTransaction(async (t) => {
    made = null; // a retried attempt starts clean
    const user = await t.get(userRef);
    const profile = user.data() || {};
    const counter = await t.get(counterRef);
    const nextNumber = Number(counter.data()?.last || 10000) + 1;

    if (online) {
      const [claim, existing, earlier] = await Promise.all([
        t.get(claimRef),
        t.get(orderRef),
        t.get(orders.where('paymentReference', '==', reference).limit(1)),
      ]);
      const used = existing.exists ? existing : earlier.docs[0];
      if (used) {
        // A retry after a dropped connection gets the order that was already made.
        if (used.data().customerId === uid) return { success: true, orderId: used.id, alreadyPlaced: true };
        throw new Refusal('This payment was already used.');
      }
      if (claim.exists) throw new Refusal('This payment was already used.');
    } else {
      const existing = await t.get(orderRef);
      if (existing.exists) {
        if (existing.data().customerId !== uid) throw new Refusal('Please try again.');
        return { success: true, orderId: orderRef.id, alreadyPlaced: true };
      }
      if (cod) {
        // A few cash orders at a time: a cash order costs a rider a trip whether or not anyone is at the door.
        const mine = await t.get(orders.where('customerId', '==', uid).where('paymentMethod', '==', 'COD'));
        const waiting = mine.docs.filter((d) => OPEN_CASH_STATUS.includes(d.data().orderStatus)).length;
        if (waiting >= RULES.COD_MAX_OPEN_ORDERS) {
          throw new Refusal('You already have cash on delivery orders waiting. Please wait for them to arrive, or pay online or from your wallet.');
        }
      }
    }

    const order = buildOrder({
      id: orderRef.id,
      orderNumber: `GD-ORD-${nextNumber}`,
      uid,
      profile,
      phone: tokenPhone,
      body,
      lines,
      subtotal,
      deliveryFee,
      total,
      paymentMethod: online ? 'UPI_CASHFREE' : cod ? 'COD' : 'WALLET',
      paymentReference: reference,
      paymentStatus: cod ? 'PENDING' : 'PAID',
    });
    const now = new Date().toISOString();
    let newBalance;

    if (!online && !cod) {
      // Money set aside for milk already due today or tomorrow cannot be spent twice.
      const reserved = await reservedAmount(adminDb, uid, t);
      const balance = round2(Number(profile.walletBalance || 0) - reserved);
      newBalance = round2(Number(profile.walletBalance || 0) - total);
      if (balance < total && reserved > 0) {
        throw new Refusal(`₹${reserved} of your wallet is set aside for milk deliveries. Please recharge to place this order.`);
      }
      if (!user.exists || balance < total) {
        throw new Refusal(`Insufficient wallet balance (₹${balance.toFixed(2)}). Please recharge.`);
      }
      const txnRef = adminDb.collection('wallet_transactions').doc();
      t.update(userRef, { walletBalance: newBalance, updatedAt: now });
      t.set(txnRef, {
        id: txnRef.id,
        customerId: uid,
        type: 'DEBIT',
        amount: total,
        description: `Order #${order.orderNumber} (${lines.length} items)`,
        balanceAfter: newBalance,
        timestamp: now,
      });
    } else if (online) {
      t.create(claimRef, { uid, purpose: 'ORDER', orderId: orderRef.id, amount: total, at: now });
    }

    t.set(counterRef, { last: nextNumber, updatedAt: now });
    // The doorstep code: readable only by this customer (and the admin), checked by the server at delivery.
    t.create(secretRef, { orderId: orderRef.id, customerId: uid, code: newDoorstepCode(), lang, createdAt: now });
    t.create(orderRef, order);
    made = order;
    return { success: true, orderId: orderRef.id, ...(online || cod ? {} : { newBalance }) };
  });
  // The order is saved: the admin's WhatsApp is told. Also when a repeat request finds it already made, in case the first one
  // ended before it could. Never changes what the customer is told, and is sent once per order (_waAlerts.js).
  await A.onNewOrder(adminDb, placed.orderId, made);
  return placed;
}

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (!(await passesAppCheck(req, res))) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  const header = String(req.headers.authorization || '');
  const idToken = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!idToken) return res.status(401).json({ success: false, error: 'Authentication required.' });

  try {
    const { adminAuth, adminDb } = getFirebaseAdmin();
    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(idToken, true);
    } catch {
      return res.status(401).json({ success: false, error: 'Please sign in again.' });
    }

    const emailPhone = /^(\d{10})@customer\.gddairy\.in$/.exec(decoded.email || '')?.[1];
    const context = {
      adminDb,
      uid: decoded.uid,
      tokenPhone: normalizeIndianPhone(decoded.phone_number || emailPhone),
      body: req.body || {},
    };
    const action = context.body.action;

    if (action === 'CREDIT_CASHFREE') {
      const credit = await creditWallet(context);
      // The money is in. A plan paid for this way is started now; a failure here must not report the payment as failed.
      const plan = await startPaidPlan({ adminDb, orderId: String(context.body.orderId), uid: context.uid, phone: context.tokenPhone }).catch(
        (err) => {
          console.error('paid plan not started:', err.code || err.message);
          return {};
        }
      );
      return res.status(200).json({ ...credit, ...plan });
    }
    if (action === 'PLACE_ORDER') return res.status(200).json(await placeOrder(context));
    return res.status(400).json({ success: false, error: 'Please refresh the page and try again.' });
  } catch (err) {
    if (err instanceof Refusal) return res.status(400).json({ success: false, error: err.message, ...(err.code ? { code: err.code } : {}) });
    console.error('wallet-action failed:', err.code || err.message);
    return res.status(500).json({ success: false, error: 'The server could not complete this. Please try again.' });
  }
};

// Also used by cashfree-webhook.js, so a payment becomes an order or wallet money the same way
// whichever of the two (the customer's return to the app, or Cashfree's notice) arrives first.
module.exports.placeOrder = placeOrder;
module.exports.creditWallet = creditWallet;
