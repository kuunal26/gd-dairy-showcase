// "Save plan" with too little in the wallet: the app pays the shortfall and the server saves the plan when the
// money arrives, whether the app comes back or only Cashfree's notice does. Runs against the emulators and the
// local copy of the server (local.js on :8787, fake payment gateway). Nothing real is touched.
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
const LAST_ORDER = __dirname + '/last-create-order.json';
const results = [];
const check = (name, ok, extra = '') => {
  results.push(ok);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
};
const payments = {};
const pay = (orderId, who, amount) => {
  payments[orderId] = { order_amount: amount, customer_details: { customer_id: who.uid, customer_phone: who.phone } };
  fs.writeFileSync(PAYMENTS, JSON.stringify(payments));
};

async function customer(phone, name) {
  const uid = `cust_${phone}`;
  try { await admin.auth().deleteUser(uid); } catch {}
  await admin.auth().createUser({ uid, email: `${phone}@customer.gddairy.in`, emailVerified: true });
  await db.collection('users').doc(uid).set({ id: uid, name, phone, role: 'CUSTOMER', walletBalance: 0, createdAt: new Date().toISOString() });
  const custom = await admin.auth().createCustomToken(uid);
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=x', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  return { uid, phone, name, token: (await r.json()).idToken };
}
const post = (path, body, who) =>
  fetch(`${API}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(who ? { Authorization: `Bearer ${who.token}` } : {}) }, body: JSON.stringify(body) })
    .then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));

// A signed notice, exactly as Cashfree sends it.
function notice(orderId) {
  const raw = JSON.stringify({ data: { order: { order_id: orderId, order_currency: 'INR' }, payment: { payment_status: 'SUCCESS' } }, event_time: new Date().toISOString(), type: 'PAYMENT_SUCCESS_WEBHOOK' });
  const ts = String(Date.now());
  const signature = crypto.createHmac('sha256', SECRET).update(ts + raw).digest('base64');
  return fetch(`${API}/cashfree-webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-webhook-timestamp': ts, 'x-webhook-signature': signature }, body: raw })
    .then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
}

const PIN = { lat: 17.6977, lng: 74.0225 };
const planWith = (litres, extra = {}) => ({ lines: [{ slot: 'MORNING', productId: '0', litres }], schedule: 'DAILY', startDate: '', address: 'Flat 4, Test Society, near Radhika Road', pin: PIN, ...extra });
const create = (who, orderId, amount, plan) =>
  post('create-order', { amount, orderId, customer: { id: who.uid, name: who.name, phone: who.phone }, ...(plan ? { plan } : {}) }, who);
const appReturns = (who, orderId) => post('wallet-action', { action: 'CREDIT_CASHFREE', orderId }, who);
const planOf = async (who) => (await db.collection('milk_plans').doc(who.uid).get()).data();
const walletOf = async (who) => (await db.collection('users').doc(who.uid).get()).data().walletBalance;
const pendingOf = async (id) => (await db.collection('pending_payments').doc(id).get()).data();
const save = (who, plan) => post('ops', { action: 'SAVE_PLAN', plan }, who);

(async () => {
  for (const c of ['pending_payments', 'rate_limits', 'payment_claims', 'wallet_transactions', 'supportTickets', 'marketing_leads', 'referral_codes', 'milk_plans', 'plan_deliveries'])
    for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  fs.writeFileSync(PAYMENTS, '{}');

  const A = await customer('9000000911', 'Topup Asha');

  // ─── the server says how much is missing ───
  let r = await save(A, planWith(1));
  check('empty wallet: refused with the shortfall', r.status === 400 && r.body.code === 'NEEDS_TOPUP' && r.body.shortfall === 73, JSON.stringify(r.body));
  await db.collection('users').doc(A.uid).update({ walletBalance: 50 });
  r = await save(A, planWith(1));
  check('₹50 in the wallet: ₹23 missing', r.body.shortfall === 23, JSON.stringify(r.body));
  await db.collection('users').doc(A.uid).update({ walletBalance: 100 });
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  await db.collection('plan_deliveries').doc('held').set({ customerId: A.uid, status: 'PENDING', date: today, amount: 73 });
  r = await save(A, planWith(1));
  check('money held for a coming delivery counts: ₹46 missing', r.body.shortfall === 46, JSON.stringify(r.body));
  await db.collection('plan_deliveries').doc('held').delete();
  await db.collection('users').doc(A.uid).update({ walletBalance: 0 });
  check('nothing was saved by refusals', !(await planOf(A)));

  // ─── the payment carries the plan; Cashfree's notice alone saves it ───
  await db.collection('users').doc(A.uid).update({ referredBy: 'TESTCODE' });
  await db.collection('referral_codes').doc('TESTCODE').set({ active: true, staffId: 's1', affiliateName: 'Test Associate' });
  const p1 = 'gd_wallet_topup_0001';
  r = await create(A, p1, 73, planWith(1));
  check('payment page is created for the top-up', r.status === 200 && r.body.payment_session_id === 'sess_test', JSON.stringify(r.body));
  let pend = await pendingOf(p1);
  check('the plan is kept with the payment', pend?.purpose === 'WALLET' && pend.plan?.lines?.length === 1 && pend.plan.address.startsWith('Flat 4'), JSON.stringify(pend?.plan));
  check('Cashfree is told where to send the notice', /\/api\/cashfree-webhook$/.test(JSON.parse(fs.readFileSync(LAST_ORDER, 'utf8')).order_meta?.notify_url || ''));
  check('no plan before the money arrives', !(await planOf(A)));
  pay(p1, A, 73);
  r = await notice(p1);
  check('notice is accepted', r.status === 200 && r.body.success === true, JSON.stringify(r.body));
  let plan = await planOf(A);
  check('the plan is saved and active', plan?.status === 'ACTIVE' && plan.lines[0].litres === 1 && plan.name === 'Topup Asha' && plan.phone === A.phone && /^\d{4}-\d{2}-\d{2}$/.test(plan.startDate), JSON.stringify(plan && { s: plan.status, d: plan.startDate }));
  check('the admin will see it as new', plan?.adminUnseen === true && !!plan.adminNotice);
  check('the wallet got the money', (await walletOf(A)) === 73);
  pend = await pendingOf(p1);
  check('payment marked finished', pend.status === 'DONE' && pend.planState === 'SAVED');
  check('no help request', (await db.collection('supportTickets').get()).empty);
  const leads = (await db.collection('marketing_leads').get()).docs.map((d) => d.data());
  check('associate commission recorded once', leads.length === 1 && leads[0].commissionCredited === true);

  // ─── the app comes back afterwards ───
  const before = plan.updatedAt;
  r = await appReturns(A, p1);
  check('app returning later is told the plan is saved', r.status === 200 && r.body.success && r.body.alreadyCredited === true && r.body.planSaved === true, JSON.stringify(r.body));
  check('the plan was not saved a second time', (await planOf(A)).updatedAt === before && (await walletOf(A)) === 73);
  r = await notice(p1);
  check('a repeated notice changes nothing', r.status === 200 && (await planOf(A)).updatedAt === before, JSON.stringify(r.body));

  // ─── the app comes back before the notice ───
  const C = await customer('9000000912', 'Topup Chitra');
  const p2 = 'gd_wallet_topup_0002';
  await create(C, p2, 73, planWith(1));
  pay(p2, C, 73);
  r = await appReturns(C, p2);
  check('app first: money credited and plan saved', r.status === 200 && r.body.success && r.body.newBalance === 73 && r.body.planSaved === true, JSON.stringify(r.body));
  r = await notice(p2);
  check('notice after the app: fine, nothing repeated', r.status === 200 && (await walletOf(C)) === 73 && (await pendingOf(p2)).status === 'DONE', JSON.stringify(r.body));

  // ─── both at the same moment ───
  const D = await customer('9000000913', 'Topup Divya');
  const p3 = 'gd_wallet_topup_0003';
  await create(D, p3, 73, planWith(1));
  pay(p3, D, 73);
  const both = await Promise.all([notice(p3), appReturns(D, p3)]);
  check('same moment: neither fails', (both[0].status === 200 || both[0].status === 503) && both[1].status === 200 && (both[1].body.planSaved === true || both[1].body.planPending === true), JSON.stringify(both.map((x) => [x.status, x.body])));
  if (both[0].status === 503) await notice(p3); // Cashfree sends it again
  check('same moment: one plan, money once', (await planOf(D))?.status === 'ACTIVE' && (await walletOf(D)) === 73 && (await pendingOf(p3)).status === 'DONE');

  // ─── a stopped plan is never started again by an old payment ───
  await db.collection('milk_plans').doc(D.uid).update({ status: 'CANCELLED' });
  await db.collection('pending_payments').doc(p3).update({ status: 'PENDING' }); // as if only the app had finished it
  r = await notice(p3);
  check('late notice does not restart a stopped plan', r.status === 200 && (await planOf(D)).status === 'CANCELLED', JSON.stringify(r.body));

  // ─── a running plan is not replaced ───
  const p4 = 'gd_wallet_topup_0004';
  await create(A, p4, 100, planWith(2));
  pay(p4, A, 100);
  r = await notice(p4);
  check('a running plan stays as it was', r.status === 200 && (await planOf(A)).lines[0].litres === 1 && (await walletOf(A)) === 173, JSON.stringify(r.body));

  // ─── the money that arrives is not enough ───
  const E = await customer('9000000914', 'Topup Esha');
  const p5 = 'gd_wallet_topup_0005';
  await create(E, p5, 10, planWith(1));
  pay(p5, E, 10);
  r = await notice(p5);
  const tick = (await db.collection('supportTickets').doc(`tick_pay_${p5}`).get()).data();
  check('too little: no plan, money kept', r.status === 200 && !(await planOf(E)) && (await walletOf(E)) === 10, JSON.stringify(r.body));
  check('too little: a help request tells the admin', tick?.status === 'OPEN' && /in the wallet/.test(tick.message) && /milk plan/.test(tick.message), tick?.message);
  r = await appReturns(E, p5);
  check('too little: the app is told why', r.body.success === true && r.body.planSaved === false && /Recharge first/.test(r.body.planError || ''), JSON.stringify(r.body));

  // ─── a bad plan is refused before any money ───
  const last = fs.readFileSync(LAST_ORDER, 'utf8');
  r = await create(E, 'gd_wallet_topup_0006', 73, planWith(1, { address: 'short' }));
  check('short address refused before payment', r.status === 400 && /address/i.test(r.body.error || ''), r.body.error);
  r = await create(E, 'gd_wallet_topup_0007', 73, planWith(1, { pin: { lat: 18.5204, lng: 73.8567 } }));
  check('far-away pin refused before payment', r.status === 400, r.body.error);
  check('…nothing saved and nothing sent to Cashfree', !(await pendingOf('gd_wallet_topup_0006')) && !(await pendingOf('gd_wallet_topup_0007')) && fs.readFileSync(LAST_ORDER, 'utf8') === last);

  // ─── a plain top-up is unchanged ───
  const F = await customer('9000000915', 'Plain Farah');
  const p8 = 'gd_wallet_topup_0008';
  await create(F, p8, 200);
  pay(p8, F, 200);
  r = await appReturns(F, p8);
  check('plain top-up: same answer as before', r.status === 200 && r.body.newBalance === 200 && !('planSaved' in r.body) && !('planPending' in r.body), JSON.stringify(r.body));
  r = await notice(p8);
  check('plain top-up: notice marks it done, no plan', r.status === 200 && (await pendingOf(p8)).status === 'DONE' && !(await planOf(F)));

  // ─── another account cannot finish this customer's payment ───
  const G = await customer('9000000916', 'Topup Gauri');
  const p9 = 'gd_wallet_topup_0009';
  await create(G, p9, 73, planWith(1));
  pay(p9, G, 73);
  r = await appReturns(F, p9);
  check('another account is refused', r.status === 400 && !(await planOf(F)) && !(await planOf(G)), JSON.stringify(r.body));
  r = await notice(p9);
  check('the right customer still gets the plan', r.status === 200 && (await planOf(G))?.status === 'ACTIVE' && (await walletOf(G)) === 73);

  // ─── a plan in the wallet's reach is saved directly, as before ───
  r = await save(F, planWith(1));
  check('enough in the wallet: saved at once, no payment', r.status === 200 && r.body.success === true && (await planOf(F)).status === 'ACTIVE', JSON.stringify(r.body));

  console.log(`\n${results.filter(Boolean).length} of ${results.length} passed`);
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
