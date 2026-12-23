// New and changed milk plans: what is recorded for the admin, the phone alerts, "mark seen", and who may do it.
// Needs only the emulators, and srv/api from prep-e2e.sh. Push messages are caught here, never sent.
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
const RealDate = Date;
let offset = 0;
global.Date = class extends RealDate {
  constructor(...a) { a.length ? super(...a) : super(RealDate.now() + offset); }
  static now() { return RealDate.now() + offset; }
};
const at = (s) => (offset = RealDate.parse(s + '+05:30') - RealDate.now());
const realFetch = global.fetch;
global.fetch = async (url, opts) => String(url).includes('fast2sms.com') ? { ok: true, json: async () => ({ return: true }) } : realFetch(url, opts);

// Catch push messages. A token starting "dead" is answered as a phone that no longer exists.
const sent = [];
const messaging = require.resolve('firebase-admin/messaging', { paths: [__dirname + '/api'] });
require.cache[messaging] = {
  id: messaging, filename: messaging, loaded: true,
  exports: {
    getMessaging: () => ({
      sendEachForMulticast: async (m) => {
        sent.push(m);
        return { responses: m.tokens.map((t) => (t.startsWith('dead') ? { success: false, error: { code: 'messaging/registration-token-not-registered' } } : { success: true })) };
      },
    }),
  },
};

const ops = require('./api/ops');
const verifyOtp = require('./api/verify-otp');
const N = require('./api/_planNotice');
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
  const app = initializeApp({ apiKey: 'x', projectId: 'demo-preview', authDomain: 'demo-preview.invalid' }, 'p' + n++);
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
  for (const c of ['users', 'milk_plans', 'plan_deliveries', 'rate_limits', 'admin_alerts', 'staff_credentials', 'wallet_transactions'])
    for (const d of (await db.collection(c).get()).docs) await d.ref.delete();

  const stamp = String(RealDate.now()).slice(-9);
  const otp = await call(verifyOtp, { phone: '9' + stamp, code: '123456' });
  const cust = client();
  await A.signInWithCustomToken(cust.auth, otp.firebaseCustomToken);
  cust.uid = cust.auth.currentUser.uid;
  await db.collection('users').doc(cust.uid).update({ walletBalance: 1000, name: 'Asha Test' });
  const adminClient = client();
  const adminEmail = 'owner@example.com';
  let au;
  try { au = await adminAuth.getUserByEmail(adminEmail); } catch { au = await adminAuth.createUser({ email: adminEmail, password: 'local-test-only-1', emailVerified: true }); }
  await adminAuth.updateUser(au.uid, { password: 'local-test-only-1', emailVerified: true });
  await A.signInWithEmailAndPassword(adminClient.auth, adminEmail, 'local-test-only-1');
  await db.collection('staff_credentials').doc('r1').set({ id: 'r1', role: 'RIDER', name: 'Staff r1', phone: '7' + stamp });

  const op = async (action, body = {}) => call(ops, { action, ...body }, await onRealClock(() => cust.auth.currentUser.getIdToken()));
  const adminOp = async (action, body = {}) => call(ops, { action, ...body }, await onRealClock(() => adminClient.auth.currentUser.getIdToken()));
  const near = { lat: 17.69, lng: 74.01 };
  const address = 'Flat 1, Test Society, Satara';
  const plan = (litres, extra = {}) => ({ plan: { lines: [{ slot: 'MORNING', productId: '0', litres }], schedule: 'DAILY', address, pin: near, ...extra } });
  const doc = async () => (await db.collection('milk_plans').doc(cust.uid).get()).data();
  const texts = (p) => (p.adminNotice?.changes || []).map((c) => c.text);
  const last = () => sent[sent.length - 1]?.notification || {};
  at('2026-12-16T10:00:00');

  console.log('— who may turn alerts on');
  let r = await op('SAVE_ADMIN_ALERT_TOKEN', { token: 'customer-phone-token-000000' });
  check('a customer cannot register for admin alerts', !r.success, r);
  r = await adminOp('SAVE_ADMIN_ALERT_TOKEN', { token: 'short' });
  check('a bad token is refused', !r.success, r);
  await adminOp('SAVE_ADMIN_ALERT_TOKEN', { token: 'admin-phone-token-0000000001' });
  r = await adminOp('SAVE_ADMIN_ALERT_TOKEN', { token: 'dead-phone-token-00000000001' });
  check('admin registers two devices', r.success && (await db.collection('admin_alerts').doc('devices').get()).data().tokens.length === 2, r);

  console.log('— a new plan');
  r = await op('SAVE_PLAN', plan(1));
  let p = await doc();
  check('new plan is marked NEW and unseen', r.success && p.adminUnseen === true && p.adminNotice.kind === 'NEW' && !texts(p).length, p.adminNotice);
  check('one phone alert, to the admin devices', sent.length === 1 && sent[0].tokens.length === 2 && last().title === 'New milk plan', sent);
  check('alert names the customer and the milk', /^Asha Test: 1 L Cow Milk morning, every day from 17 Dec\. Assign a rider\.$/.test(last().body), last());
  check('no phone number or address on the lock screen', !/\d{10}|Test Society/.test(last().body), last());
  check('the device that no longer exists is forgotten', (await db.collection('admin_alerts').doc('devices').get()).data().tokens.join() === 'admin-phone-token-0000000001', 0);
  const firstAt = p.adminNotice.at;

  r = await op('SAVE_PLAN', plan(1));
  p = await doc();
  check('saving without a change sends nothing and keeps the mark', r.success && sent.length === 1 && p.adminUnseen === true && p.adminNotice.at === firstAt, p.adminNotice);

  await adminOp('ASSIGN_RIDER', { customerId: cust.uid, riderId: 'r1' });
  p = await doc();
  check('assigning a rider does not remove the NEW mark', p.riderId === 'r1' && p.adminUnseen === true && p.adminNotice.kind === 'NEW', p);

  console.log('— changes');
  at('2026-12-16T10:05:00');
  r = await op('SAVE_PLAN', plan(1.5, { address: 'Flat 9, Other Society, Satara', schedule: 'ALTERNATE_DAYS' }));
  p = await doc();
  check('an unseen plan stays NEW and lists what changed', r.success && p.adminNotice.kind === 'NEW' && texts(p).includes('Cow Milk morning: 1 L → 1.5 L') && texts(p).includes('Days: every day → alternate days') && texts(p).some((t) => t === `Address: ${address} → Flat 9, Other Society, Satara`), texts(p));
  check('alert says the address changed without printing it', last().title === 'Milk plan changed' && /Address changed/.test(last().body) && !/Other Society/.test(last().body), last());
  check('the rider stays assigned', p.riderId === 'r1', p);

  console.log('— mark seen');
  r = await op('MARK_PLANS_SEEN', { items: [{ customerId: cust.uid, at: p.adminNotice.at }] });
  check('a customer cannot mark plans seen', !r.success && (await doc()).adminUnseen === true, r);
  await adminOp('MARK_PLANS_SEEN', { items: [{ customerId: cust.uid, at: firstAt }] });
  check('a change made after the screen loaded stays unseen', (await doc()).adminUnseen === true, 0);
  r = await adminOp('MARK_PLANS_SEEN', { items: [{ customerId: cust.uid, at: p.adminNotice.at }, { customerId: '', at: 'x' }, { customerId: 'no-such-plan', at: 'x' }] });
  check('admin marks it seen (odd entries ignored)', r.success && (await doc()).adminUnseen === false, r);

  console.log('— pause, holiday, stop, restart');
  r = await op('SET_PLAN_STATUS', { status: 'PAUSED' });
  p = await doc();
  check('pause is recorded on its own after being seen', r.success && p.adminUnseen && p.adminNotice.kind === 'PAUSED' && texts(p).join() === 'Paused' && last().title === 'Milk plan paused', p.adminNotice);
  const before = sent.length;
  await op('SET_PLAN_STATUS', { status: 'PAUSED' });
  check('pausing again is not news', sent.length === before && texts(await doc()).length === 1, 0);
  await op('SET_PLAN_STATUS', { status: 'ACTIVE' });
  p = await doc();
  check('resume is added to the unseen changes', p.adminNotice.kind === 'RESUMED' && texts(p).join() === 'Paused,Resumed', p.adminNotice);
  r = await op('PAUSE_PLAN', { from: '2026-12-20', to: '2026-12-25' });
  p = await doc();
  check('holiday dates are listed', r.success && p.adminNotice.kind === 'HOLIDAY' && texts(p).includes('Holiday 20 Dec to 25 Dec') && last().body === 'Asha Test: Holiday 20 Dec to 25 Dec', texts(p));
  r = await op('PAUSE_PLAN', { clear: true });
  check('removing holidays is listed', r.success && texts(await doc()).includes('Holidays removed'), r);
  const count = sent.length;
  await op('PAUSE_PLAN', { clear: true });
  check('removing no holidays is not news', sent.length === count, 0);
  await op('SET_PLAN_STATUS', { status: 'CANCELLED' });
  p = await doc();
  check('stopping is marked and alerted', p.status === 'CANCELLED' && p.adminUnseen && p.adminNotice.kind === 'CANCELLED' && last().title === 'Milk plan stopped', p.adminNotice);
  r = await op('SAVE_PLAN', plan(2));
  p = await doc();
  check('starting again is NEW', r.success && p.adminNotice.kind === 'NEW' && texts(p).includes('Started again after stopping'), p.adminNotice);
  check('asked to assign a rider only when there is none', !/Assign a rider/.test(last().body), last());

  console.log('— flood limit and privacy');
  for (let i = 0; i < 8; i++) await op('SET_PLAN_STATUS', { status: i % 2 ? 'ACTIVE' : 'PAUSED' });
  check('no more than 10 alerts an hour for one customer', sent.length === 10, sent.length);
  check('the screen still records what the alerts skipped', texts(await doc()).length === 10, texts(await doc()).length);
  check('customer cannot read the admin devices', (await code(() => F.getDoc(F.doc(cust.db, 'admin_alerts', 'devices')))) === 'permission-denied', 0);
  check('customer cannot clear the NEW mark in the database', (await code(() => F.setDoc(F.doc(cust.db, 'milk_plans', cust.uid), { adminUnseen: false }, { merge: true }))) === 'permission-denied', 0);

  console.log('— change descriptions');
  const base = { lines: [{ slot: 'MORNING', productId: '0', litres: 1 }], schedule: 'DAILY', address, pin: near, startDate: '2026-12-01' };
  check('nothing changed, nothing listed', N.planChanges(base, { ...base }).length === 0, 0);
  check('a moved map pin is listed', N.planChanges(base, { ...base, pin: { lat: 17.692, lng: 74.01 } }).join() === 'Map pin moved', 0);
  check('added and removed milk are listed', N.planChanges(base, { ...base, lines: [{ slot: 'EVENING', productId: '1', litres: 0.5 }] }).join('; ') === 'Added 0.5 L Buffalo Milk evening; Removed 1 L Cow Milk morning', N.planChanges(base, { ...base, lines: [{ slot: 'EVENING', productId: '1', litres: 0.5 }] }));
  check('a new first day is listed only before the plan has begun', N.planChanges({ ...base, startDate: '2026-12-20' }, { ...base, startDate: '2026-12-22' }, '2026-12-16').join() === 'First day: 20 Dec → 22 Dec' && N.planChanges(base, { ...base, startDate: '2026-12-17' }, '2026-12-16').length === 0, 0);

  console.log(bad ? `${bad} of ${total} FAILED` : `all ${total} passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
