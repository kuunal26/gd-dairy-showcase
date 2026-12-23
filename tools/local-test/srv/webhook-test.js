// Tests for the Cashfree notice handler, the payment memory in create-order, and the associate commission.
// Runs against the emulators and the local copy of the server (local.js on :8787). Nothing real is touched.
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8086';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const crypto = require('crypto');
const fs = require('fs');
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-preview' });
const db = admin.firestore();

const API = 'http://localhost:8787/api';
const SECRET = 'test-webhook-secret-not-real';
const PAYMENTS = __dirname + '/fake-payments.json';
const results = [];
const check = (name, ok, extra = '') => {
  results.push(ok);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
};
const setPayments = (o) => fs.writeFileSync(PAYMENTS, JSON.stringify(o));

async function customer(phone, name) {
  const uid = `cust_${phone}`;
  const email = `${phone}@customer.gddairy.in`;
  try { await admin.auth().deleteUser(uid); } catch {}
  await admin.auth().createUser({ uid, email, emailVerified: true });
  await db.collection('users').doc(uid).set({ id: uid, name, phone, role: 'CUSTOMER', walletBalance: 0, createdAt: new Date().toISOString() });
  const custom = await admin.auth().createCustomToken(uid);
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=x', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  return { uid, phone, token: (await r.json()).idToken };
}
const post = (path, body, headers = {}) =>
  fetch(`${API}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
const bearer = (c) => ({ Authorization: `Bearer ${c.token}` });

// A signed notice, exactly as Cashfree sends it.
function notice(orderId, type = 'PAYMENT_SUCCESS_WEBHOOK', { sign = true, secret = SECRET, tamper = false } = {}) {
  const raw = JSON.stringify({ data: { order: { order_id: orderId, order_amount: 73, order_currency: 'INR' }, payment: { payment_status: 'SUCCESS' } }, event_time: new Date().toISOString(), type });
  const ts = String(Date.now());
  const headers = { 'Content-Type': 'application/json' };
  if (sign) {
    headers['x-webhook-timestamp'] = ts;
    headers['x-webhook-signature'] = crypto.createHmac('sha256', secret).update(ts + raw).digest('base64');
  }
  return fetch(`${API}/cashfree-webhook`, { method: 'POST', headers, body: tamper ? raw.replace('73', '7') : raw }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
}

const cart = [{ productId: '0', unit: '1 Litre', quantity: 1 }]; // Cow Milk ₹73, free delivery with the round
const orderBody = (name) => ({ items: cart, address: 'Flat 4, Test Society, near Radhika Road', slot: 'Instant Delivery (15 Mins)', pin: { lat: 17.6977, lng: 74.0225 }, customerName: name });
const paid = (c, amount) => ({ order_amount: amount, customer_details: { customer_id: c.uid, customer_phone: c.phone } });
const ordersOf = async (uid) => (await db.collection('orders').where('customerId', '==', uid).get()).docs;

(async () => {
  for (const c of ['pending_payments', 'orders', 'order_secrets', 'counters', 'rate_limits', 'payment_claims', 'wallet_transactions', 'supportTickets', 'marketing_leads', 'milk_plans', 'plan_deliveries'])
    for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  setPayments({});
  const A = await customer('9000000901', 'Hook Tester');

  // ─── create-order remembers what is being paid for ───
  const id1 = 'gd_ord_hook_0001';
  let r = await post('create-order', { amount: 73, orderId: id1, customer: { id: A.uid, name: 'Hook Tester', phone: A.phone }, order: { ...orderBody('Hook Tester'), lang: 'mr' } }, bearer(A));
  check('signed-in order payment page is created', r.status === 200 && r.body.payment_session_id === 'sess_test', JSON.stringify(r.body));
  const sent = JSON.parse(fs.readFileSync(__dirname + '/last-create-order.json', 'utf8'));
  check('Cashfree is told where to send the notice', /\/api\/cashfree-webhook$/.test(sent.order_meta?.notify_url || ''), sent.order_meta?.notify_url);
  const pend = (await db.collection('pending_payments').doc(id1).get()).data();
  check('details saved for the notice', pend?.uid === A.uid && pend.purpose === 'ORDER' && pend.order?.items?.length === 1 && pend.status === 'PENDING');
  check('the app language is saved with them (for WhatsApp alerts)', pend?.order?.lang === 'mr', pend?.order?.lang);

  // ─── a notice places the order; the app's own return afterwards finds it ───
  setPayments({ [id1]: paid(A, 73) });
  r = await notice(id1);
  check('signed notice is accepted', r.status === 200 && r.body.success === true, JSON.stringify(r.body));
  let orders = await ordersOf(A.uid);
  check('order was made from the notice', orders.length === 1 && orders[0].id === `ord_${id1}` && orders[0].data().paymentStatus === 'PAID' && orders[0].data().deliveryType === 'SCHEDULED_ROUND' && /T(06:00|17:30):00\+05:30$/.test(orders[0].data().estimatedDeliveryTime) && !('etaMinutes' in orders[0].data()) && orders[0].data().deliveryAddress?.pin?.lat === 17.6977, orders.map((d) => d.id).join());
  check('payment is claimed once', (await db.collection('payment_claims').doc(id1).get()).exists);
  check('the language reached the order secrets, not the order itself', (await db.collection('order_secrets').doc(`ord_${id1}`).get()).data()?.lang === 'mr' && !('lang' in orders[0].data()));
  check('saved details marked done', (await db.collection('pending_payments').doc(id1).get()).data().status === 'DONE');
  r = await post('wallet-action', { action: 'PLACE_ORDER', items: cart, address: orderBody().address, slot: 'x', paymentMethod: 'UPI_CASHFREE', paymentReference: id1, pin: orderBody().pin }, bearer(A));
  check('the app returning later gets the same order, no error', r.status === 200 && r.body.success && r.body.orderId === `ord_${id1}` && r.body.alreadyPlaced === true, JSON.stringify(r.body));
  r = await notice(id1);
  check('a repeated notice changes nothing', r.status === 200 && (await ordersOf(A.uid)).length === 1, JSON.stringify(r.body));

  // ─── the app's return came first, then the notice ───
  const id2 = 'gd_ord_hook_0002';
  await post('create-order', { amount: 73, orderId: id2, customer: { id: A.uid, name: 'Hook Tester', phone: A.phone }, order: orderBody('Hook Tester') }, bearer(A));
  check('no language given: saved as English', (await db.collection('pending_payments').doc(id2).get()).data()?.order?.lang === 'en');
  setPayments({ [id1]: paid(A, 73), [id2]: paid(A, 73) });
  r = await post('wallet-action', { action: 'PLACE_ORDER', items: cart, address: orderBody().address, slot: 'x', paymentMethod: 'UPI_CASHFREE', paymentReference: id2, pin: orderBody().pin }, bearer(A));
  check('app placed the order first', r.status === 200 && r.body.success && !r.body.alreadyPlaced);
  r = await notice(id2);
  check('notice after the app: no second order, no error', r.status === 200 && (await ordersOf(A.uid)).length === 2, JSON.stringify(r.body));

  // ─── at the same moment ───
  const id3 = 'gd_ord_hook_0003';
  await post('create-order', { amount: 73, orderId: id3, customer: { id: A.uid, name: 'Hook Tester', phone: A.phone }, order: orderBody('Hook Tester') }, bearer(A));
  setPayments({ [id1]: paid(A, 73), [id2]: paid(A, 73), [id3]: paid(A, 73) });
  const both = await Promise.all([
    notice(id3),
    post('wallet-action', { action: 'PLACE_ORDER', items: cart, address: orderBody().address, slot: 'x', paymentMethod: 'UPI_CASHFREE', paymentReference: id3, pin: orderBody().pin }, bearer(A)),
  ]);
  check('simultaneous notice and app make exactly one order', both.every((x) => x.status === 200) && (await ordersOf(A.uid)).filter((d) => d.data().paymentReference === id3).length === 1, both.map((x) => x.status).join());

  // ─── refused or ignored notices ───
  const id4 = 'gd_ord_hook_0004';
  await post('create-order', { amount: 73, orderId: id4, customer: { id: A.uid, name: 'Hook Tester', phone: A.phone }, order: orderBody('Hook Tester') }, bearer(A));
  setPayments({ [id4]: paid(A, 73) });
  for (const [label, opts] of [['unsigned', { sign: false }], ['wrong secret', { secret: 'another-secret' }], ['body changed after signing', { tamper: true }]]) {
    r = await notice(id4, 'PAYMENT_SUCCESS_WEBHOOK', opts);
    check(`${label} notice is refused`, r.status === 401, String(r.status));
  }
  check('nothing was made by refused notices', (await ordersOf(A.uid)).filter((d) => d.data().paymentReference === id4).length === 0);
  r = await notice(id4, 'PAYMENT_FAILED_WEBHOOK');
  check('failed-payment notice is ignored', r.status === 200 && !!r.body.ignored);
  r = await notice('gd_ord_hook_9999');
  check('notice for an unknown payment is ignored', r.status === 200 && !!r.body.ignored, JSON.stringify(r.body));
  r = await notice('other_shop_123');
  check('notice for someone else\'s id is ignored', r.status === 200 && !!r.body.ignored);
  r = await fetch(`${API}/cashfree-webhook`, { method: 'GET' });
  check('GET is refused', r.status === 405);

  // ─── a payment that cannot become an order raises a help request ───
  setPayments({ [id4]: paid(A, 50) }); // paid less than the ₹73 order
  r = await notice(id4);
  const tick = (await db.collection('supportTickets').doc(`tick_pay_${id4}`).get()).data();
  check('underpaid order: notice answered, help request raised', r.status === 200 && r.body.needsAttention === true && tick?.status === 'OPEN' && tick.customerId === A.uid && /does not cover/.test(tick.message), tick?.message);
  check('underpaid order makes no order', (await ordersOf(A.uid)).filter((d) => d.data().paymentReference === id4).length === 0);
  r = await notice(id4);
  check('same problem is not raised twice', r.status === 200 && (await db.collection('supportTickets').get()).size === 1);

  // ─── someone else's payment cannot be turned into this customer's order ───
  const B = await customer('9000000902', 'Other Person');
  const id5 = 'gd_ord_hook_0005';
  await post('create-order', { amount: 73, orderId: id5, customer: { id: A.uid, name: 'Hook Tester', phone: A.phone }, order: orderBody('Hook Tester') }, bearer(A));
  setPayments({ [id5]: paid(B, 73) }); // Cashfree says B paid
  r = await notice(id5);
  check('payment made by another account is not used', r.status === 200 && r.body.needsAttention === true && (await ordersOf(A.uid)).filter((d) => d.data().paymentReference === id5).length === 0, JSON.stringify(r.body));

  // ─── checks before any money is taken ───
  r = await post('create-order', { amount: 50, orderId: 'gd_ord_hook_0006', customer: { id: A.uid, name: 'x', phone: A.phone }, order: { ...orderBody('x'), items: [{ productId: '0', unit: '500 mL', quantity: 1 }] } }, bearer(A));
  check('order below the minimum is refused before payment', r.status === 400 && /minimum/i.test(r.body.error || ''), r.body.error);
  check('…and nothing was saved', !(await db.collection('pending_payments').doc('gd_ord_hook_0006').get()).exists);
  r = await post('create-order', { amount: 80, orderId: 'gd_ord_hook_0007', customer: { id: A.uid, name: 'x', phone: A.phone }, order: orderBody('x') }, bearer(A));
  check('amount that does not match the cart is refused', r.status === 400 && /does not match/.test(r.body.error || ''), r.body.error);
  r = await post('create-order', { amount: 73, orderId: 'gd_ord_hook_0008', customer: { id: A.uid, name: 'x', phone: A.phone }, order: { ...orderBody('x'), pin: { lat: 17.7406, lng: 74.0223 } } }, bearer(A));
  check('location outside 4 km is refused before payment', r.status === 400 && /deliver within/.test(r.body.error || ''), r.body.error);
  r = await post('create-order', { amount: 73, orderId: 'gd_ord_hook_0009', customer: { id: A.uid, name: 'x', phone: A.phone }, order: { ...orderBody('x'), address: 'short' } }, bearer(A));
  check('incomplete address is refused before payment', r.status === 400, r.body.error);

  // ─── older app versions and other payments work as before ───
  r = await post('create-order', { amount: 73, orderId: 'gd_ord_hook_0010', customer: { id: A.uid, name: 'x', phone: A.phone } });
  const old = JSON.parse(fs.readFileSync(__dirname + '/last-create-order.json', 'utf8'));
  check('no sign-in token: an order payment is refused (401), nothing saved', r.status === 401 && !(await db.collection('pending_payments').doc('gd_ord_hook_0010').get()).exists, r.body);
  r = await post('create-order', { amount: 73, orderId: 'gd_ord_hook_0011', customer: { id: A.uid, name: 'x', phone: A.phone } }, { Authorization: 'Bearer not-a-real-token' });
  check('a bad sign-in token is refused too (401)', r.status === 401 && !r.body.payment_session_id, r.body);
  r = await post('create-order', { amount: 50, orderId: 'gd_ba_hook_0012', customer: { id: A.uid, name: 'x', phone: A.phone } }, bearer(A));
  check('associate registration fee payment is untouched', r.status === 200 && !JSON.parse(fs.readFileSync(__dirname + '/last-create-order.json', 'utf8')).order_meta.notify_url);

  // ─── wallet top-up from a notice ───
  const w1 = 'gd_wallet_hook_0001';
  r = await post('create-order', { amount: 100, orderId: w1, customer: { id: A.uid, name: 'Hook Tester', phone: A.phone } }, bearer(A));
  check('top-up page remembered', r.status === 200 && (await db.collection('pending_payments').doc(w1).get()).data()?.purpose === 'WALLET');
  setPayments({ [w1]: paid(A, 100) });
  r = await notice(w1);
  let bal = (await db.collection('users').doc(A.uid).get()).data().walletBalance;
  check('notice credits the wallet', r.status === 200 && bal === 100, String(bal));
  r = await notice(w1);
  bal = (await db.collection('users').doc(A.uid).get()).data().walletBalance;
  check('repeat notice does not credit again', bal === 100, String(bal));
  r = await post('wallet-action', { action: 'CREDIT_CASHFREE', orderId: w1 }, bearer(A));
  bal = (await db.collection('users').doc(A.uid).get()).data().walletBalance;
  check('app returning later: alreadyCredited, balance unchanged', r.status === 200 && r.body.alreadyCredited === true && bal === 100, JSON.stringify(r.body));
  check('one wallet record for the top-up', (await db.collection('wallet_transactions').where('customerId', '==', A.uid).get()).docs.filter((d) => d.data().paymentId === w1).length === 1);

  // ─── associate commission ───
  await db.collection('referral_codes').doc('TESTREF').set({ code: 'TESTREF', staffId: 'staff_mkt_test', affiliateName: 'Test Associate', role: 'MARKETING', active: true });
  const C = await customer('9000000903', 'Referred One');
  await db.collection('users').doc(C.uid).update({ walletBalance: 600 });
  let rr = await post('ops', { action: 'RECORD_REFERRAL', code: 'TESTREF' }, bearer(C));
  check('referral recorded', rr.status === 200 && rr.body.recorded === true);
  const lead = () => db.collection('marketing_leads').doc('mktg_lead_9000000903_TESTREF').get().then((d) => d.data());
  check('lead starts as NEW, no commission', (await lead()).status === 'NEW' && (await lead()).commissionCredited === false);
  const plan = { lines: [{ slot: 'MORNING', productId: '0', litres: 1 }], schedule: 'DAILY', startDate: '2099-01-01', address: 'Flat 4, Test Society, near Radhika Road', pin: { lat: 17.6977, lng: 74.0225 } };
  rr = await post('ops', { action: 'SAVE_PLAN', plan }, bearer(C));
  check('plan saved', rr.status === 200 && rr.body.success, JSON.stringify(rr.body));
  let l = await lead();
  check('first plan credits the associate ₹50', l.status === 'CONVERTED' && l.monthlySubscribed === true && l.commissionCredited === true && l.commissionAmount === 50, JSON.stringify(l));
  const stamp = l.updatedAt;
  await post('ops', { action: 'SET_PLAN_STATUS', status: 'CANCELLED' }, bearer(C));
  await post('ops', { action: 'SAVE_PLAN', plan }, bearer(C));
  l = await lead();
  check('starting a plan again does not pay twice', l.commissionAmount === 50 && l.updatedAt === stamp);
  check('only one lead exists for this customer', (await db.collection('marketing_leads').where('customerPhone', '==', '9000000903').get()).size === 1);

  // no code, but an associate added the number as a contact: that associate is credited, once
  const D = await customer('9000000904', 'Imported Contact');
  await db.collection('users').doc(D.uid).update({ walletBalance: 600 });
  await db.collection('marketing_leads').doc('lead_import_1').set({ id: 'lead_import_1', staffId: 'staff_a', customerName: 'Imported Contact', customerPhone: '9000000904', status: 'CONTACTED', createdAt: '2026-11-01T00:00:00.000Z', updatedAt: '2026-11-01T00:00:00.000Z', commissionCredited: false, commissionAmount: 0, monthlySubscribed: false });
  await db.collection('marketing_leads').doc('lead_import_2').set({ id: 'lead_import_2', staffId: 'staff_b', customerName: 'Imported Contact', customerPhone: '9000000904', status: 'NEW', createdAt: '2026-11-15T00:00:00.000Z', updatedAt: '2026-11-15T00:00:00.000Z', commissionCredited: false, commissionAmount: 0, monthlySubscribed: false });
  await post('ops', { action: 'SAVE_PLAN', plan }, bearer(D));
  const first = (await db.collection('marketing_leads').doc('lead_import_1').get()).data();
  const second = (await db.collection('marketing_leads').doc('lead_import_2').get()).data();
  check('contact added by an associate: the first one is credited', first.commissionCredited === true && first.status === 'CONVERTED');
  check('…and only that one (no double commission)', second.commissionCredited === false);

  // a customer nobody brought: plan saves, nothing credited
  const E = await customer('9000000905', 'Walk In');
  await db.collection('users').doc(E.uid).update({ walletBalance: 600 });
  rr = await post('ops', { action: 'SAVE_PLAN', plan }, bearer(E));
  check('customer nobody brought: plan saves, no lead made', rr.status === 200 && (await db.collection('marketing_leads').where('customerPhone', '==', '9000000905').get()).empty);

  const bad = results.filter((x) => !x).length;
  console.log(`\n${results.length - bad} passed, ${bad} failed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('test crashed:', e); process.exit(2); });
