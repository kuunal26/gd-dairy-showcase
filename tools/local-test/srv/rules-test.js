const { createRequire } = require('module');
const { generateKeyPairSync } = require('crypto');
const root = createRequire('/path/to/repo/package.json');
const { initializeApp } = root('firebase/app');
const A = root('firebase/auth');
const F = root('firebase/firestore');
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
Object.assign(process.env, {
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8086', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: 'demo-preview', client_email: 't@demo-preview.iam.gserviceaccount.com', private_key: privateKey }),
  CASHFREE_APP_ID: 'x', CASHFREE_SECRET_KEY: 'x', FAST2SMS_API_KEY: 'x', FAST2SMS_OTP_ID: 'x', SESSION_HMAC_SECRET: 'x',
});
// A movable clock, so cutoffs and opening hours can be tested at any time of day (IST).
const RealDate = Date;
let offset = 0;
global.Date = class extends RealDate {
  constructor(...a) { a.length ? super(...a) : super(RealDate.now() + offset); }
  static now() { return RealDate.now() + offset; }
};
const at = (s) => (offset = RealDate.parse(s + '+05:30') - RealDate.now());
const realFetch = global.fetch;
global.fetch = async (url, opts) => String(url).includes('fast2sms.com') ? { ok: true, json: async () => ({ return: true }) } : realFetch(url, opts);

// These checks are about INSTANT delivery (15 minutes, opening hours), which is paused in production (INSTANT_DELIVERY = false
// in rules.ts): switch it on here so the instant code keeps being tested. The paused behaviour is in round-orders-test.js.
require('./api/_rules').INSTANT_DELIVERY = true;
const wallet = require('./api/wallet-action');
const ops = require('./api/ops');
const verifyOtp = require('./api/verify-otp');
const { getFirebaseAdmin } = require('./api/_firebaseAdmin');

// Sign-in checks always use the real clock.
// Several calls may use it at once: the pretend clock comes back only when the last one is finished.
let realUsers = 0, keptOffset = 0;
const onRealClock = async (fn) => {
  if (realUsers++ === 0) { keptOffset = offset; offset = 0; }
  try { return await fn(); } finally { if (--realUsers === 0) offset = keptOffset; }
};
async function call(handler, body, token) {
  let status = 200, data;
  const res = { setHeader() {}, status(c) { status = c; return this; }, json(d) { data = d; return this; }, end() { return this; } };
  await handler({ method: 'POST', headers: { origin: 'https://gddairy.in', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body }, res);
  return { status, ...data };
}
let n = 0;
function client() {
  const app = initializeApp({ apiKey: 'x', projectId: 'demo-preview', authDomain: 'demo-preview.invalid' }, 'c' + n++);
  const auth = A.initializeAuth(app, { persistence: A.inMemoryPersistence });
  A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = F.getFirestore(app);
  F.connectFirestoreEmulator(db, '127.0.0.1', 8086);
  return { auth, db };
}
let bad = 0, total = 0;
const check = (label, ok, extra) => { total++; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', label, ok ? '' : JSON.stringify(extra)?.slice(0, 220)); };
const code = async (fn) => { try { await fn(); return 'ok'; } catch (e) { return e.code || e.message; } };

(async () => {
  F.setLogLevel('silent');
  const { adminDb: db, adminAuth } = getFirebaseAdmin();
  for (const name of ['verifyIdToken', 'revokeRefreshTokens']) {
    const original = adminAuth[name].bind(adminAuth);
    adminAuth[name] = (...a) => onRealClock(() => original(...a));
  }
  for (const c of ['users', 'orders', 'order_secrets', 'counters', 'rate_limits', 'milk_plans', 'plan_deliveries', 'rider_earnings', 'wallet_transactions', 'staff_roles', 'staff_credentials', 'admin_credits'])
    for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  const stamp = String(RealDate.now()).slice(-9);

  const customer = async (phone, balance) => {
    const otp = await call(verifyOtp, { phone, code: '123456' });
    const c = client(); await A.signInWithCustomToken(c.auth, otp.firebaseCustomToken);
    c.uid = c.auth.currentUser.uid; c.token = () => onRealClock(() => c.auth.currentUser.getIdToken());
    await db.collection('users').doc(c.uid).update({ walletBalance: balance, name: 'Cust ' + phone.slice(-4) });
    return c;
  };
  const staff = async (role, id, phone) => {
    const c = client(); const email = `${phone}@staff.gddairy.in`;
    await A.createUserWithEmailAndPassword(c.auth, email, 'local-test-only-1');
    const uid = c.auth.currentUser.uid;
    await db.collection('staff_roles').doc(uid).set({ authUid: uid, staffDocId: id, role, isActive: true });
    await db.collection('staff_credentials').doc(id).set({ id, role, name: 'Staff ' + id, phone });
    c.token = () => onRealClock(() => c.auth.currentUser.getIdToken()); c.id = id; return c;
  };
  const adminClient = client();
  const adminEmail = 'owner@example.com';
  let au; try { au = await adminAuth.getUserByEmail(adminEmail); } catch { au = await adminAuth.createUser({ email: adminEmail, password: 'local-test-only-1', emailVerified: true }); }
  await adminAuth.updateUser(au.uid, { password: 'local-test-only-1', emailVerified: true });
  await A.signInWithEmailAndPassword(adminClient.auth, adminEmail, 'local-test-only-1');
  const admin = () => onRealClock(() => adminClient.auth.currentUser.getIdToken());

  const c1 = await customer('9' + stamp, 1000);
  const c2 = await customer('8' + stamp, 100);
  const rider = await staff('RIDER', 'r1', '7' + stamp);
  const rider2 = await staff('RIDER', 'r2', '6' + stamp);
  const wh = await staff('WAREHOUSE', 'w1', '95' + stamp.slice(1));
  at('2026-12-02T10:00:00');
  const bal = async (c) => (await db.collection('users').doc(c.uid).get()).data().walletBalance;
  const coins = async (c) => (await db.collection('users').doc(c.uid).get()).data().coins || 0;
  const op = async (who, action, body = {}) => call(ops, { action, ...body }, await who.token());
  const adminOp = async (action, body = {}) => call(ops, { action, ...body }, await admin());

  const near = { lat: 17.69, lng: 74.01 }, far = { lat: 17.75, lng: 74.01 };
  const photo = 'data:image/jpeg;base64,' + 'A'.repeat(200);
  let rid = 1700000000000000;
  const order = async (c, items, extra = {}) => call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'WALLET', requestId: String(rid++), address: 'Flat 1, Test Society, Satara', pin: near, items, ...extra }, await c.token());
  const milk = (q) => [{ productId: '0', unit: '1 Litre', quantity: q }];

  console.log('— instant orders');
  let r = await order(c1, [{ productId: '6', unit: '200 mL', quantity: 1 }]);
  check('below ₹50 refused', r.status === 400 && /minimum/.test(r.error), r);
  r = await order(c1, milk(1));
  check('₹73 + ₹20 fee = ₹93', r.success && (await bal(c1)) === 907, r);
  const first = r.orderId;
  r = await order(c1, milk(3));
  check('₹219: delivery free', r.success && (await bal(c1)) === 688, r);
  const second = r.orderId;
  r = await order(c1, milk(1), { pin: far });
  check('outside 4 km refused', r.status === 400 && /4 km/.test(r.error), r);
  r = await order(c1, milk(1), { pin: null });
  check('no map pin refused', r.status === 400 && /location/.test(r.error), r);
  for (const [t, open] of [['2026-12-02T07:30:00', false], ['2026-12-02T18:00:00', false], ['2026-12-02T20:30:00', false], ['2026-12-02T19:45:00', true]]) {
    at(t);
    r = await order(c1, milk(1));
    check(`${t.slice(11, 16)} store ${open ? 'open' : 'closed'}`, r.success === open, r);
  }
  at('2026-12-02T10:00:00');

  console.log('— cancel');
  const before = await bal(c1);
  r = await op(c1, 'CANCEL_ORDER', { orderId: first });
  check('cancel refunds in full', r.success && (await bal(c1)) === before + 93, r);
  r = await op(c1, 'CANCEL_ORDER', { orderId: first });
  check('cancel twice refunds once', r.success && (await bal(c1)) === before + 93, r);
  r = await op(c2, 'CANCEL_ORDER', { orderId: second });
  check("cannot cancel another person's order", !r.success, r);
  check('warehouse cannot pack a cancelled order', (await code(() => F.updateDoc(F.doc(wh.db, 'orders', first), { orderStatus: 'PACKED', status: 'x', packed: true }))) === 'permission-denied');
  const pack = await code(() => F.updateDoc(F.doc(wh.db, 'orders', second), { orderStatus: 'PACKED', status: 'Order packed', packed: true, packedAt: new Date().toISOString() }));
  check('warehouse can pack a server order (rules)', pack === 'ok', pack);
  r = await op(c1, 'CANCEL_ORDER', { orderId: second });
  check('packed order cannot be cancelled', !r.success, r);

  console.log('— instant delivery');
  const accept = await code(() => F.updateDoc(F.doc(rider.db, 'orders', second), { orderStatus: 'OUT_FOR_DELIVERY', status: 'Out', assignedRiderId: 'r1', assignedRiderName: 'R', acceptedAt: new Date().toISOString() }));
  check('rider can accept (rules)', accept === 'ok', accept);
  check('rider cannot mark delivered without the server', (await code(() => F.updateDoc(F.doc(rider.db, 'orders', second), { orderStatus: 'DELIVERED', status: 'x' }))) === 'permission-denied');
  r = await op(rider, 'COMPLETE_ORDER', { orderId: second, code: '0000' });
  check('wrong code refused', !r.success, r);
  r = await op(rider2, 'COMPLETE_ORDER', { orderId: second, code: '0000' });
  check('another rider refused', !r.success && /another rider/.test(r.error), r);
  const otp = (await db.collection('order_secrets').doc(second).get()).data().code;
  r = await op(rider, 'COMPLETE_ORDER', { orderId: second, code: otp });
  await op(rider, 'COMPLETE_ORDER', { orderId: second, code: otp });
  check('right code delivers, 219 coins, ₹20 once', r.success && (await coins(c1)) === 219 && (await db.collection('rider_earnings').where('riderId', '==', 'r1').get()).docs.reduce((s, d) => s + d.data().amount, 0) === 20, r);
  r = await order(c1, milk(1));
  const third = r.orderId;
  await db.collection('orders').doc(third).update({ orderStatus: 'OUT_FOR_DELIVERY', packed: true, assignedRiderId: 'r1' });
  const b3 = await bal(c1);
  r = await op(rider, 'FAIL_ORDER', { orderId: third, fault: 'DAIRY', reason: 'Pouch leaked', photo });
  check('dairy fault refunds', r.success && r.refund === 93 && (await bal(c1)) === b3 + 93, r);

  console.log('— milk plans');
  const plan = (litres, extra = {}) => ({ plan: { lines: [{ slot: 'MORNING', productId: '0', litres }], schedule: 'DAILY', address: 'Flat 1, Test Society, Satara', pin: near, ...extra } });
  const c2Money = await bal(c2);
  await db.collection('users').doc(c2.uid).update({ walletBalance: 72 });
  r = await op(c2, 'SAVE_PLAN', plan(1));
  check('start needs 1 day in wallet: ₹72 is not enough for ₹73', !r.success && /needs ₹73 \(1 day\)/.test(r.error), r);
  await db.collection('users').doc(c2.uid).update({ walletBalance: 73 });
  r = await op(c2, 'SAVE_PLAN', plan(1));
  check('exactly 1 day in wallet starts the plan', r.success, r);
  await db.collection('milk_plans').doc(c2.uid).delete();
  await db.collection('users').doc(c2.uid).update({ walletBalance: c2Money });
  r = await op(c1, 'SAVE_PLAN', { plan: { ...plan(1).plan, lines: [{ slot: 'MORNING', productId: '4', litres: 1 }] } });
  check('only milk allowed', !r.success, r);
  r = await op(c1, 'SAVE_PLAN', plan(1, { pin: far }));
  check('plan outside area refused', !r.success, r);
  r = await op(c1, 'SAVE_PLAN', { plan: { ...plan(1).plan, lines: [{ slot: 'MORNING', productId: '0', litres: 1.5 }, { slot: 'EVENING', productId: '1', litres: 1 }] } });
  check('morning + evening plan saved, starts next open day', r.success && r.startDate === '2026-12-02' && r.waitingForRider, r);
  at('2026-12-02T22:00:00');
  await op(rider, 'SYNC_DAY');
  const count = async () => (await db.collection('plan_deliveries').get()).size;
  check('no deliveries before a rider is assigned', (await count()) === 0, await count());
  r = await op(c1, 'ASSIGN_RIDER', { customerId: c1.uid, riderId: 'r1' });
  check('customer cannot assign riders', !r.success, r);
  at('2026-12-02T10:00:00');
  r = await adminOp('ASSIGN_RIDER', { customerId: c1.uid, riderId: 'r1' });
  check('admin assigns rider', r.success, r);
  at('2026-12-02T14:00:00');
  await op(rider, 'SYNC_DAY');
  let docs = (await db.collection('plan_deliveries').get()).docs.map((d) => d.id.split('_').slice(0, 2).join(' '));
  check('no delivery for today morning (saved after its cutoff)', !docs.includes('2026-12-02 MORNING'), docs);
  at('2026-12-02T15:30:00');
  await op(rider, 'SYNC_DAY');
  await op(rider, 'SYNC_DAY');
  docs = (await db.collection('plan_deliveries').get()).docs.map((d) => d.data());
  check('today evening delivery created once', docs.length === 1 && docs[0].slot === 'EVENING' && docs[0].amount === 85, docs);
  at('2026-12-02T21:30:00');
  await op(rider, 'SYNC_DAY');
  const morning = (await db.collection('plan_deliveries').doc(`2026-12-03_MORNING_${c1.uid}`).get()).data();
  check('tomorrow morning created after 9 PM: 1.5 L = ₹110', morning && morning.amount === 110 && morning.status === 'PENDING', morning);
  r = await op(c1, 'SET_PLAN_STATUS', { status: 'PAUSED' });
  check('pausing after cutoff keeps the locked delivery', r.success && (await db.collection('plan_deliveries').doc(`2026-12-03_MORNING_${c1.uid}`).get()).data().status === 'PENDING', r);
  await op(c1, 'SET_PLAN_STATUS', { status: 'ACTIVE' });

  at('2026-12-03T07:00:00');
  const mid = `2026-12-03_MORNING_${c1.uid}`;
  r = await op(rider2, 'COMPLETE_DELIVERY', { deliveryId: mid, outcome: 'DELIVERED', photo });
  check('another rider cannot complete the stop', !r.success, r);
  r = await op(rider, 'COMPLETE_DELIVERY', { deliveryId: mid, outcome: 'DELIVERED' });
  check('photo required', !r.success && /photo/.test(r.error), r);
  const b4 = await bal(c1), k4 = await coins(c1);
  r = await op(rider, 'COMPLETE_DELIVERY', { deliveryId: mid, outcome: 'DELIVERED', photo });
  await op(rider, 'COMPLETE_DELIVERY', { deliveryId: mid, outcome: 'DELIVERED', photo });
  check('delivery charges ₹110 once, +110 coins', r.success && (await bal(c1)) === b4 - 110 && (await coins(c1)) === k4 + 110, r);
  const pay = (await db.collection('rider_earnings').doc(`plan_${mid}`).get()).data();
  check('rider earns ₹5 per litre (₹7.50)', pay?.amount === 7.5, pay);

  at('2026-12-03T08:30:00');
  r = await call(ops, { action: 'STORE_STATUS' }, await c1.token());
  check('8:30 opens once the morning round is done', r.open === true, r);

  const outcome = async (date, result, extra) => {
    const id = `${date}_MORNING_${c1.uid}`;
    const b = await bal(c1);
    const res = await op(rider, 'COMPLETE_DELIVERY', { deliveryId: id, outcome: result, photo, reason: 'test reason', ...extra });
    return { res, charged: b - (await bal(c1)) };
  };
  at('2026-12-03T21:30:00'); await op(rider, 'SYNC_DAY'); at('2026-12-04T07:00:00');
  r = await call(ops, { action: 'STORE_STATUS' }, await c1.token());
  at('2026-12-04T08:30:00');
  r = await call(ops, { action: 'STORE_STATUS' }, await c1.token());
  check('8:30 stays closed while a morning stop is pending', r.open === false, r);
  let x = await outcome('2026-12-04', 'FAILED_CUSTOMER');
  check('customer-side failure is charged', x.res.success && x.charged === 110, x);
  at('2026-12-04T21:30:00'); await op(rider, 'SYNC_DAY'); at('2026-12-05T07:00:00');
  x = await outcome('2026-12-05', 'FAILED_DAIRY');
  check('dairy-side failure is not charged', x.res.success && x.charged === 0, x);

  at('2026-12-05T10:00:00');
  r = await op(c1, 'PAUSE_PLAN', { from: '2026-12-07', to: '2026-12-08' });
  check('holiday pause saved', r.success, r);
  at('2026-12-06T21:30:00'); await op(rider, 'SYNC_DAY');
  check('no delivery on a holiday', !(await db.collection('plan_deliveries').doc(`2026-12-07_MORNING_${c1.uid}`).get()).exists);

  at('2026-12-09T21:30:00');
  await db.collection('users').doc(c1.uid).update({ walletBalance: 120 });
  await op(rider, 'SYNC_DAY');
  const tm = (await db.collection('plan_deliveries').doc(`2026-12-10_MORNING_${c1.uid}`).get()).data();
  check('morning stop funded', tm?.status === 'PENDING', tm);
  at('2026-12-10T10:00:00');
  r = await order(c1, milk(1));
  check('instant order cannot spend money set aside for milk', !r.success && /set aside/.test(r.error), r);
  await db.collection('users').doc(c1.uid).update({ walletBalance: 20 });
  at('2026-12-10T21:30:00'); await op(rider, 'SYNC_DAY');
  const low = (await db.collection('plan_deliveries').doc(`2026-12-11_MORNING_${c1.uid}`).get()).data();
  check('low wallet: delivery skipped', low?.status === 'SKIPPED_LOW_BALANCE', low);
  await db.collection('users').doc(c1.uid).update({ walletBalance: 500 });
  await op(rider, 'SYNC_DAY');
  check('recharge before delivery revives it', (await db.collection('plan_deliveries').doc(`2026-12-11_MORNING_${c1.uid}`).get()).data().status === 'PENDING');

  console.log('— alternate days and weekdays');
  const R = require('./api/_rules');
  const days = (s) => ['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08'].filter((d) => R.scheduleIncludes(s, '2026-12-04', d)).map((d) => d.slice(8)).join(',');
  check('alternate days', days('ALTERNATE_DAYS') === '04,06,08', days('ALTERNATE_DAYS'));
  check('weekdays', days('WEEKDAYS') === '04,07,08', days('WEEKDAYS'));

  console.log('— coins and admin credit');
  await db.collection('users').doc(c2.uid).update({ coins: 499, walletBalance: 10 });
  r = await op(c2, 'REDEEM_COINS');
  check('under 500 coins refused', !r.success, r);
  await db.collection('users').doc(c2.uid).update({ coins: 650 });
  r = await op(c2, 'REDEEM_COINS');
  check('650 coins -> ₹6, 50 left', r.success && r.rupees === 6 && (await bal(c2)) === 16 && (await coins(c2)) === 50, r);
  r = await op(c2, 'CREDIT_CUSTOMER', { phone: '8' + stamp, amount: 500, reason: 'me', requestId: '1700000000000999' });
  check('customer cannot credit themselves', !r.success && (await bal(c2)) === 16, r);
  const credit = { phone: '8' + stamp, amount: 50, reason: 'Leaked pouch', requestId: '1700000000000123' };
  await adminOp('CREDIT_CUSTOMER', credit); r = await adminOp('CREDIT_CUSTOMER', credit);
  check('admin credit applied once', r.success && (await bal(c2)) === 66, r);

  console.log('— rules');
  const denied = async (label, fn) => check(label, (await code(fn)) === 'permission-denied', await code(fn));
  const allowed = async (label, fn) => { const res = await code(fn); check(label, res === 'ok', res); };
  await allowed('customer reads own plan', () => F.getDoc(F.doc(c1.db, 'milk_plans', c1.uid)));
  await allowed('customer with no plan can listen', () => F.getDoc(F.doc(c2.db, 'milk_plans', c2.uid)));
  await denied("customer cannot read another's plan", () => F.getDoc(F.doc(c2.db, 'milk_plans', c1.uid)));
  await denied('customer cannot write a plan', () => F.setDoc(F.doc(c1.db, 'milk_plans', c1.uid), { riderId: 'r2' }, { merge: true }));
  await allowed('customer lists own deliveries', () => F.getDocs(F.query(F.collection(c1.db, 'plan_deliveries'), F.where('customerId', '==', c1.uid))));
  await denied('customer cannot change a delivery', () => F.updateDoc(F.doc(c1.db, 'plan_deliveries', mid), { charged: 0 }));
  await denied('customer cannot write coins', () => F.updateDoc(F.doc(c1.db, 'users', c1.uid), { coins: 99999 }));
  await db.collection('users').doc(c1.uid).update({ fcmTokens: ['t'.repeat(30)] });
  await allowed('customer with a push token can still change address', () => F.updateDoc(F.doc(c1.db, 'users', c1.uid), { address: { formatted: 'New address, Satara', society: 'x', city: 'Satara', pincode: '415001' }, updatedAt: new Date().toISOString() }));
  await allowed("rider lists today's stops", () => F.getDocs(F.query(F.collection(rider.db, 'plan_deliveries'), F.where('riderId', '==', 'r1'), F.where('date', '==', '2026-12-11'))));
  await denied("rider cannot list another rider's stops", () => F.getDocs(F.query(F.collection(rider2.db, 'plan_deliveries'), F.where('riderId', '==', 'r1'))));
  await allowed('rider reads own earnings', () => F.getDocs(F.query(F.collection(rider.db, 'rider_earnings'), F.where('riderId', '==', 'r1'))));
  await denied('rider cannot write earnings', () => F.setDoc(F.doc(rider.db, 'rider_earnings', 'x'), { riderId: 'r1', amount: 999 }));
  await allowed("warehouse sees today's milk", () => F.getDocs(F.query(F.collection(wh.db, 'plan_deliveries'), F.where('date', '==', '2026-12-11'))));
  await allowed('admin lists plans', () => F.getDocs(F.collection(adminClient.db, 'milk_plans')));
  await allowed('admin lists rider pay', () => F.getDocs(F.query(F.collection(adminClient.db, 'rider_earnings'), F.where('date', '>=', '2026-12-01'))));


  console.log('— order privacy, doorstep code, order numbers (batch 2)');
  at('2026-12-12T11:00:00');
  await db.collection('users').doc(c1.uid).update({ walletBalance: 100000 });
  const place = async () => { const x = await order(c1, milk(1)); if (!x.success) throw new Error('order failed ' + JSON.stringify(x)); return x.orderId; };
  const oA = await place(), oB = await place(), oC = await place(), oD = await place();
  const docA = (await db.collection('orders').doc(oA).get()).data();
  check('new order has no otpCode field', !('otpCode' in docA), Object.keys(docA));
  const secA = (await db.collection('order_secrets').doc(oA).get()).data();
  check('doorstep code is in order_secrets (4 digits, for this customer)', /^\d{4}$/.test(secA.code) && secA.customerId === c1.uid && secA.orderId === oA, secA);
  const numbers = [];
  for (const id of [oA, oB, oC, oD]) numbers.push((await db.collection('orders').doc(id).get()).data().orderNumber);
  const nn = numbers.map((x) => Number(x.replace('GD-ORD-', '')));
  check('order numbers count up by one', numbers.every((x) => /^GD-ORD-\d{5,}$/.test(x)) && nn.every((v, i) => i === 0 || v === nn[i - 1] + 1), numbers);
  const tok1 = await c1.token(); // signed in before, so no sign-in switches the pretend clock off while the five orders run
  const par = await Promise.all([1, 2, 3, 4, 5].map(() => call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'WALLET', requestId: String(rid++), address: 'Flat 1, Test Society, Satara', pin: near, items: milk(1) }, tok1)));
  const parNums = [];
  for (const x of par) parNums.push((await db.collection('orders').doc(x.orderId).get()).data().orderNumber);
  check('five simultaneous orders get five different numbers', par.every((x) => x.success) && new Set(parNums).size === 5, parNums);
  const lastCounter = (await db.collection('counters').doc('orders').get()).data().last;
  check('counter equals the highest number given', lastCounter === Math.max(...parNums.map((x) => Number(x.replace('GD-ORD-', '')))), lastCounter);

  const iso = () => new Date().toISOString();
  for (const id of [oB, oC, oD]) {
    const pk = await code(() => F.updateDoc(F.doc(wh.db, 'orders', id), { orderStatus: 'PACKED', status: 'Order packed', packed: true, packedAt: iso() }));
    check('warehouse packs ' + id.slice(-4), pk === 'ok', pk);
  }
  await db.collection('orders').doc(oC).update({ assignedRiderId: 'r2' });
  await db.collection('orders').doc(oD).update({ assignedRiderId: 'r1', orderStatus: 'OUT_FOR_DELIVERY' });
  // oA PREPARING; oB PACKED, nobody; oC PACKED for r2; oD on the way with r1

  await allowed('rider sees a packed order nobody has taken', () => F.getDoc(F.doc(rider.db, 'orders', oB)));
  await allowed('rider sees their own order on the way', () => F.getDoc(F.doc(rider.db, 'orders', oD)));
  await denied('rider cannot see an order still being prepared', () => F.getDoc(F.doc(rider.db, 'orders', oA)));
  await denied("rider cannot see another rider's packed order", () => F.getDoc(F.doc(rider.db, 'orders', oC)));
  await denied("rider cannot see another rider's order on the way", () => F.getDoc(F.doc(rider2.db, 'orders', oD)));
  const q = (db_, ...c) => F.getDocs(F.query(F.collection(db_, 'orders'), ...c));
  const openList = await q(rider.db, F.where('orderStatus', '==', 'PACKED'), F.where('assignedRiderId', '==', null));
  check("rider's list of unclaimed packed orders works and holds only those", openList.docs.every((d) => d.data().orderStatus === 'PACKED' && d.data().assignedRiderId === null) && openList.docs.some((d) => d.id === oB) && !openList.docs.some((d) => d.id === oC), openList.docs.map((d) => d.id));
  const mine = await q(rider.db, F.where('orderStatus', '==', 'OUT_FOR_DELIVERY'), F.where('assignedRiderId', '==', 'r1'));
  check("rider's list of their own orders works", mine.docs.some((d) => d.id === oD), mine.docs.map((d) => d.id));
  await allowed("rider's packed-for-me list works", () => q(rider.db, F.where('orderStatus', '==', 'PACKED'), F.where('assignedRiderId', '==', 'r1')));
  await denied('rider cannot list every order', () => F.getDocs(F.collection(rider.db, 'orders')));
  await denied('rider cannot use the old "latest 100" list', () => q(rider.db, F.orderBy('createdAt', 'desc'), F.limit(100)));
  await denied('rider cannot list all packed orders (some are for others)', () => q(rider.db, F.where('orderStatus', '==', 'PACKED')));
  await denied("rider cannot list another rider's orders", () => q(rider.db, F.where('assignedRiderId', '==', 'r2')));
  await allowed('warehouse still lists the latest orders', () => q(wh.db, F.orderBy('createdAt', 'desc'), F.limit(100)));
  await allowed('warehouse reads an order being prepared', () => F.getDoc(F.doc(wh.db, 'orders', oA)));
  await allowed('customer lists their own orders', () => q(c1.db, F.where('customerId', '==', c1.uid)));
  await denied("customer cannot read another customer's order", () => F.getDoc(F.doc(c2.db, 'orders', oA)));
  await allowed('admin lists every order', () => F.getDocs(F.collection(adminClient.db, 'orders')));

  await allowed('customer reads their own doorstep code', () => F.getDoc(F.doc(c1.db, 'order_secrets', oA)));
  await allowed('customer lists their own doorstep codes', () => F.getDocs(F.query(F.collection(c1.db, 'order_secrets'), F.where('customerId', '==', c1.uid))));
  await denied("another customer cannot read the code", () => F.getDoc(F.doc(c2.db, 'order_secrets', oA)));
  await denied('rider cannot read the code', () => F.getDoc(F.doc(rider.db, 'order_secrets', oD)));
  await denied('rider cannot list the codes', () => F.getDocs(F.collection(rider.db, 'order_secrets')));
  await denied('warehouse cannot read the code', () => F.getDoc(F.doc(wh.db, 'order_secrets', oA)));
  await denied("customer cannot list everyone's codes", () => F.getDocs(F.collection(c1.db, 'order_secrets')));
  await allowed('admin can read a code', () => F.getDoc(F.doc(adminClient.db, 'order_secrets', oA)));
  await denied('customer cannot change a code', () => F.updateDoc(F.doc(c1.db, 'order_secrets', oA), { code: '0000' }));
  await denied('customer cannot create a code', () => F.setDoc(F.doc(c1.db, 'order_secrets', 'mine'), { orderId: 'x', customerId: c1.uid, code: '1111' }));
  await denied('admin cannot change a code from the app', () => F.updateDoc(F.doc(adminClient.db, 'order_secrets', oA), { code: '0000' }));
  await denied('rider cannot delete a code', () => F.deleteDoc(F.doc(rider.db, 'order_secrets', oD)));
  await denied('nobody can touch the order counter from the app', () => F.setDoc(F.doc(adminClient.db, 'counters', 'orders'), { last: 1 }));
  await denied('nobody can touch rate limits from the app', () => F.setDoc(F.doc(adminClient.db, 'rate_limits', 'x'), { count: 0 }));

  const takes = await code(() => F.updateDoc(F.doc(rider.db, 'orders', oB), { orderStatus: 'OUT_FOR_DELIVERY', status: 'Out', assignedRiderId: 'r1', assignedRiderName: 'R', acceptedAt: iso() }));
  check('rider takes an unclaimed packed order', takes === 'ok', takes);
  await denied("rider cannot take another rider's packed order", () => F.updateDoc(F.doc(rider.db, 'orders', oC), { orderStatus: 'OUT_FOR_DELIVERY', status: 'Out', assignedRiderId: 'r1' }));
  await denied("rider cannot change another rider's order", () => F.updateDoc(F.doc(rider2.db, 'orders', oD), { status: 'hacked' }));
  await denied('rider cannot change an order still being prepared', () => F.updateDoc(F.doc(rider.db, 'orders', oA), { orderStatus: 'PACKED', status: 'x', assignedRiderId: 'r1' }));
  await denied('rider cannot hand an order to someone else', () => F.updateDoc(F.doc(rider.db, 'orders', oD), { assignedRiderId: 'r2' }));
  await denied('rider cannot add a doorstep code to an order', () => F.updateDoc(F.doc(rider.db, 'orders', oD), { otpCode: '1234' }));
  await denied('rider cannot add a verified code to an order', () => F.updateDoc(F.doc(rider.db, 'orders', oD), { deliveryCodeVerified: '1234' }));
  await allowed("rider can still update their own order's status text", () => F.updateDoc(F.doc(rider.db, 'orders', oD), { status: 'Out for Delivery · nearly there' }));
  await allowed('warehouse can still pack a prepared order', () => F.updateDoc(F.doc(wh.db, 'orders', oA), { orderStatus: 'PACKED', status: 'Order packed', packed: true, packedAt: iso() }));

  // An order placed before this change keeps its code inside the order. Staff cannot change or remove it there.
  const base = (await db.collection('orders').doc(oD).get()).data();
  const legacy = { ...base, id: 'ord_legacy_1', orderNumber: 'GD-ORD-4321', otpCode: '4321', orderStatus: 'OUT_FOR_DELIVERY', assignedRiderId: 'r1' };
  await db.collection('orders').doc('ord_legacy_1').set(legacy);
  await allowed('order with the old in-order code can still be updated for other reasons', () => F.updateDoc(F.doc(rider.db, 'orders', 'ord_legacy_1'), { status: 'Out for Delivery · almost there' }));
  await denied('rider cannot remove the old in-order code', () => F.updateDoc(F.doc(rider.db, 'orders', 'ord_legacy_1'), { otpCode: F.deleteField() }));
  await denied('rider cannot change the old in-order code', () => F.updateDoc(F.doc(rider.db, 'orders', 'ord_legacy_1'), { otpCode: '9999' }));
  r = await op(rider, 'COMPLETE_ORDER', { orderId: 'ord_legacy_1', code: '1111' });
  check('old order: wrong code refused', !r.success, r);
  r = await op(rider, 'COMPLETE_ORDER', { orderId: 'ord_legacy_1', code: '4321' });
  check('old order: right code delivers', r.success && (await db.collection('orders').doc('ord_legacy_1').get()).data().orderStatus === 'DELIVERED', r);

  const bare = { ...base, id: 'ord_nocode_1', orderNumber: 'GD-ORD-4322', orderStatus: 'OUT_FOR_DELIVERY', assignedRiderId: 'r1' };
  await db.collection('orders').doc('ord_nocode_1').set(bare);
  r = await op(rider, 'COMPLETE_ORDER', { orderId: 'ord_nocode_1', code: '' });
  check('an order with no code on file cannot be completed by a rider', !r.success && /no doorstep code/.test(r.error), r);
  r = await op(rider, 'COMPLETE_ORDER', { orderId: 'ord_nocode_1' });
  check('...even with no code sent at all', !r.success, r);
  r = await adminOp('COMPLETE_ORDER', { orderId: 'ord_nocode_1' });
  check('the admin can complete an order that has no code', r.success, r);

  r = await op(rider, 'COMPLETE_ORDER', { orderId: oD, code: '0000' === secA.code ? '1111' : '0000' });
  check('new order: wrong code refused', !r.success, r);
  const secD = (await db.collection('order_secrets').doc(oD).get()).data().code;
  r = await op(rider2, 'COMPLETE_ORDER', { orderId: oD, code: secD });
  check('new order: another rider cannot use the right code', !r.success && /another rider/.test(r.error), r);
  r = await op(rider, 'COMPLETE_ORDER', { orderId: oD, code: secD });
  const doneD = (await db.collection('orders').doc(oD).get()).data();
  check('new order: right code delivers and the code itself is not copied into the order', r.success && doneD.orderStatus === 'DELIVERED' && doneD.deliveryCodeVerified === 'VERIFIED' && !('otpCode' in doneD), doneD);

  // sells only what is for sale
  r = await call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'WALLET', requestId: String(rid++), address: 'Flat 1, Test Society, Satara', pin: near, items: [{ productId: '10', unit: '1 kg', quantity: 1 }] }, await c1.token());
  check('a coming-soon product is refused', !r.success && /no longer available/.test(r.error), r);
  r = await call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'WALLET', requestId: String(rid++), address: 'Flat 1, Test Society, Satara', pin: near, items: [{ productId: '13', unit: '1 kg', quantity: 1 }] }, await c1.token());
  check('a garden product is still sold', r.success, r);
  r = await order(c1, [{ productId: '0', unit: '1 Litre', quantity: '2' }]);
  check('a quantity sent as text is refused', !r.success, r);
  r = await order(c1, milk(1), { address: { a: 1 } });
  check('an address that is not text is refused', !r.success, r);

  // ─── the live price list (Products & prices in the admin panel) ───
  console.log('— live price list');
  await db.collection('catalog').doc('published').set({ version: 1, products: {} });
  await db.collection('catalog_history').doc('1').set({ version: 1, kind: 'PUBLISH', products: {} });
  await allowed('admin can read the price history', () => F.getDoc(F.doc(adminClient.db, 'catalog_history', '1')));
  await allowed('admin can list the price history', () => F.getDocs(F.query(F.collection(adminClient.db, 'catalog_history'), F.orderBy('version', 'desc'), F.limit(20))));
  await denied('customer cannot read the price history', () => F.getDoc(F.doc(c1.db, 'catalog_history', '1')));
  await denied('customer cannot list the price history', () => F.getDocs(F.collection(c1.db, 'catalog_history')));
  await denied('rider cannot read the price history', () => F.getDoc(F.doc(rider.db, 'catalog_history', '1')));
  await denied('warehouse cannot read the price history', () => F.getDoc(F.doc(wh.db, 'catalog_history', '1')));
  await denied('admin cannot write the price history from the app', () => F.setDoc(F.doc(adminClient.db, 'catalog_history', '2'), { version: 2 }));
  await denied('admin cannot change the price history from the app', () => F.updateDoc(F.doc(adminClient.db, 'catalog_history', '1'), { note: 'x' }));
  await denied('admin cannot delete the price history from the app', () => F.deleteDoc(F.doc(adminClient.db, 'catalog_history', '1')));
  await denied('nobody reads the published list from the app (it comes from the server address)', () => F.getDoc(F.doc(c1.db, 'catalog', 'published')));
  await denied('not even the admin reads the published list from the app', () => F.getDoc(F.doc(adminClient.db, 'catalog', 'published')));
  await denied('admin cannot write the published list from the app', () => F.setDoc(F.doc(adminClient.db, 'catalog', 'published'), { version: 2, products: {} }));
  await denied('customer cannot write the published list', () => F.setDoc(F.doc(c1.db, 'catalog', 'published'), { version: 2, products: {} }));
  r = await op(c1, 'PUBLISH_CATALOG', { baseVersion: 1, products: { 3: { available: true, packs: [{ qty: 100, unit: 'g', price: 99, available: true }] } } });
  check('a customer cannot publish a price list', !r.success && /administrator/i.test(r.error), r);
  r = await op(rider, 'PUBLISH_CATALOG', { baseVersion: 1, products: { 3: { available: true, packs: [{ qty: 100, unit: 'g', price: 99, available: true }] } } });
  check('a rider cannot publish a price list', !r.success, r);
  r = await adminOp('PUBLISH_CATALOG', { baseVersion: 1, products: { 3: { available: true, packs: [{ qty: 100, unit: 'g', price: 99, available: true }] } }, note: 'rules test' });
  check('the admin can publish through the server', r.success && r.version === 2 && (await db.collection('catalog_history').doc('2').get()).exists, r);
  await allowed('and then reads the new entry in the history', () => F.getDoc(F.doc(adminClient.db, 'catalog_history', '2')));

  console.log(bad ? `${bad} of ${total} FAILED` : `all ${total} passed`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
