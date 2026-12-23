// Cashfree tells us when a payment succeeds, even if the customer never comes back to the app
// (page closed, phone switched off, another browser). This turns that paid order into an order, or
// that paid top-up into wallet money, the same way the app does when the customer returns.
// Both can happen: the payment is claimed in payment_claims, so it is used exactly once and
// whichever arrives second simply gets the result of the first.
//
// Cashfree signs every notice with the account's secret key; anything unsigned is refused.
const crypto = require('crypto');
const { getFirebaseAdmin } = require('./_firebaseAdmin');
const { Refusal } = require('./_orders');
const wallet = require('./wallet-action');
const { startPaidPlan } = require('./_planPayment');

function readRaw(req) {
  if (typeof req.rawBody === 'string') return Promise.resolve(req.rawBody);
  if (Buffer.isBuffer(req.rawBody)) return Promise.resolve(req.rawBody.toString('utf8'));
  if (req.readableEnded) {
    // The platform already read the stream; the best we can do is the text it parsed.
    return Promise.resolve(typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? ''));
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function signatureOk(raw, timestamp, signature, secret) {
  if (!timestamp || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(String(timestamp) + raw).digest('base64');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// A paid payment that could not be turned into an order or top-up needs a person: it becomes a help
// request, which the admin sees under Helpdesk and the customer sees under their support requests.
async function raiseTicket(db, pending, problem, message) {
  const now = new Date().toISOString();
  const user = (await db.collection('users').doc(pending.uid).get()).data() || {};
  const what = pending.purpose === 'WALLET' ? 'wallet top-up' : 'order';
  const id = `tick_pay_${pending.id}`;
  try {
    await db.collection('supportTickets').doc(id).create({
      id,
      ticketNumber: `TICK-${String(Date.now()).slice(-6)}`,
      customerId: pending.uid,
      customerName: String(user.name || 'Customer').slice(0, 120),
      customerPhone: pending.phone || '',
      category: 'Order Issue',
      orderId: null,
      orderDetails: `${pending.id} · ₹${pending.amount}`,
      photoUrl: null,
      message: message || `Payment ${pending.id} of ₹${pending.amount} was received, but the ${what} could not be completed (${problem}) GD Dairy will refund it or complete it by hand.`,
      rating: null,
      status: 'OPEN',
      createdAt: now,
      updatedAt: now,
    });
  } catch (err) {
    if (err.code !== 6) throw err; // already raised for this payment
  }
}

module.exports = Object.assign(
  async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method Not Allowed' });
    const secret = process.env.CASHFREE_SECRET_KEY;
    if (!secret) return res.status(500).json({ success: false, error: 'Payment gateway not configured' });

    let raw;
    try {
      raw = await readRaw(req);
    } catch {
      return res.status(400).json({ success: false, error: 'Unreadable request' });
    }

    const signature = req.headers['x-webhook-signature'];
    const timestamp = req.headers['x-webhook-timestamp'];
    if (!signatureOk(raw, timestamp, signature, secret)) {
      // Sizes only: the body and the signature are never written to the log.
      console.warn('cashfree-webhook refused:', { signed: Boolean(signature && timestamp), bytes: raw.length });
      return res.status(401).json({ success: false, error: 'Invalid signature' });
    }

    let event;
    try {
      event = JSON.parse(raw);
    } catch {
      return res.status(400).json({ success: false, error: 'Invalid body' });
    }

    const type = String(event?.type || '');
    const orderId = String(event?.data?.order?.order_id || '');
    if (type !== 'PAYMENT_SUCCESS_WEBHOOK') return res.status(200).json({ success: true, ignored: type || 'unknown' });
    if (!/^gd_(ord|wallet)_[A-Za-z0-9_-]{4,60}$/.test(orderId)) return res.status(200).json({ success: true, ignored: 'not ours' });

    try {
      const { adminDb } = getFirebaseAdmin();
      const ref = adminDb.collection('pending_payments').doc(orderId);
      const snap = await ref.get();
      if (!snap.exists) {
        // Made by an older app version, or already finished by the app. Nothing to do here.
        console.log('cashfree-webhook: no saved details for', orderId);
        return res.status(200).json({ success: true, ignored: 'no saved details' });
      }
      const pending = snap.data();
      if (pending.status === 'DONE' || pending.status === 'NEEDS_ATTENTION') {
        return res.status(200).json({ success: true, already: pending.status });
      }

      try {
        const result =
          pending.purpose === 'WALLET'
            ? await wallet.creditWallet({ adminDb, uid: pending.uid, tokenPhone: pending.phone, body: { orderId } })
            : await wallet.placeOrder({
                adminDb,
                uid: pending.uid,
                tokenPhone: pending.phone,
                body: { ...pending.order, paymentMethod: 'UPI_CASHFREE', paymentReference: orderId },
              });
        if (pending.purpose === 'WALLET' && pending.plan) {
          const started = await startPaidPlan({ adminDb, orderId, uid: pending.uid, phone: pending.phone });
          if (started.planPending) return res.status(503).json({ success: false, error: 'Try again' }); // the app is saving it
          // Paid for a plan that could not start: someone has to see this, the customer may never come back.
          if (started.planSaved === false) {
            const note = `Payment ${orderId} of ₹${pending.amount} is in the wallet, but the milk plan could not be started (${started.planError}) Please save the plan again, or GD Dairy will do it with you.`;
            await raiseTicket(adminDb, pending, started.planError, note);
          }
        }
        await ref.update({ status: 'DONE', doneAt: new Date().toISOString(), ...(result.orderId ? { orderId: result.orderId } : {}) });
        return res.status(200).json({ success: true });
      } catch (err) {
        if (!(err instanceof Refusal)) throw err;
        // Cashfree may notify a moment before the order reads as paid; ask it to send again.
        if (/^Payment is not complete/.test(err.message)) {
          console.warn('cashfree-webhook: payment not yet paid for', orderId);
          return res.status(503).json({ success: false, error: 'Try again' });
        }
        await ref.update({ status: 'NEEDS_ATTENTION', problem: err.message, at: new Date().toISOString() });
        await raiseTicket(adminDb, pending, err.message);
        console.error('cashfree-webhook: payment needs attention:', orderId, err.message);
        return res.status(200).json({ success: true, needsAttention: true });
      }
    } catch (err) {
      console.error('cashfree-webhook failed:', orderId, err.code || err.message);
      return res.status(500).json({ success: false, error: 'Try again' }); // Cashfree sends it again
    }
  },
  // Not parsed by the platform: the signature covers the exact bytes Cashfree sent.
  { config: { api: { bodyParser: false } } }
);
