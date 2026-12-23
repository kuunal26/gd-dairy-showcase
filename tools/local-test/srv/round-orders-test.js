// Instant delivery paused (INSTANT_DELIVERY = false): every product order goes out with the next milk round.
// Checks the round chosen at every hour, what the server stores, the database rules for the warehouse and the rider
// on such an order, and that switching instant delivery back on restores the old behaviour.
// Needs only the emulators, and srv/api from prep-e2e.sh (no local.js).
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
// A movable clock (IST), so the round can be tested at any time of day.
const RealDate = Date;
let offset = 0;
global.Date = class extends RealDate {
  constructor(...a) { a.length ? super(...a) : super(RealDate.now() + offset); }
  static now() { return RealDate.now() + offset; }
};
const at = (s) => (offset = RealDate.parse(s + '+05:30') - RealDate.now());
const realFetch = global.fetch;
global.fetch = async (url, opts) => String(url).includes('fast2sms.com') ? { ok: true, json: async () => ({ return: true }) } : realFetch(url, opts);

const R = require('./api/_rules');
R.INSTANT_DELIVERY = false; // this test is about the paused state, whichever way the switch is set
const wallet = require('./api/wallet-action');
const ops = require('./api/ops');
const verifyOtp = require('./api/verify-otp');
const { getFirebaseAdmin } = require('./api/_firebaseAdmin');

const onRealClock = async (fn) => { const keep = offset; offset = 0; try { return await fn(); } finally { offset = keep; } };
async function call(handler, body, token) {
  let status = 200, data;
  const res = { setHeader() {}, status(c) { status = c; return this; }, json(d) { data = d; return this; }, end() { return this; } };
  await handler({ method: 'POST', headers: { origin: 'https://gddairy.in', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body }, res);
  return { status, ...data };
}
let n = 0;
function client() {
  const app = initializeApp({ apiKey: 'x', projectId: 'demo-preview', authDomain: 'demo-preview.invalid' }, 'ro' + n++);
  const auth = A.initializeAuth(app, { persistence: A.inMemoryPersistence });
  A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = F.getFirestore(app);
  F.connectFirestoreEmulator(db, '127.0.0.1', 8086);
  return { auth, db };
}
let bad = 0, total = 0;
const check = (label, ok, extra) => { total++; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', label, ok ? '' : JSON.stringify(extra)?.slice(0, 260)); };
const code = async (fn) => { try { await fn(); return 'ok'; } catch (e) { return e.code || e.message; } };

(async () => {
  F.setLogLevel('silent');
  const { adminDb: db, adminAuth } = getFirebaseAdmin();
  for (const name of ['verifyIdToken', 'revokeRefreshTokens']) {
    const original = adminAuth[name].bind(adminAuth);
    adminAuth[name] = (...a) => onRealClock(() => original(...a));
  }
  for (const c of ['users', 'orders', 'order_secrets', 'counters', 'rate_limits', 'milk_plans', 'plan_deliveries', 'rider_earnings', 'wallet_transactions', 'staff_roles', 'staff_credentials'])
    for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  const stamp = String(RealDate.now()).slice(-9);

  console.log('— which round, at every hour');
  const round = (t) => { const r = R.nextRound(RealDate.parse(t + '+05:30')); return `${r.date} ${r.slot}`; };
  check('05:59 → this morning', round('2026-12-16T05:59') === '2026-12-16 MORNING', round('2026-12-16T05:59'));
  check('06:00 (the round starts) → this evening', round('2026-12-16T06:00') === '2026-12-16 EVENING');
  check('07:30 (during the morning round) → this evening', round('2026-12-16T07:30') === '2026-12-16 EVENING');
  check('12:00 → this evening', round('2026-12-16T12:00') === '2026-12-16 EVENING');
  check('17:29 → this evening', round('2026-12-16T17:29') === '2026-12-16 EVENING');
  check('17:30 (the evening round starts) → tomorrow morning', round('2026-12-16T17:30') === '2026-12-17 MORNING');
  check('19:00 (during the evening round) → tomorrow morning', round('2026-12-16T19:00') === '2026-12-17 MORNING');
  check('23:59 → tomorrow morning', round('2026-12-16T23:59') === '2026-12-17 MORNING');
  check('00:00 → this morning', round('2026-12-16T00:00') === '2026-12-16 MORNING');
  check('31 Dec night → 1 Jan', round('2026-12-31T20:00') === '2027-01-01 MORNING');
  check('28 Feb night (2027) → 1 March', round('2027-02-28T18:00') === '2027-03-01 MORNING');
  check('28 Feb night (leap year 2028) → 29 Feb', round('2028-02-28T18:00') === '2028-02-29 MORNING');
  check('the stored time reads back to the same round', (() => { const r = R.nextRound(RealDate.parse('2026-12-16T12:00+05:30')); const back = R.roundOf(R.roundStart(r)); return back && back.date === r.date && back.slot === r.slot && R.roundStart(r) === '2026-12-16T17:30:00+05:30'; })());
  check('anything else is not a round', R.roundOf('2026-12-16T09:00:00+05:30') === null && R.roundOf(undefined) === null && R.roundOf('soon') === null);
  check('the store is open at any hour while paused', [0, 3, 7, 8.5, 12, 18, 20.5, 23.9].every((h) => R.storeStatus(false, RealDate.parse('2026-12-16T00:00+05:30') + h * 3600000).open));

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
  const c1 = await customer('9' + stamp, 2000);
  const c2 = await customer('8' + stamp, 500);
  const rider = await staff('RIDER', 'r1', '7' + stamp);
  const rider2 = await staff('RIDER', 'r2', '6' + stamp);
  const wh = await staff('WAREHOUSE', 'w1', '95' + stamp.slice(1));
  const bal = async (c) => (await db.collection('users').doc(c.uid).get()).data().walletBalance;
  const op = async (who, action, body = {}) => call(ops, { action, ...body }, await who.token());
  const near = { lat: 17.69, lng: 74.01 };
  let rid = 1800000000000000;
  const order = async (c, items, extra = {}) => call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'WALLET', requestId: String(rid++), address: 'Flat 1, Test Society, Satara', pin: near, slot: 'Instant Delivery (15 Mins)', items, ...extra }, await c.token());
  const milk = (q) => [{ productId: '0', unit: '1 Litre', quantity: q }];
  const get = async (id) => (await db.collection('orders').doc(id).get()).data();

  console.log('— an order is taken at any hour and waits for its round');
  at('2026-12-16T10:00:00');
  let r = await order(c1, milk(1));
  let o = r.success && await get(r.orderId);
  check('wallet order at 10:00 is placed (₹73, free delivery with the round)', r.success && (await bal(c1)) === 1927, r);
  check('it is for this evening: 17:30 today, shown as a round', o && o.estimatedDeliveryTime === '2026-12-16T17:30:00+05:30' && o.deliveryType === 'SCHEDULED_ROUND' && /^Evening delivery 5:30–7:30 PM \(2026-12-16\)$/.test(o.slot), o);
  check('it is in the warehouse queue (PREPARING, not packed) with no 15-minute promise', o && o.orderStatus === 'PREPARING' && o.packed === false && o.status === 'Warehouse is preparing your order' && !('etaMinutes' in o), o);
  check('the rider will ring (code at the door), no delivery fee', o && o.deliveryAddress.deliveryPreference === 'RING_BELL' && o.deliveryFee === 0 && o.totalAmount === 73, o);
  const first = r.orderId;

  const times = [
    ['2026-12-16T05:00:00', '2026-12-16T06:00:00+05:30', 'before the morning round'],
    ['2026-12-16T07:30:00', '2026-12-16T17:30:00+05:30', 'during the morning round (was closed)'],
    ['2026-12-16T17:29:00', '2026-12-16T17:30:00+05:30', 'one minute before the evening round'],
    ['2026-12-16T18:00:00', '2026-12-17T06:00:00+05:30', 'during the evening round (was closed)'],
    ['2026-12-16T20:30:00', '2026-12-17T06:00:00+05:30', 'after 8 PM (was closed)'],
    ['2026-12-16T23:50:00', '2026-12-17T06:00:00+05:30', 'late at night'],
  ];
  for (const [t, want, label] of times) {
    at(t);
    r = await order(c1, milk(3));
    o = r.success && await get(r.orderId);
    check(`${t.slice(11, 16)} ${label} → ${want.slice(0, 16)}`, r.success && o.estimatedDeliveryTime === want, r);
  }
  at('2026-12-16T10:00:00');
  r = await order(c1, [{ productId: '0', unit: '1 Litre', quantity: 1 }, { productId: '1', unit: '1 Litre', quantity: 1 }]);
  o = r.success && await get(r.orderId);
  check('two products: also a round order, not a "scheduled morning" order', r.success && o.deliveryType === 'SCHEDULED_ROUND' && o.orderStatus === 'PREPARING', o);
  r = await order(c1, milk(1), { slot: 'Morning' });
  o = r.success && await get(r.orderId);
  check('whatever slot the app sends, the server decides', r.success && o.estimatedDeliveryTime === '2026-12-16T17:30:00+05:30', o);
  r = await order(c1, [{ productId: '6', unit: '200 mL', quantity: 1 }]);
  check('the ₹50 minimum still applies', r.status === 400 && /minimum/.test(r.error), r);
  r = await order(c1, milk(1), { pin: { lat: 17.75, lng: 74.01 } });
  check('outside 4 km is still refused', r.status === 400 && /4 km/.test(r.error), r);
  r = await order(c1, milk(1), { pin: null });
  check('no map pin is still refused', r.status === 400 && /location/.test(r.error), r);
  r = await order(c2, milk(10));
  check('not enough wallet money is still refused', r.status === 400 && /Insufficient/.test(r.error), r);
  at('2026-12-16T18:00:00');
  r = await op(c1, 'STORE_STATUS');
  check('the app is told the store is open at 18:00', r.success && r.open === true && r.message === '', r);
  at('2026-12-16T10:00:00');

  console.log('— warehouse and rider handle a round order (database rules)');
  const ref = (who) => F.doc(who.db, 'orders', first);
  const pack = await code(() => F.runTransaction(wh.db, async (t) => {
    const cur = (await t.get(ref(wh))).data();
    if (!['PLACED', 'PREPARING'].includes(cur.orderStatus)) throw new Error('already packed');
    t.update(ref(wh), {
      orderStatus: 'PACKED', status: 'Order packed · awaiting rider pickup', packed: true, packedAt: new Date().toISOString(),
      assignedRiderId: null, assignedRiderName: 'Pending Rider Dispatch', assignedRiderPhone: '', assignedRiderVehicle: '', assignedRiderRating: null,
      ...(cur.deliveryType === 'SCHEDULED_ROUND' ? {} : { etaMinutes: 15 }), riderLocation: null,
    });
  }));
  check('the warehouse can pack it (the real update, no 15-minute field)', pack === 'ok', pack);
  const open = await F.getDocs(F.query(F.collection(rider.db, 'orders'), F.where('orderStatus', '==', 'PACKED'), F.where('assignedRiderId', '==', null)));
  check('a rider sees it in the open packed orders, with its round', open.docs.some((d) => d.id === first && d.data().estimatedDeliveryTime === '2026-12-16T17:30:00+05:30'), open.docs.length);
  r = await op(c1, 'CANCEL_ORDER', { orderId: first });
  check('a packed order cannot be cancelled', !r.success, r);
  const accept = await code(() => F.runTransaction(rider.db, async (t) => {
    const cur = (await t.get(ref(rider))).data();
    t.update(ref(rider), {
      orderStatus: 'OUT_FOR_DELIVERY', status: `Out for Delivery with Staff r1${cur.deliveryType === 'SCHEDULED_ROUND' ? '' : ' · ETA 15 mins'}`,
      assignedRiderId: 'r1', assignedRiderName: 'Staff r1', assignedRiderPhone: '9000000001', assignedRiderVehicle: '', acceptedAt: new Date().toISOString(),
    });
  }));
  check('the first rider can accept it (the real update)', accept === 'ok', accept);
  const second = await code(() => F.updateDoc(ref(rider2), { orderStatus: 'OUT_FOR_DELIVERY', assignedRiderId: 'r2', status: 'x' }));
  check('a second rider cannot take it', second === 'permission-denied', second);
  check('the customer can read their order with the round', (await F.getDoc(F.doc(c1.db, 'orders', first))).data().estimatedDeliveryTime === '2026-12-16T17:30:00+05:30');
  r = await op(rider, 'COMPLETE_ORDER', { orderId: first, code: '0000' });
  check('a wrong doorstep code is refused', !r.success, r);
  const otp = (await db.collection('order_secrets').doc(first).get()).data().code;
  r = await op(rider, 'COMPLETE_ORDER', { orderId: first, code: otp });
  const earned = (await db.collection('rider_earnings').where('riderId', '==', 'r1').get()).docs.reduce((s, d) => s + d.data().amount, 0);
  check('the right code delivers it: ₹20 for the rider, coins for the customer', r.success && earned === 20 && (await get(first)).orderStatus === 'DELIVERED', { r, earned });

  console.log('— cancel before packing');
  r = await order(c1, milk(1));
  const before = await bal(c1);
  const cancelled = await op(c1, 'CANCEL_ORDER', { orderId: r.orderId });
  check('an unpacked round order can be cancelled with a full refund', cancelled.success && (await bal(c1)) === before + 73 && (await get(r.orderId)).orderStatus === 'CANCELLED', cancelled);

  console.log('— an app left open from before delivery became free still adds ₹20 to what it shows');
  let had = await bal(c1);
  r = await order(c1, milk(1), { expectedTotal: 93 });
  check('it is accepted and charged the lower total, ₹73', r.success && (await bal(c1)) === had - 73, r);
  had = await bal(c1);
  r = await order(c1, milk(1), { expectedTotal: 90 });
  check('any other difference is still refused', r.status === 400 && r.code === 'PRICE_CHANGED' && (await bal(c1)) === had, r);
  r = await order(c1, milk(1), { expectedTotal: 53 });
  check('a screen showing less than the price is refused (nobody pays more than shown)', r.status === 400 && r.code === 'PRICE_CHANGED' && (await bal(c1)) === had, r);

  console.log('— instant delivery switched back on (what production does after the owner flips INSTANT_DELIVERY)');
  R.INSTANT_DELIVERY = true;
  at('2026-12-16T18:00:00');
  r = await order(c1, milk(1));
  check('closed again at 18:00 with the old message', r.status === 400 && /Instant orders are closed now/.test(r.error), r);
  at('2026-12-16T10:00:00');
  r = await order(c1, milk(1));
  o = r.success && await get(r.orderId);
  check('open at 10:00: an instant order with the 15-minute promise and no round', r.success && o.deliveryType === 'SINGLE_PRODUCT_INSTANT' && o.etaMinutes === 15 && o.slot === 'Instant Delivery (15 Mins)' && !('estimatedDeliveryTime' in o) && o.deliveryAddress.deliveryPreference === 'RING_BELL', o);
  check('instant orders carry the ₹20 fee again', r.success && o.deliveryFee === 20 && o.totalAmount === 93, o);
  r = await order(c1, milk(1), { expectedTotal: 113 });
  check('and the old-app allowance is off', r.status === 400 && r.code === 'PRICE_CHANGED', r);
  R.INSTANT_DELIVERY = false;

  console.log(bad ? `${bad} of ${total} FAILED` : `all ${total} passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
