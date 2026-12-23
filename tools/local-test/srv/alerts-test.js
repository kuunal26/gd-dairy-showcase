// WhatsApp order alerts (HANDOVER.md 11gg): who is told what, and when.
// Checks: nothing is sent until the server is set up and the admin turns an alert on; the admin's settings (only the
// admin, bad values refused); a new order tells the admin's number and nobody else; packed, the doorstep code and
// delivered go to the customer who ordered (the code only ever in its own message, never stored in a record, never
// to the admin); each message once; WhatsApp refusing or not answering; a customer who said STOP; old orders; the
// daily total; the test button; the notice flag the checkout uses; and that none of this ever stops or changes an order.
// WhatsApp is pretended: nothing leaves this computer. Needs only the emulators, and srv/api from prep-e2e.sh (no local.js).
const { createRequire } = require('module');
const { generateKeyPairSync } = require('crypto');
const root = createRequire('/path/to/repo/package.json');
const { initializeApp } = root('firebase/app');
const A_ = root('firebase/auth');
const F = root('firebase/firestore');
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
Object.assign(process.env, {
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8086', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: 'demo-preview', client_email: 't@demo-preview.iam.gserviceaccount.com', private_key: privateKey }),
  CASHFREE_APP_ID: 'x', CASHFREE_SECRET_KEY: 'x', FAST2SMS_API_KEY: 'x', FAST2SMS_OTP_ID: 'x', SESSION_HMAC_SECRET: 'x',
});
// Pretend Fast2SMS WhatsApp: records every call; `mode` says how it answers.
const meta = { calls: [], mode: 'ok' };
const realFetch = global.fetch;
global.fetch = async (url, opts) => {
  const u = String(url);
  if (u === 'https://www.fast2sms.com/dev/whatsapp') {
    meta.calls.push({ url: u, auth: opts.headers.authorization, type: opts.headers['Content-Type'], body: JSON.parse(opts.body) });
    if (meta.mode === 'down') throw new Error('network down');
    if (meta.mode === 'garbage') return { status: 200, json: async () => ({ hello: 'world' }) };
    if (meta.mode === 'html') return { status: 502, json: async () => { throw new SyntaxError('Unexpected token <'); } };
    if (meta.mode === 'stringtrue') return { status: 200, json: async () => ({ return: 'true', request_id: 'X' }) };
    if (meta.mode.startsWith('error:')) { const c = Number(meta.mode.slice(6)); return { status: c, json: async () => ({ return: false, status_code: c, message: ['Pretend refusal ' + c] }) }; }
    return { status: 200, json: async () => ({ return: true, request_id: 'W5NB' + String(meta.calls.length).padStart(4, '0'), message: ['Whatsapp Message sent successfully.'] }) };
  }
  return u.includes('fast2sms.com') ? { ok: true, json: async () => ({ return: true }) } : realFetch(url, opts);
};
const TEMPLATE_BY_ID = { 56277: 'gd_new_order_admin', 56276: 'gd_order_packed', 56275: 'gd_delivery_code', 56274: 'gd_order_delivered' };

const R = require('./api/_rules');
R.INSTANT_DELIVERY = false; // production setting: orders wait for the next round
const wallet = require('./api/wallet-action');
const ops = require('./api/ops');
const verifyOtp = require('./api/verify-otp');
const WA = require('./api/_waAlerts');
const { getFirebaseAdmin } = require('./api/_firebaseAdmin');

async function call(handler, body, token) {
  let status = 200, data;
  const res = { setHeader() {}, status(c) { status = c; return this; }, json(d) { data = d; return this; }, end() { return this; } };
  await handler({ method: 'POST', headers: { origin: 'https://gddairy.in', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body }, res);
  return { status, ...data };
}
let n = 0;
function client() {
  const app = initializeApp({ apiKey: 'x', projectId: 'demo-preview', authDomain: 'demo-preview.invalid' }, 'alerts' + n++);
  const auth = A_.initializeAuth(app, { persistence: A_.inMemoryPersistence });
  A_.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = F.getFirestore(app);
  F.connectFirestoreEmulator(db, '127.0.0.1', 8086);
  return { auth, db };
}
let bad = 0, total = 0;
const check = (label, ok, extra) => { total++; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', label, ok ? '' : JSON.stringify(extra)?.slice(0, 400)); };
const code = async (fn) => { try { await fn(); return 'ok'; } catch (e) { return e.code || e.message; } };

(async () => {
  F.setLogLevel('silent');
  const { adminDb: db, adminAuth } = getFirebaseAdmin();
  for (const c of ['users', 'orders', 'order_secrets', 'counters', 'rate_limits', 'rider_earnings', 'wallet_transactions', 'payment_claims', 'staff_roles', 'staff_credentials', 'wa_events', 'wa_alerts', 'wa_days', 'wa_contacts'])
    for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  const stamp = String(Date.now()).slice(-9);

  const customer = async (phone, balance) => {
    const otp = await call(verifyOtp, { phone, code: '123456' });
    const c = client(); await A_.signInWithCustomToken(c.auth, otp.firebaseCustomToken);
    c.uid = c.auth.currentUser.uid; c.phone = phone; c.token = () => c.auth.currentUser.getIdToken();
    await db.collection('users').doc(c.uid).update({ walletBalance: balance, name: 'Cust ' + phone.slice(-4) });
    return c;
  };
  const staff = async (role, id, phone) => {
    const c = client(); const email = `${phone}@staff.gddairy.in`;
    await A_.createUserWithEmailAndPassword(c.auth, email, 'local-test-only-1');
    const uid = c.auth.currentUser.uid;
    await db.collection('staff_roles').doc(uid).set({ authUid: uid, staffDocId: id, role, isActive: true });
    await db.collection('staff_credentials').doc(id).set({ id, role, name: 'Staff ' + id, phone });
    c.token = () => c.auth.currentUser.getIdToken(); c.id = id; return c;
  };
  const adminEmail = 'owner@example.com';
  let au; try { au = await adminAuth.getUserByEmail(adminEmail); } catch { au = await adminAuth.createUser({ email: adminEmail, password: 'local-test-only-1', emailVerified: true }); }
  await adminAuth.updateUser(au.uid, { password: 'local-test-only-1', emailVerified: true });
  const boss = client(); await A_.signInWithEmailAndPassword(boss.auth, adminEmail, 'local-test-only-1');
  boss.token = () => boss.auth.currentUser.getIdToken();

  const c1 = await customer('9' + stamp, 5000);
  const c2 = await customer('8' + stamp, 5000);
  const c3 = await customer('7' + stamp, 5000);
  const c4 = await customer('6' + stamp, 5000);
  const rider = await staff('RIDER', 'r1', '9100' + stamp.slice(0, 6));
  const wh = await staff('WAREHOUSE', 'w1', '9300' + stamp.slice(0, 6));
  const adminNo = '9555' + stamp.slice(0, 6);

  const op = async (who, action, body = {}) => call(ops, { action, ...body }, await who.token());
  const near = { lat: 17.69, lng: 74.01 };
  let rid = 2000000000000000;
  const milk = (q) => [{ productId: '0', unit: '1 Litre', quantity: q }];
  const place = async (c, extra = {}) => call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'WALLET', requestId: String(rid++), address: 'Flat 1, Test Society, Satara', pin: near, slot: 'Next delivery round', items: milk(2), ...extra }, await c.token());
  const get = async (id) => (await db.collection('orders').doc(id).get()).data();
  const event = async (id, kind) => (await db.collection('wa_events').doc(`${id}_${kind}`).get()).data();
  const secretOf = async (id) => (await db.collection('order_secrets').doc(id).get()).data();
  const eventsCount = async () => (await db.collection('wa_events').get()).size;
  const ref = (who, id) => F.doc(who.db, 'orders', id);
  // The real steps the warehouse screen and the rider screen take (the database rules apply to both).
  const pack = (id) => code(() => F.runTransaction(wh.db, async (t) => {
    const cur = (await t.get(ref(wh, id))).data();
    if (!['PLACED', 'PREPARING'].includes(cur.orderStatus)) throw new Error('already packed');
    t.update(ref(wh, id), { orderStatus: 'PACKED', status: 'Order packed · awaiting rider pickup', packed: true, packedAt: new Date().toISOString(), assignedRiderId: null, assignedRiderName: 'Pending Rider Dispatch', assignedRiderPhone: '', assignedRiderVehicle: '', assignedRiderRating: null, riderLocation: null });
  }));
  const accept = (id) => code(() => F.runTransaction(rider.db, async (t) => {
    t.update(ref(rider, id), { orderStatus: 'OUT_FOR_DELIVERY', status: 'Out for Delivery with Rider One', assignedRiderId: 'r1', assignedRiderName: 'Rider One', assignedRiderPhone: '9100000000', assignedRiderVehicle: '', acceptedAt: new Date().toISOString() });
  }));
  // What WhatsApp was asked to send, in plain form.
  const sent = (from = 0) => meta.calls.slice(from).map((c) => {
    return { to: '91' + c.body.numbers, name: TEMPLATE_BY_ID[c.body.message_id] || c.body.message_id, id: c.body.message_id, lang: 'en', params: c.body.variables_values.split('|'), button: undefined, url: c.url, auth: c.auth, raw: c.body };
  });
  const mark = () => meta.calls.length;
  const save = (over = {}) => op(boss, 'WA_ALERTS_SAVE', { adminPhone: adminNo, ...over });
  const settingsDoc = async () => (await db.collection('wa_alerts').doc('settings').get()).data();
  // Most checks below are about orders placed before the customer messages were switched on, so the starting time is moved back.
  const backdate = () => db.collection('wa_alerts').doc('settings').update({ customerSince: '2020-01-01T00:00:00.000Z' });
  const todayIst = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const used = async () => Number((await db.collection('wa_days').doc(todayIst).get()).data()?.alerts || 0);

  console.log('— nothing is sent until the server is set up and an alert is turned on');
  let r = await place(c1);
  check('with no WhatsApp settings on the server an order is placed and nothing is sent or recorded', r.success && meta.calls.length === 0 && (await eventsCount()) === 0, r);
  Object.assign(process.env, { FAST2SMS_WHATSAPP_KEY: 'test-key' });
  r = await place(c1);
  check('with the server set up but no alert turned on, still nothing is sent or recorded', r.success && meta.calls.length === 0 && (await eventsCount()) === 0, r);
  r = await op(c1, 'STORE_STATUS');
  check('the checkout notice is off while no customer alert is on', r.success && r.whatsappAlerts === false, r);

  console.log('— the admin\'s settings');
  r = await op(c1, 'WA_ALERTS_SAVE', { adminPhone: adminNo, adminNewOrder: true });
  check('a customer cannot change them', !r.success && /Only the administrator/.test(r.error), r);
  r = await op(rider, 'WA_ALERTS_SAVE', { adminPhone: adminNo, adminNewOrder: true });
  check('a rider cannot change them', !r.success && /Only the administrator/.test(r.error), r);
  r = await op(c1, 'WA_ALERTS_TEST');
  check('a customer cannot press the test button', !r.success, r);
  r = await op(boss, 'WA_ALERTS_SAVE', { adminPhone: '12345', adminNewOrder: true });
  check('a number that is not a mobile number is refused', !r.success && /10-digit/.test(r.error), r);
  r = await op(boss, 'WA_ALERTS_SAVE', { adminNewOrder: true });
  check('turning on the admin alert without a number is refused', !r.success && /number/.test(r.error), r);
  r = await save({ names: { PACKED: 'Bad Name!' } });
  check('a template name with capitals or spaces is refused', !r.success && /Template names/.test(r.error), r);
  r = await save({ ids: { PACKED: '56x' } });
  check('a template id that is not a number is refused', !r.success && /Template ids/.test(r.error), r);
  check('refused saves changed nothing', !(await db.collection('wa_alerts').doc('settings').get()).exists);
  r = await op(boss, 'WA_ALERTS_SAVE', { adminPhone: '+91 ' + adminNo.slice(0, 5) + ' ' + adminNo.slice(5), adminNewOrder: true });
  check('the admin number is kept as 10 digits whatever way it was typed', r.success && r.alerts.settings.adminPhone === adminNo && r.alerts.settings.adminNewOrder === true && r.alerts.settings.customerPacked === false && r.alerts.settings.names.CODE === 'gd_delivery_code', r);
  r = await op(boss, 'WA_STATUS');
  check('the admin screen gets the settings, what is missing (nothing), today\'s total and the limit', r.success && r.alerts && r.alerts.settings.adminPhone === adminNo && r.alerts.missing.length === 0 && r.alerts.cap === 1500 && r.alerts.sentToday === 0, r.alerts);
  r = await op(c1, 'WA_STATUS');
  check('and only the admin gets it', !r.success, r);

  console.log('— a new order tells the admin\'s number, and nobody else');
  let m = mark();
  r = await place(c1);
  const orderA = r.orderId;
  let calls = sent(m);
  check('one message goes out, to the admin\'s number, through the right WhatsApp number and token', r.success && calls.length === 1 && calls[0].to === '91' + adminNo && calls[0].url === 'https://www.fast2sms.com/dev/whatsapp' && calls[0].auth === 'test-key' && calls[0].raw.phone_number_id === 'YOUR_WHATSAPP_PHONE_NUMBER_ID', { r, calls });
  const oA = await get(orderA);
  const secretA = await secretOf(orderA);
  check('it uses the new-order template with the order\'s details in the five places the template has', calls[0].name === 'gd_new_order_admin' && calls[0].lang === 'en' && calls[0].params.length === 5 && calls[0].params[0] === oA.orderNumber && calls[0].params[1] === 'Cust ' + c1.phone.slice(-4) + ', ' + c1.phone && /x2/.test(calls[0].params[2]) && calls[0].params[3] === '₹' + oA.totalAmount + ', paid from wallet' && /^(Morning|Evening).*\(\d{1,2} [A-Z][a-z]{2}\) — .*Test Society/.test(calls[0].params[4]) && calls[0].params.every((p) => p && p !== '-' && !/[\r\n\t]/.test(p)), calls[0]);
  check('it has no button and nothing in it is the doorstep code', !calls[0].button && calls[0].params.every((p) => p !== secretA.code), calls[0]);
  const eA = await event(orderA, 'NEW_ORDER');
  check('the record shows it was sent, with only the last 4 digits and no message values', eA.status === 'SENT' && eA.toLast4 === adminNo.slice(-4) && eA.attempts === 1 && /^W5NB\d{4}$/.test(eA.messageId) && !('params' in eA) && !('to' in eA) && !('button' in eA), eA);
  m = mark();
  const again = await place(c1, { requestId: String(rid - 1) });
  check('sending the same checkout again makes no second order and no second message', again.success && again.alreadyPlaced === true && again.orderId === orderA && sent(m).length === 0, again);
  m = mark();
  r = await call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'COD', requestId: String(rid++), address: 'Flat 2, Test Society, Satara', pin: near, slot: 'x', items: milk(1) }, await c2.token());
  calls = sent(m);
  check('a cash order tells the admin to collect the cash', r.success && calls.length === 1 && calls[0].to === '91' + adminNo && /^₹73, cash on delivery, collect ₹73$/.test(calls[0].params[3]), { r, calls });
  const orderCash = r.orderId;
  check('nothing at all went to a customer\'s number', meta.calls.every((c) => c.body.numbers === adminNo));

  console.log('— the customer is told nothing until their alerts are turned on');
  m = mark();
  check('the warehouse packs the first order', (await pack(orderA)) === 'ok');
  r = await op(wh, 'NOTIFY_PACKED', { orderId: orderA });
  check('asking for the packed messages sends none while those alerts are off', r.success && Object.keys(r.alerts).length === 0 && sent(m).length === 0, r);

  console.log('— packed, then the doorstep code, to the customer who ordered');
  r = await save({ adminNewOrder: true, customerPacked: true, customerCode: true, customerDelivered: true });
  check('the customer alerts are turned on', r.success && r.alerts.settings.customerPacked && r.alerts.settings.customerCode && r.alerts.settings.customerDelivered, r);
  await backdate();
  r = await op(c1, 'STORE_STATUS');
  check('the checkout notice is now on', r.success && r.whatsappAlerts === true, r);
  r = await op(c1, 'NOTIFY_PACKED', { orderId: orderA });
  check('a customer cannot ask for these messages', !r.success && /not allowed/.test(r.error), r);
  m = mark();
  r = await op(wh, 'NOTIFY_PACKED', { orderId: orderA });
  calls = sent(m);
  check('the warehouse\'s request sends the packed message and then the code message', r.success && r.alerts.PACKED === 'SENT' && r.alerts.CODE === 'SENT' && calls.length === 2 && calls[0].name === 'gd_order_packed' && calls[1].name === 'gd_delivery_code', { r, calls });
  check('both go to the customer who ordered', calls.every((c) => c.to === '91' + c1.phone), calls);
  check('the packed message has the first name, the order number and the round, and no code', calls[0].lang === 'en' && calls[0].params.length === 3 && calls[0].params[0] === 'Cust' && calls[0].params[1] === oA.orderNumber && /Morning|Evening/.test(calls[0].params[2]) && /\(\d{1,2} [A-Z][a-z]{2}\)/.test(calls[0].params[2]) && calls[0].params.every((p) => p !== secretA.code) && !calls[0].button, calls[0]);
  check('the code message carries the order\'s own code, as the template\'s one value (Fast2SMS fills the text and the Copy code button)', /^\d{4}$/.test(secretA.code) && calls[1].params.length === 1 && calls[1].params[0] === secretA.code && calls[1].raw.variables_values === secretA.code && calls[1].id === '56275', calls[1]);
  const eP = await event(orderA, 'PACKED'), eC = await event(orderA, 'CODE');
  check('both are recorded as sent, and the record of the code message does not hold the code', eP.status === 'SENT' && eC.status === 'SENT' && eC.toLast4 === c1.phone.slice(-4) && Object.values(eC).every((v) => String(v) !== secretA.code) && !('params' in eC) && !('button' in eC), { eP, eC });
  m = mark();
  r = await op(rider, 'NOTIFY_PACKED', { orderId: orderA });
  check('the rider asking again (the back-up) sends nothing twice', r.success && r.alerts.PACKED === 'DUPLICATE' && r.alerts.CODE === 'DUPLICATE' && sent(m).length === 0, r);
  m = mark();
  r = await op(wh, 'NOTIFY_PACKED', { orderId: orderCash });
  check('an order that is not packed yet gets nothing', r.success && Object.keys(r.alerts).length === 0 && sent(m).length === 0, r);
  r = await op(wh, 'NOTIFY_PACKED', { orderId: 'no-such-order' });
  check('an order that does not exist gets nothing', r.success && Object.keys(r.alerts).length === 0, r);
  r = await op(wh, 'NOTIFY_PACKED', {});
  check('a request without an order is refused', !r.success && /Order not found/.test(r.error), r);

  console.log('— delivered, to the customer');
  check('the rider takes the order', (await accept(orderA)) === 'ok');
  m = mark();
  r = await op(rider, 'COMPLETE_ORDER', { orderId: orderA, code: secretA.code === '0000' ? '1111' : '0000' });
  check('a wrong doorstep code is refused and nothing is sent', !r.success && sent(m).length === 0 && (await get(orderA)).orderStatus === 'OUT_FOR_DELIVERY', r);
  r = await op(rider, 'COMPLETE_ORDER', { orderId: orderA, code: secretA.code });
  calls = sent(m);
  check('the right code delivers the order and the customer is told at once', r.success && (await get(orderA)).orderStatus === 'DELIVERED' && calls.length === 1 && calls[0].to === '91' + c1.phone && calls[0].name === 'gd_order_delivered' && calls[0].params.join('|') === ['Cust', oA.orderNumber, String(oA.totalAmount)].join('|'), { r, calls });
  check('the delivered message has no code and no button', !calls[0].button && calls[0].params.every((p) => p !== secretA.code));
  m = mark();
  r = await op(rider, 'COMPLETE_ORDER', { orderId: orderA, code: secretA.code });
  check('delivering again changes nothing and sends nothing twice', r.success && sent(m).length === 0 && (await event(orderA, 'DELIVERED')).status === 'SENT', r);
  check('the admin\'s number has had exactly the two new-order messages so far: nothing about packing, the code or delivery', meta.calls.filter((c) => c.body.numbers === adminNo).length === 2 && meta.calls.filter((c) => c.body.numbers === adminNo).every((c) => c.body.message_id === '56277'));

  console.log('— the customer\'s language and the template ids');
  r = await save({ adminNewOrder: false, customerPacked: true, customerCode: true, customerDelivered: true });
  m = mark();
  r = await place(c3, { lang: 'mr' });
  const orderM = r.orderId;
  check('the screen\'s language is kept with the doorstep code, and with the admin alert off nothing is sent for a new order', r.success && (await secretOf(orderM)).lang === 'mr' && sent(m).length === 0, r);
  await pack(orderM);
  r = await op(wh, 'NOTIFY_PACKED', { orderId: orderM });
  calls = sent(m);
  check('a Marathi customer gets the English templates (only those exist at Fast2SMS), even if the old Marathi tick is sent', r.success && calls.length === 2 && calls.every((c) => c.lang === 'en') && !/[\u0900-\u097F]/.test(calls[0].params.join('')), calls);
  r = await place(c3);
  const orderE = r.orderId;
  await pack(orderE);
  await save({ adminNewOrder: false, customerPacked: true, customerCode: true, customerDelivered: true, marathi: true, ids: { PACKED: '70001' } });
  m = mark();
  await op(wh, 'NOTIFY_PACKED', { orderId: orderE });
  calls = sent(m);
  check('a template id the admin changed is the one sent; the others keep their own', calls.length === 2 && calls[0].id === '70001' && calls[1].id === '56275' && (await settingsDoc()).marathi === false, calls);
  await save({ adminNewOrder: false, customerPacked: true, customerCode: true, customerDelivered: true });

  console.log('— a customer who said STOP, and old orders');
  await save({ adminNewOrder: true, customerPacked: true, customerCode: true, customerDelivered: true });
  m = mark();
  r = await place(c4);
  const orderS = r.orderId;
  await db.collection('wa_contacts').doc(c4.phone).set({ optedOut: true, name: '', tag: '', recent: [] });
  await pack(orderS);
  r = await op(wh, 'NOTIFY_PACKED', { orderId: orderS });
  calls = sent(m);
  check('the admin is still told of the new order, the customer who said STOP is told nothing', calls.length === 1 && calls[0].to === '91' + adminNo && r.alerts.PACKED === 'SKIPPED' && r.alerts.CODE === 'SKIPPED', { r, calls });
  check('and the record says why', /asked to stop/.test((await event(orderS, 'PACKED')).error) && (await event(orderS, 'PACKED')).status === 'SKIPPED');
  const longAgo = new Date(Date.now() - 5 * 86400000).toISOString();
  await db.collection('orders').doc('old1').set({ customerId: c1.uid, phone: c1.phone, orderNumber: 'GD-ORD-1', orderStatus: 'PACKED', createdAt: longAgo, items: [], totalAmount: 50 });
  await db.collection('order_secrets').doc('old1').set({ code: '4321', lang: 'en' });
  m = mark();
  r = await op(wh, 'NOTIFY_PACKED', { orderId: 'old1' });
  check('an order more than 3 days old is never messaged (so turning alerts on cannot message old orders)', r.success && Object.keys(r.alerts).length === 0 && sent(m).length === 0, r);
  await db.collection('orders').doc('nophone').set({ customerId: c1.uid, phone: '', orderNumber: 'GD-ORD-2', orderStatus: 'PACKED', createdAt: new Date().toISOString(), items: [], totalAmount: 50 });
  await db.collection('order_secrets').doc('nophone').set({ code: '4321', lang: 'en' });
  r = await op(wh, 'NOTIFY_PACKED', { orderId: 'nophone' });
  check('an order without a valid mobile number is skipped with the reason recorded, not an error', r.success && r.alerts.PACKED === 'SKIPPED' && /mobile number/.test((await event('nophone', 'PACKED')).error), r);
  await db.collection('orders').doc('nocode').set({ customerId: c1.uid, phone: c1.phone, orderNumber: 'GD-ORD-3', orderStatus: 'PACKED', createdAt: new Date().toISOString(), items: [], totalAmount: 50 });
  m = mark();
  r = await op(wh, 'NOTIFY_PACKED', { orderId: 'nocode' });
  calls = sent(m);
  check('an order with no doorstep code gets the packed message but no code message', r.alerts.PACKED === 'SENT' && r.alerts.CODE === 'SKIPPED' && calls.length === 1 && calls[0].name === 'gd_order_packed', { r, calls });

  console.log('— WhatsApp refusing, or not answering: the order is never held up or changed');
  meta.mode = 'error:503';
  const idF = String(rid);
  m = mark();
  r = await place(c1, { requestId: idF });
  const orderF = r.orderId;
  let e = await event(orderF, 'NEW_ORDER');
  check('the order is placed and the refusal is recorded with Fast2SMS\'s words', r.success && e.status === 'FAILED' && e.errorCode === 503 && e.retry === true && e.attempts === 1 && /Pretend refusal/.test(e.error), { r, e });
  r = await place(c1, { requestId: idF });
  e = await event(orderF, 'NEW_ORDER');
  check('the same checkout sent again tries once more', r.success && r.alreadyPlaced && e.attempts === 2 && e.status === 'FAILED', e);
  meta.mode = 'ok';
  r = await place(c1, { requestId: idF });
  e = await event(orderF, 'NEW_ORDER');
  check('and once WhatsApp accepts, it is sent', e.status === 'SENT' && e.attempts === 3, e);
  m = mark();
  r = await place(c1, { requestId: idF });
  check('a sent message is never sent again', sent(m).length === 0);
  meta.mode = 'error:503';
  const idG = String(rid);
  await place(c1, { requestId: idG });
  await place(c1, { requestId: idG });
  await place(c1, { requestId: idG });
  m = mark();
  await place(c1, { requestId: idG });
  e = await event(`ord_${idG}`, 'NEW_ORDER');
  check('a refusal is tried at most 3 times in all', e.attempts === 3 && e.status === 'FAILED' && sent(m).length === 0, e);
  meta.mode = 'error:400';
  const idH = String(rid++);
  r = await place(c1, { requestId: idH });
  e = await event(r.orderId, 'NEW_ORDER');
  m = mark();
  await place(c1, { requestId: idH });
  check('a refusal about the request itself (a 4xx answer) is never tried again', e.status === 'FAILED' && e.retry === false && sent(m).length === 0, e);
  meta.mode = 'ok';
  // No answer at all: the message may have gone, so it is never sent again.
  r = await place(c1, { requestId: String(rid++) });
  await db.collection('wa_events').doc(`${r.orderId}_NEW_ORDER`).delete();
  const hang = (_u, o) => new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(new Error('aborted'))));
  const t0 = Date.now();
  let out = await WA.onNewOrder(db, r.orderId, null, { fetcher: hang, timeoutMs: 150 });
  e = await event(r.orderId, 'NEW_ORDER');
  check('no answer within the time allowed ends as UNKNOWN, quickly, and is recorded', out.NEW_ORDER === 'UNKNOWN' && e.status === 'UNKNOWN' && Date.now() - t0 < 2000, { out, e });
  m = mark();
  out = await WA.onNewOrder(db, r.orderId, null, {});
  check('an unclear message is never sent again', out.NEW_ORDER === 'DUPLICATE' && sent(m).length === 0, out);
  meta.mode = 'down';
  r = await place(c1, { requestId: String(rid++) });
  e = await event(r.orderId, 'NEW_ORDER');
  check('WhatsApp being unreachable does not stop the order either', r.success && e.status === 'UNKNOWN', { r, e });
  meta.mode = 'garbage';
  r = await place(c1, { requestId: String(rid++) });
  e = await event(r.orderId, 'NEW_ORDER');
  check('an answer that makes no sense is treated as unclear', r.success && e.status === 'UNKNOWN', { r, e });
  meta.mode = 'ok';
  await db.collection('wa_alerts').doc('settings').set({ adminPhone: 12, adminNewOrder: 'yes', customerPacked: 1, names: { PACKED: { x: 1 } }, adminLanguage: 5 });
  m = mark();
  r = await place(c1);
  check('damaged settings count as off, and the order is placed', r.success && sent(m).length === 0, r);

  console.log('— what is asked of Fast2SMS, and how its answers are read');
  meta.mode = 'ok';
  await save({ adminNewOrder: true });
  m = mark();
  r = await place(c1, { requestId: String(rid++) });
  calls = sent(m);
  const rawCall = meta.calls[meta.calls.length - 1];
  check('the call is a JSON POST to the WhatsApp address with the key, the GD Dairy sender, the template id and a 10-digit number', calls.length === 1 && rawCall.url === 'https://www.fast2sms.com/dev/whatsapp' && rawCall.auth === 'test-key' && rawCall.type === 'application/json' && rawCall.body.phone_number_id === 'YOUR_WHATSAPP_PHONE_NUMBER_ID' && rawCall.body.message_id === '56277' && /^\d{10}$/.test(rawCall.body.numbers) && Object.keys(rawCall.body).sort().join() === 'message_id,numbers,phone_number_id,variables_values', rawCall);
  check('the login code key is not used and the other sender id never appears', rawCall.auth !== process.env.FAST2SMS_API_KEY && !JSON.stringify(meta.calls).includes('OTHER_PHONE_NUMBER_ID'));
  e = await event(r.orderId, 'NEW_ORDER');
  check('success is {return:true}: the request id is kept, and nothing says it was delivered', e.status === 'SENT' && /^W5NB\d{4}$/.test(e.messageId) && !('delivered' in e), e);
  const piped = WA.messageFor('NEW_ORDER', { orderNumber: 'GD|1', customerName: 'A|B', phone: '9876500011', address: 'Flat 1 | Society\nSatara', items: [{ productName: 'Milk|Cow', unit: '1 L', quantity: 1 }], totalAmount: 10, paymentMethod: 'WALLET', slot: 'Morning delivery' }, '', await WA.readSettings(db), 'en');
  check('a pipe typed by a customer cannot shift the template values', piped.params.length === 5 && piped.params.every((x) => !x.includes('|')) && piped.params.join('|').split('|').length === 5, piped.params);
  for (const [mode, why] of [['garbage', 'an answer with no return field'], ['html', 'an answer that is not JSON (a 502 page)'], ['stringtrue', 'return: "true" as text']]) {
    meta.mode = mode;
    r = await place(c1, { requestId: String(rid++) });
    e = await event(r.orderId, 'NEW_ORDER');
    check(`${why} is unclear: recorded UNKNOWN, order placed, never sent again`, r.success && e.status === 'UNKNOWN', e);
  }
  meta.mode = 'error:429';
  r = await place(c1, { requestId: String(rid++) });
  e = await event(r.orderId, 'NEW_ORDER');
  check('a busy service (429) is a refusal that may be tried again', e.status === 'FAILED' && e.retry === true && /Pretend refusal 429/.test(e.error), e);
  meta.mode = 'ok';

  console.log('— the daily total');
  await save({ adminNewOrder: true });
  const before = await used();
  process.env.WHATSAPP_ALERT_DAILY_CAP = String(before + 2);
  m = mark();
  const ids = [];
  for (let i = 0; i < 3; i++) ids.push((await place(c1)).orderId);
  check('after the daily total the rest are not sent and the order still goes through', sent(m).length === 2 && ids.every(Boolean), sent(m));
  e = await event(ids[2], 'NEW_ORDER');
  check('the one not sent says why, and the day\'s count stopped at the total', e.status === 'SKIPPED' && /limit/.test(e.error) && (await used()) === before + 2, { e, count: await used() });
  delete process.env.WHATSAPP_ALERT_DAILY_CAP;

  console.log('— the test button');
  await save({ adminNewOrder: true, customerPacked: true });
  const eventsBefore = await eventsCount();
  m = mark();
  r = await op(boss, 'WA_ALERTS_TEST');
  calls = sent(m);
  check('it sends the four messages, with made-up details, to the admin\'s own number only', r.success && r.results.length === 4 && r.results.every((x) => x.result === 'SENT') && calls.length === 4 && calls.every((c) => c.to === '91' + adminNo), { r, calls });
  check('the made-up code is 0000, in the code message only, and nothing is recorded as an order alert', calls.filter((c) => c.params.includes('0000')).length === 1 && calls[2].name === 'gd_delivery_code' && calls[2].params[0] === '0000' && (await eventsCount()) === eventsBefore, calls);
  await op(boss, 'WA_ALERTS_TEST');
  await op(boss, 'WA_ALERTS_TEST');
  r = await op(boss, 'WA_ALERTS_TEST');
  check('it can be pressed 3 times in 10 minutes, not more', !r.success && /Too many/.test(r.error), r);
  delete process.env.FAST2SMS_WHATSAPP_KEY;
  r = await op(boss, 'WA_STATUS');
  check('with the server settings missing the admin screen says what is missing', r.alerts.missing.join() === 'FAST2SMS_WHATSAPP_KEY', r.alerts.missing);
  r = await op(boss, 'STORE_STATUS');
  check('and customers are not told to expect WhatsApp messages', r.success && r.whatsappAlerts === false, r);
  m = mark();
  r = await place(c1);
  check('an order still goes through and nothing is sent', r.success && sent(m).length === 0, r);
  Object.assign(process.env, { FAST2SMS_WHATSAPP_KEY: 'test-key' });

  console.log('— an order placed before the customer messages were switched on is not messaged');
  await save({ adminNewOrder: true });
  check('turning every customer message off clears the starting time', (await settingsDoc()).customerSince === '', await settingsDoc());
  const early = (await place(c3)).orderId;
  r = await save({ adminNewOrder: true, customerPacked: true, customerCode: true, customerDelivered: true });
  const since1 = (await settingsDoc()).customerSince;
  check('turning them on sets the starting time', r.success && Number.isFinite(Date.parse(since1)) && Date.parse(since1) >= Date.parse((await get(early)).createdAt), since1);
  check('the warehouse packs the earlier order', (await pack(early)) === 'ok');
  m = mark();
  r = await op(wh, 'NOTIFY_PACKED', { orderId: early });
  check('its customer gets nothing: packed and code are skipped, with the reason', r.success && r.alerts.PACKED === 'SKIPPED' && r.alerts.CODE === 'SKIPPED' && sent(m).length === 0 && /before WhatsApp messages to customers were switched on/.test((await event(early, 'PACKED')).error), { r, calls: sent(m) });
  check('and nor is the delivered message', (await accept(early)) === 'ok' && (await op(rider, 'COMPLETE_ORDER', { orderId: early, code: (await secretOf(early)).code })).success && (await event(early, 'DELIVERED')).status === 'SKIPPED' && sent(m).length === 0, await event(early, 'DELIVERED'));
  const late = (await place(c3)).orderId;
  check('an order placed after they were switched on is messaged as usual', (await pack(late)) === 'ok');
  m = mark();
  r = await op(wh, 'NOTIFY_PACKED', { orderId: late });
  check('packed and the code go to its customer', r.success && r.alerts.PACKED === 'SENT' && r.alerts.CODE === 'SENT' && sent(m).length === 2 && sent(m).every((c) => c.to === '91' + c3.phone), { r, calls: sent(m) });
  await save({ adminNewOrder: false, customerPacked: true, customerCode: false, customerDelivered: true, marathi: true });
  check('saving again while some are on keeps the starting time', (await settingsDoc()).customerSince === since1, await settingsDoc());
  check('the admin was still told about the earlier order when it was placed', (await event(early, 'NEW_ORDER')).status === 'SENT' && (await event(late, 'NEW_ORDER')).status === 'SENT');
  await save({ adminNewOrder: true });
  const earlierStill = (await place(c3)).orderId;
  r = await save({ adminNewOrder: true, customerPacked: true });
  check('off and on again starts the time afresh, so the order placed while they were off is not messaged either', (await settingsDoc()).customerSince > since1 && (await pack(earlierStill)) === 'ok' && (await op(wh, 'NOTIFY_PACKED', { orderId: earlierStill })).alerts.PACKED === 'SKIPPED', await settingsDoc());

  console.log('— what the admin screen shows');
  r = await op(boss, 'WA_STATUS');
  const shown = JSON.stringify(r.alerts.recent);
  check('the latest alerts are listed, newest first, by order number and the last 4 digits only', r.alerts.recent.length === 15 && r.alerts.recent.every((x) => x.kind && x.status && x.at) && r.alerts.recent[0].at >= r.alerts.recent[14].at && !shown.includes(c1.phone) && !shown.includes(adminNo), r.alerts.recent[0]);

  console.log('— the message texts');
  check('a line break, tab or run of spaces inside a value is flattened and a blank value is "-"', WA.clean('a\n\tb    c') === 'a b c' && WA.clean('') === '-' && WA.clean('  ') === '-' && WA.clean('x'.repeat(500), 50).length === 50);
  const slot = 'Morning delivery 5:30 AM – 7:30 AM (2026-12-23)';
  check('the round is shown with a short date, in English or Marathi', WA.slotText({ slot }, 'en') === 'Morning delivery 5:30 AM – 7:30 AM (23 Dec)' && WA.slotText({ slot }, 'mr') === 'सकाळची डिलिव्हरी 5:30 AM – 7:30 AM (23 Dec)' && WA.slotText({ slot: 'Instant Delivery (15 Mins)' }, 'mr') === 'झटपट डिलिव्हरी (15 मिनिटे)', WA.slotText({ slot }, 'mr'));
  const S = await WA.readSettings(db);
  const nameless = WA.messageFor('PACKED', { customerName: '', orderNumber: 'GD-ORD-9', slot }, '', S, 'en');
  const namelessMr = WA.messageFor('DELIVERED', { customerName: '  ', orderNumber: 'GD-ORD-9', totalAmount: 250.5 }, '', S, 'mr');
  check('a customer without a name is greeted as "Customer" / "ग्राहक", and an amount keeps its paise only when it has them', nameless.params[0] === 'Customer' && namelessMr.params[0] === 'ग्राहक' && namelessMr.params[2] === '250.50', { nameless, namelessMr });

  console.log(`\n${total - bad} of ${total} passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
