// Tells the app whether a payment was made. It needs a signed-in account, and a customer can only ask about
// their own payments. It never returns the payer's name, phone or email (the app does not need them).
const { handlePreflight, normalizeIndianPhone, passesLimits } = require('./_security');
const { passesAppCheck } = require('./_appCheck');
const { getFirebaseAdmin } = require('./_firebaseAdmin');

const CUSTOMER_PAYMENT = /^gd_(ord|wallet)_[A-Za-z0-9_-]{4,60}$/;
const ASSOCIATE_PAYMENT = /^gd_ba_[A-Za-z0-9_-]{4,70}$/;

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (!(await passesAppCheck(req, res))) return;

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  const CASHFREE_APP_ID = process.env.CASHFREE_APP_ID;
  const CASHFREE_SECRET_KEY = process.env.CASHFREE_SECRET_KEY;
  if (!CASHFREE_APP_ID || !CASHFREE_SECRET_KEY) {
    return res.status(500).json({ success: false, paid: false, error: 'Payment gateway credentials not configured' });
  }

  try {
    const header = String(req.headers.authorization || '');
    const idToken = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!idToken) return res.status(401).json({ success: false, paid: false, error: 'Please sign in again.' });

    const { adminAuth, adminDb } = getFirebaseAdmin();
    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(idToken, true);
    } catch {
      return res.status(401).json({ success: false, paid: false, error: 'Please sign in again.' });
    }

    const orderId = String((req.method === 'GET' ? req.query?.orderId : req.body?.orderId) || '').trim();
    const customerPayment = CUSTOMER_PAYMENT.test(orderId);
    if (!customerPayment && !ASSOCIATE_PAYMENT.test(orderId)) {
      return res.status(400).json({ success: false, paid: false, error: 'Valid orderId is required' });
    }

    // The app asks a few times while a payment settles; this stops anyone using it to scan payment ids.
    const verdict = await passesLimits(adminDb, [[`verify_${decoded.uid}`, 120, 10 * 60 * 1000]]);
    if (verdict === 'limited') {
      return res.status(429).json({ success: false, paid: false, error: 'Too many checks. Please wait a few minutes.' });
    }
    if (verdict === 'error') {
      return res.status(503).json({ success: false, paid: false, error: 'Please try again in a moment.' });
    }

    const response = await fetch(`https://api.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`, {
      method: 'GET',
      headers: {
        'x-client-id': CASHFREE_APP_ID,
        'x-client-secret': CASHFREE_SECRET_KEY,
        'x-api-version': '2023-08-01',
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('verify-order: gateway answered', response.status, String(data.message || '').slice(0, 150));
      return res.status(response.status === 404 ? 404 : 502).json({
        success: false,
        paid: false,
        error: response.status === 404 ? 'Payment not found.' : 'Could not check the payment. Please try again.',
      });
    }

    // A customer's order or top-up is theirs alone: it was made for their account or their mobile number.
    if (customerPayment) {
      const emailPhone = /^(\d{10})@customer\.gddairy\.in$/.exec(decoded.email || '')?.[1];
      const tokenPhone = normalizeIndianPhone(decoded.phone_number || emailPhone);
      const payerPhone = normalizeIndianPhone(data.customer_details?.customer_phone);
      const owns =
        String(data.customer_details?.customer_id || '') === decoded.uid || (payerPhone && tokenPhone && payerPhone === tokenPhone);
      if (!owns) {
        return res.status(403).json({ success: false, paid: false, error: 'This payment does not belong to the signed-in account.' });
      }
    }

    return res.status(200).json({
      success: true,
      paid: data.order_status === 'PAID',
      order_status: data.order_status,
      order_id: data.order_id,
      cf_order_id: data.cf_order_id,
      order_amount: Number(data.order_amount || 0),
      order_currency: data.order_currency || 'INR',
    });
  } catch (err) {
    console.error('verify-order failed:', err?.code || err?.message);
    return res.status(500).json({
      success: false,
      paid: false,
      error: 'Could not check the payment. Please try again.',
    });
  }
};
