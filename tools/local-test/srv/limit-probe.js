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

const wallet = require('./api/wallet-action');
const ops = require('./api/ops');
const verifyOtp = require('./api/verify-otp');
const { getFirebaseAdmin } = require('./api/_firebaseAdmin');

// Sign-in checks always use the real clock.
const onRealClock = async (fn) => { const keep = offset; offset = 0; try { return await fn(); } finally { offset = keep; } };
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


  const fs = require('fs');
  const LOG = __dirname + '/../emulator/firestore-debug.log';
  const limitCount = () => (fs.readFileSync(LOG, 'utf8').match(/maximum of 1000/g) || []).length;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const denied = async () => {};
  at('2026-12-12T11:00:00');
  await db.collection('users').doc(c1.uid).update({ walletBalance: 100000 });
  const iso = () => new Date().toISOString();
  const fresh = async (items) => { const x = await order(c1, items); if (!x.success) throw new Error(JSON.stringify(x)); return x.orderId; };
  const probeOp = async (label, expect, fn) => {
    const before = limitCount();
    const res = await code(fn);
    await sleep(250);
    const hit = limitCount() - before;
    const ok = (expect === 'allow') === (res === 'ok');
    console.log((ok ? 'ok  ' : 'FAIL') + ` ${label}: ${res}${hit ? '  [LIMIT HIT x' + hit + ']' : ''}`);
  };
  // 1 item and 15 items
  const sizes = [['0', '1 Litre'], ['0', '500 mL'], ['1', '1 Litre'], ['1', '500 mL'], ['2', '1 kg'], ['2', '500 g'], ['2', '250 g'], ['3', '100 g'], ['4', '250 g'], ['4', '500 g'], ['5', '1 kg'], ['5', '400 g'], ['6', '200 mL'], ['7', '250 g'], ['8', '250 g']];
  const big = sizes.map(([productId, unit]) => ({ productId, unit, quantity: 3 }));
  for (const [label, items] of [['1-item order', milk(1)], ['15-item order', big]]) {
    console.log('— ' + label);
    const a = await fresh(items), b = await fresh(items), c = await fresh(items);
    await probeOp('warehouse packs', 'allow', () => F.updateDoc(F.doc(wh.db, 'orders', a), { orderStatus: 'PACKED', status: 'Order packed', packed: true, packedAt: iso(), assignedRiderId: null, assignedRiderName: 'Pending Rider Dispatch', assignedRiderPhone: '', assignedRiderVehicle: '', assignedRiderRating: null, etaMinutes: 15, riderLocation: null }));
    await probeOp('rider accepts unclaimed packed order', 'allow', () => F.updateDoc(F.doc(rider.db, 'orders', a), { orderStatus: 'OUT_FOR_DELIVERY', status: 'Out for Delivery with R · ETA 15 mins', assignedRiderId: 'r1', assignedRiderName: 'Test Rider Long Name', assignedRiderPhone: '9000000789', assignedRiderVehicle: 'MH11AB1234', acceptedAt: iso() }));
    await probeOp('rider updates own order status', 'allow', () => F.updateDoc(F.doc(rider.db, 'orders', a), { status: 'Out for Delivery · nearly there' }));
    await probeOp('rider2 changes rider1 order', 'deny', () => F.updateDoc(F.doc(rider2.db, 'orders', a), { status: 'hacked' }));
    await probeOp('rider hands own order to rider2', 'deny', () => F.updateDoc(F.doc(rider.db, 'orders', a), { assignedRiderId: 'r2' }));
    await probeOp('rider adds otpCode', 'deny', () => F.updateDoc(F.doc(rider.db, 'orders', a), { otpCode: '1234' }));
    await probeOp('rider updates PREPARING order', 'deny', () => F.updateDoc(F.doc(rider.db, 'orders', b), { orderStatus: 'PACKED', status: 'x', assignedRiderId: 'r1' }));
    await F.updateDoc(F.doc(wh.db, 'orders', c), { orderStatus: 'PACKED', status: 'Order packed', packed: true, packedAt: iso() });
    await db.collection('orders').doc(c).update({ assignedRiderId: 'r2' });
    await probeOp('rider takes order assigned to rider2', 'deny', () => F.updateDoc(F.doc(rider.db, 'orders', c), { orderStatus: 'OUT_FOR_DELIVERY', status: 'x', assignedRiderId: 'r1' }));
    await probeOp('rider marks delivered', 'deny', () => F.updateDoc(F.doc(rider.db, 'orders', a), { orderStatus: 'DELIVERED', status: 'x' }));
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
