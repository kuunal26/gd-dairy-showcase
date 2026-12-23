// Cash on delivery and the rider's cash balance (HANDOVER.md 11ee).
// Checks: placing a cash order (limits, repeats, what is stored), cancelling it, the warehouse and the rider handling it
// under the database rules, the rider confirming the cash at the door, the rider's cash balance and ledger, who may read
// them (never write), the warehouse recording cash received (partial, full, repeated, too much), the admin's correction,
// and that wallet orders are untouched. Needs only the emulators, and srv/api from prep-e2e.sh (no local.js).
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
const realFetch = global.fetch;
global.fetch = async (url, opts) => String(url).includes('fast2sms.com') ? { ok: true, json: async () => ({ return: true }) } : realFetch(url, opts);

const R = require('./api/_rules');
R.INSTANT_DELIVERY = false; // production setting: orders wait for the next round
const wallet = require('./api/wallet-action');
const ops = require('./api/ops');
const verifyOtp = require('./api/verify-otp');
const { getFirebaseAdmin } = require('./api/_firebaseAdmin');

async function call(handler, body, token) {
  let status = 200, data;
  const res = { setHeader() {}, status(c) { status = c; return this; }, json(d) { data = d; return this; }, end() { return this; } };
  await handler({ method: 'POST', headers: { origin: 'https://gddairy.in', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body }, res);
  return { status, ...data };
}
let n = 0;
function client() {
  const app = initializeApp({ apiKey: 'x', projectId: 'demo-preview', authDomain: 'demo-preview.invalid' }, 'cod' + n++);
  const auth = A.initializeAuth(app, { persistence: A.inMemoryPersistence });
  A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = F.getFirestore(app);
  F.connectFirestoreEmulator(db, '127.0.0.1', 8086);
  return { auth, db };
}
let bad = 0, total = 0;
const check = (label, ok, extra) => { total++; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', label, ok ? '' : JSON.stringify(extra)?.slice(0, 300)); };
const code = async (fn) => { try { await fn(); return 'ok'; } catch (e) { return e.code || e.message; } };
// A 1 x 1 pixel picture (the server wants a photo with a failed delivery), written in two pieces so the save check
// for keys does not mistake the long run of letters for one.
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4' + '2mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

(async () => {
  F.setLogLevel('silent');
  const { adminDb: db, adminAuth } = getFirebaseAdmin();
  for (const c of ['users', 'orders', 'order_secrets', 'counters', 'rate_limits', 'rider_earnings', 'wallet_transactions', 'payment_claims', 'rider_cash', 'rider_cash_balance', 'staff_roles', 'staff_credentials'])
    for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  const stamp = String(Date.now()).slice(-9);

  const customer = async (phone, balance) => {
    const otp = await call(verifyOtp, { phone, code: '123456' });
    const c = client(); await A.signInWithCustomToken(c.auth, otp.firebaseCustomToken);
    c.uid = c.auth.currentUser.uid; c.token = () => c.auth.currentUser.getIdToken();
    await db.collection('users').doc(c.uid).update({ walletBalance: balance, name: 'Cust ' + phone.slice(-4) });
    return c;
  };
  const staff = async (role, id, phone) => {
    const c = client(); const email = `${phone}@staff.gddairy.in`;
    await A.createUserWithEmailAndPassword(c.auth, email, 'local-test-only-1');
    const uid = c.auth.currentUser.uid;
    await db.collection('staff_roles').doc(uid).set({ authUid: uid, staffDocId: id, role, isActive: true });
    await db.collection('staff_credentials').doc(id).set({ id, role, name: 'Staff ' + id, phone });
    c.token = () => c.auth.currentUser.getIdToken(); c.id = id; return c;
  };
  const adminEmail = 'owner@example.com';
  let au; try { au = await adminAuth.getUserByEmail(adminEmail); } catch { au = await adminAuth.createUser({ email: adminEmail, password: 'local-test-only-1', emailVerified: true }); }
  await adminAuth.updateUser(au.uid, { password: 'local-test-only-1', emailVerified: true });
  const boss = client(); await A.signInWithEmailAndPassword(boss.auth, adminEmail, 'local-test-only-1');
  boss.token = () => boss.auth.currentUser.getIdToken();

  const c1 = await customer('9' + stamp, 0);     // no wallet money at all: cash on delivery must not need any
  const c2 = await customer('8' + stamp, 500);
  const c3 = await customer('7' + stamp, 100);
  const c4 = await customer('6' + stamp, 0);
  const rider = await staff('RIDER', 'r1', '9100' + stamp.slice(0, 6));
  const rider2 = await staff('RIDER', 'r2', '9200' + stamp.slice(0, 6));
  const wh = await staff('WAREHOUSE', 'w1', '9300' + stamp.slice(0, 6));
  const bal = async (c) => (await db.collection('users').doc(c.uid).get()).data().walletBalance;
  const op = async (who, action, body = {}) => call(ops, { action, ...body }, await who.token());
  const near = { lat: 17.69, lng: 74.01 };
  let rid = 1900000000000000;
  const cod = async (c, items, extra = {}) => call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'COD', requestId: String(rid++), address: 'Flat 1, Test Society, Satara', pin: near, slot: 'Next delivery round', items, ...extra }, await c.token());
  const milk = (q) => [{ productId: '0', unit: '1 Litre', quantity: q }];
  const get = async (id) => (await db.collection('orders').doc(id).get()).data();
  const owed = async (id) => (await db.collection('rider_cash_balance').doc(id).get()).data()?.owed;
  const ledger = async (id) => (await db.collection('rider_cash').where('riderId', '==', id).get()).docs.map((d) => d.data());
  // The real steps a warehouse screen and a rider screen take (database rules apply to both).
  const ref = (who, id) => F.doc(who.db, 'orders', id);
  const pack = (id) => code(() => F.runTransaction(wh.db, async (t) => {
    const cur = (await t.get(ref(wh, id))).data();
    if (!['PLACED', 'PREPARING'].includes(cur.orderStatus)) throw new Error('already packed');
    t.update(ref(wh, id), { orderStatus: 'PACKED', status: 'Order packed · awaiting rider pickup', packed: true, packedAt: new Date().toISOString(), assignedRiderId: null, assignedRiderName: 'Pending Rider Dispatch', assignedRiderPhone: '', assignedRiderVehicle: '', assignedRiderRating: null, riderLocation: null });
  }));
  const accept = (who, id, name, phone) => code(() => F.runTransaction(who.db, async (t) => {
    t.update(ref(who, id), { orderStatus: 'OUT_FOR_DELIVERY', status: `Out for Delivery with ${name}`, assignedRiderId: who.id, assignedRiderName: name, assignedRiderPhone: phone, assignedRiderVehicle: '', acceptedAt: new Date().toISOString() });
  }));
  const codeOf = async (id) => (await db.collection('order_secrets').doc(id).get()).data().code;

  console.log('— placing a cash on delivery order');
  let r = await cod(c1, milk(3));
  let o = r.success && await get(r.orderId);
  const first = r.orderId;
  check('a customer with ₹0 in the wallet can place a cash order (3 × cow milk = ₹219)', r.success && o.totalAmount === 219 && (await bal(c1)) === 0, r);
  check('it is stored as COD and unpaid, waiting in the warehouse queue', o && o.paymentMethod === 'COD' && o.paymentStatus === 'PENDING' && o.orderStatus === 'PREPARING' && o.packed === false && o.paymentReference === '', o);
  check('no payment record and no wallet line were made, the doorstep code was', (await db.collection('payment_claims').get()).empty && (await db.collection('wallet_transactions').where('customerId', '==', c1.uid).get()).empty && /^\d{4}$/.test(await codeOf(first)));
  check('the order keeps its round and no delivery fee', o && o.deliveryType === 'SCHEDULED_ROUND' && o.deliveryFee === 0, o);
  const sameId = String(rid - 1);
  const again = await call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'COD', requestId: sameId, address: 'Flat 1, Test Society, Satara', pin: near, slot: 'x', items: milk(3) }, await c1.token());
  check('sending the same checkout again makes no second order', again.success && again.alreadyPlaced === true && again.orderId === first, again);

  console.log('— the limits');
  r = await cod(c2, [{ productId: '18', unit: '1 kg', quantity: 1 }]);
  check('exactly ₹3,000 (the limit) is allowed', r.success && (await get(r.orderId)).totalAmount === 3000, r);
  const big = r.orderId;
  r = await cod(c3, [{ productId: '18', unit: '500 g', quantity: 3 }]);
  check('above ₹3,000 is refused, with the reason in words', r.status === 400 && /up to ₹3000/.test(r.error), r);
  r = await cod(c3, [{ productId: '6', unit: '200 mL', quantity: 1 }]);
  check('the ₹50 minimum applies', r.status === 400 && /minimum/.test(r.error), r);
  r = await cod(c3, milk(1), { pin: { lat: 17.75, lng: 74.01 } });
  check('outside 4 km is refused', r.status === 400 && /4 km/.test(r.error), r);
  r = await cod(c3, milk(1), { pin: null });
  check('no map pin is refused', r.status === 400 && /location/.test(r.error), r);
  r = await cod(c3, milk(1), { expectedTotal: 90 });
  check('a screen showing another total is refused (prices moved)', r.status === 400 && r.code === 'PRICE_CHANGED', r);
  r = await cod(c3, milk(1), { paymentMethod: 'CASH' });
  check('an unknown payment method is refused', r.status === 400 && /payment method/.test(r.error), r);
  r = await cod(c1, milk(1));
  check('a second waiting cash order is allowed', r.success, r);
  const second = r.orderId;
  r = await cod(c1, milk(1));
  check('a third is refused until one has arrived', r.status === 400 && /already have cash on delivery orders waiting/.test(r.error), r);
  const retry = await call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'COD', requestId: sameId, address: 'Flat 1, Test Society, Satara', pin: near, slot: 'x', items: milk(3) }, await c1.token());
  check('a retry of an order already made is not refused for the limit', retry.success && retry.alreadyPlaced === true, retry);
  const cancelled = await op(c1, 'CANCEL_ORDER', { orderId: second });
  const wasCancelled = await get(second);
  check('cancelling an unpaid cash order refunds nothing and says only "Cancelled"', cancelled.success && cancelled.refund === 0 && (await bal(c1)) === 0 && wasCancelled.orderStatus === 'CANCELLED' && wasCancelled.status === 'Cancelled' && wasCancelled.refundedAmount === 0, { cancelled, wasCancelled });
  r = await cod(c1, milk(1));
  check('after a cancel there is room for another', r.success, r);
  const third = r.orderId;
  const wal = await call(wallet, { action: 'PLACE_ORDER', paymentMethod: 'WALLET', requestId: String(rid++), address: 'Flat 1, Test Society, Satara', pin: near, slot: 'x', items: milk(1) }, await c2.token());
  check('a wallet order still works the old way (paid, wallet debited)', wal.success && (await get(wal.orderId)).paymentStatus === 'PAID' && (await bal(c2)) === 500 - 73 - 0, wal);

  console.log('— the warehouse and the rider handle a cash order (database rules)');
  check('the warehouse packs it', (await pack(first)) === 'ok');
  check('the warehouse can pack the ₹3,000 one and the third one too', (await pack(big)) === 'ok' && (await pack(third)) === 'ok');
  check('the first rider accepts it', (await accept(rider, first, 'Staff r1', '9000000001')) === 'ok');
  check('a second rider cannot take it', (await code(() => F.updateDoc(ref(rider2, first), { orderStatus: 'OUT_FOR_DELIVERY', assignedRiderId: 'r2', status: 'x' }))) === 'permission-denied');
  check('the rider cannot mark it paid or delivered from the app', (await code(() => F.updateDoc(ref(rider, first), { paymentStatus: 'PAID' }))) === 'permission-denied' && (await code(() => F.updateDoc(ref(rider, first), { orderStatus: 'DELIVERED' }))) === 'permission-denied');
  check('the warehouse cannot mark an order paid either', (await code(() => F.updateDoc(ref(wh, third), { paymentStatus: 'PAID' }))) === 'permission-denied');
  check('the customer cannot mark it paid', (await code(() => F.updateDoc(ref(c1, first), { paymentStatus: 'PAID' }))) === 'permission-denied');
  check('it is still unpaid', (await get(first)).paymentStatus === 'PENDING');

  console.log('— the rider collects the cash');
  const pin = await codeOf(first);
  r = await op(rider, 'COMPLETE_ORDER', { orderId: first, code: pin });
  check('the right code without confirming the cash is refused, naming the amount', !r.success && /Collect ₹219 in cash/.test(r.error) && (await get(first)).orderStatus === 'OUT_FOR_DELIVERY', r);
  r = await op(rider, 'COMPLETE_ORDER', { orderId: first, code: pin, cashCollected: 'yes' });
  check('"yes" is not a confirmation (it must be exactly true)', !r.success, r);
  r = await op(rider, 'COMPLETE_ORDER', { orderId: first, code: '0000', cashCollected: true });
  check('a wrong doorstep code is refused even with the cash confirmed', !r.success && (await get(first)).orderStatus === 'OUT_FOR_DELIVERY' && (await owed('r1')) === undefined, r);
  r = await op(rider2, 'COMPLETE_ORDER', { orderId: first, code: pin, cashCollected: true });
  check("another rider cannot complete this rider's order", !r.success, r);
  const coinsBefore = (await db.collection('users').doc(c1.uid).get()).data().coins || 0;
  r = await op(rider, 'COMPLETE_ORDER', { orderId: first, code: pin, cashCollected: true });
  o = await get(first);
  check('the right code with the cash confirmed delivers it and marks it PAID', r.success && o.orderStatus === 'DELIVERED' && o.paymentStatus === 'PAID' && o.paymentMethod === 'COD', { r, o });
  check("the rider's cash balance is -₹219 (owed 219), with the rider's name and phone", (await owed('r1')) === 219 && (await db.collection('rider_cash_balance').doc('r1').get()).data().riderName === 'Staff r1' && (await db.collection('rider_cash_balance').doc('r1').get()).data().riderPhone === '9000000001', await db.collection('rider_cash_balance').doc('r1').get().then((d) => d.data()));
  const lines = await ledger('r1');
  check('one ledger line: collected ₹219 for this order, balance after 219', lines.length === 1 && lines[0].type === 'COLLECTED' && lines[0].change === 219 && lines[0].balanceAfter === 219 && lines[0].orderId === first && lines[0].orderNumber === o.orderNumber, lines);
  check('the rider still earns the ₹20 delivery pay, the customer gets coins', (await db.collection('rider_earnings').where('riderId', '==', 'r1').get()).docs.reduce((s, d) => s + d.data().amount, 0) === 20 && ((await db.collection('users').doc(c1.uid).get()).data().coins || 0) === coinsBefore + 219);
  r = await op(rider, 'COMPLETE_ORDER', { orderId: first, code: pin, cashCollected: true });
  check('pressing it a second time changes nothing (no second ledger line)', r.success && (await owed('r1')) === 219 && (await ledger('r1')).length === 1, r);

  console.log('— a delivered wallet order needs no cash confirmation and adds nothing');
  const walOrder = wal.orderId;
  await pack(walOrder); await accept(rider, walOrder, 'Staff r1', '9000000001');
  r = await op(rider, 'COMPLETE_ORDER', { orderId: walOrder, code: await codeOf(walOrder) });
  check('delivered, and the cash balance is still 219', r.success && (await get(walOrder)).orderStatus === 'DELIVERED' && (await owed('r1')) === 219, r);

  console.log('— a second cash order adds to the balance; a failed one adds nothing');
  r = await accept(rider, third, 'Staff r1', '9000000001');
  r = await op(rider, 'FAIL_ORDER', { orderId: third, fault: 'CUSTOMER', reason: 'Nobody at home', photo: PHOTO });
  o = await get(third);
  check('not delivered (customer was away): no cash, no refund, the order stays unpaid', r.success && o.orderStatus === 'FAILED' && o.paymentStatus === 'PENDING' && o.refundedAmount === 0 && o.status === 'Not delivered' && (await owed('r1')) === 219, { r, o });
  r = await accept(rider, big, 'Staff r1', '9000000001');
  r = await op(rider, 'COMPLETE_ORDER', { orderId: big, code: await codeOf(big), cashCollected: true });
  check('the ₹3,000 order delivered: the balance is 219 + 3000 = 3219', r.success && (await owed('r1')) === 3219 && (await ledger('r1')).length === 2, r);

  console.log('— who can read the cash records (and nobody can write them)');
  const read = (who, path) => code(() => F.getDoc(F.doc(who.db, ...path)));
  check('the rider reads their own balance and ledger', (await read(rider, ['rider_cash_balance', 'r1'])) === 'ok' && (await F.getDocs(F.query(F.collection(rider.db, 'rider_cash'), F.where('riderId', '==', 'r1')))).size === 2);
  check("another rider cannot read it, nor its ledger", (await read(rider2, ['rider_cash_balance', 'r1'])) === 'permission-denied' && (await code(() => F.getDocs(F.query(F.collection(rider2.db, 'rider_cash'), F.where('riderId', '==', 'r1'))))) === 'permission-denied');
  check('the warehouse and the admin read every rider', (await read(wh, ['rider_cash_balance', 'r1'])) === 'ok' && (await F.getDocs(F.collection(wh.db, 'rider_cash'))).size === 2 && (await F.getDocs(F.collection(boss.db, 'rider_cash_balance'))).size === 1);
  check("a customer cannot read a rider's cash", (await read(c1, ['rider_cash_balance', 'r1'])) === 'permission-denied' && (await code(() => F.getDocs(F.collection(c1.db, 'rider_cash')))) === 'permission-denied');
  const entry = (await db.collection('rider_cash').where('riderId', '==', 'r1').get()).docs[0].id;
  const writes = [];
  for (const [who, name] of [[rider, 'the rider'], [wh, 'the warehouse'], [boss, 'the admin'], [c1, 'a customer']]) {
    writes.push([name, await code(() => F.setDoc(F.doc(who.db, 'rider_cash_balance', 'r1'), { owed: 0 })), await code(() => F.updateDoc(F.doc(who.db, 'rider_cash', entry), { change: 1 })), await code(() => F.deleteDoc(F.doc(who.db, 'rider_cash', entry))), await code(() => F.setDoc(F.doc(who.db, 'rider_cash', 'forged'), { riderId: 'r1', change: -5000 }))]);
  }
  check('no app can change the balance or the ledger (not even the admin)', writes.every((w) => w.slice(1).every((x) => x === 'permission-denied')), writes);
  check('the balance is still 3219 after those attempts', (await owed('r1')) === 3219);

  console.log('— the warehouse records cash received');
  const dep = (who, body) => op(who, 'RECEIVE_RIDER_CASH', body);
  r = await dep(rider, { riderId: 'r1', amount: 100 });
  check('a rider cannot record cash received (not even for themselves)', !r.success && /not allowed/.test(r.error) && (await owed('r1')) === 3219, r);
  r = await dep(c1, { riderId: 'r1', amount: 100 });
  check('a customer cannot', !r.success && (await owed('r1')) === 3219, r);
  for (const amt of [0, -50, 'abc', null, 12.345, 600000, NaN]) {
    r = await dep(wh, { riderId: 'r1', amount: amt });
    check(`an amount of ${amt === null ? 'nothing' : amt} is refused`, !r.success && (await owed('r1')) === 3219, r);
  }
  r = await dep(wh, { riderId: '../x', amount: 10 });
  check('an odd rider id is refused', !r.success, r);
  r = await dep(wh, { riderId: 'r2', amount: 10 });
  check('a rider with no cash has nothing to hand over', !r.success && /no cash to hand over/.test(r.error), r);
  r = await dep(wh, { riderId: 'r1', amount: 3300 });
  check('more than the rider holds is refused, naming what is held', !r.success && /₹3219 to hand over, not ₹3300/.test(r.error) && (await owed('r1')) === 3219, r);
  const req = String(rid++);
  r = await dep(wh, { riderId: 'r1', amount: 1000, requestId: req, note: 'morning cash' });
  check('₹1,000 received: the balance falls to 2219', r.success && r.owed === 2219 && (await owed('r1')) === 2219, r);
  r = await dep(wh, { riderId: 'r1', amount: 1000, requestId: req });
  check('the same request again (a double tap) is recorded once', r.success && r.already === true && (await owed('r1')) === 2219 && (await ledger('r1')).filter((l) => l.type === 'DEPOSITED').length === 1, r);
  const deposit = (await ledger('r1')).find((l) => l.type === 'DEPOSITED');
  check('the ledger line says who received it and why', deposit.change === -1000 && deposit.balanceAfter === 2219 && deposit.by === 'Staff w1' && deposit.note === 'morning cash', deposit);
  r = await dep(wh, { riderId: 'r1', amount: 2219 });
  check('the rest is received: the rider is back to normal (₹0 owed)', r.success && r.owed === 0 && (await owed('r1')) === 0, r);
  const bd = (await db.collection('rider_cash_balance').doc('r1').get()).data();
  check('the totals add up: collected 3219, handed over 3219', bd.collectedTotal === 3219 && bd.depositedTotal === 3219, bd);
  r = await dep(wh, { riderId: 'r1', amount: 1 });
  check('nothing more can be received once it is zero', !r.success && /no cash to hand over/.test(r.error), r);
  const partial = await dep(boss, { riderId: 'r1', amount: 5 });
  check('(the admin can record cash received too, but not above what is held)', !partial.success, partial);

  console.log("— the admin puts a mistake right");
  r = await op(wh, 'ADJUST_RIDER_CASH', { riderId: 'r1', amount: 50, note: 'short' });
  check('only the admin may correct a balance', !r.success && /administrator/.test(r.error), r);
  r = await op(boss, 'ADJUST_RIDER_CASH', { riderId: 'r1', amount: 50, note: 'Cash was ₹50 short on 22 Dec' });
  check('+₹50 (cash short): the rider owes 50', r.success && r.owed === 50 && (await owed('r1')) === 50, r);
  r = await op(boss, 'ADJUST_RIDER_CASH', { riderId: 'r1', amount: -20, note: 'part found' });
  check('-₹20: 30', r.success && r.owed === 30, r);
  r = await op(boss, 'ADJUST_RIDER_CASH', { riderId: 'r1', amount: -100, note: 'too much' });
  check('a correction cannot take the balance below ₹0', !r.success && /below ₹0/.test(r.error) && (await owed('r1')) === 30, r);
  r = await op(boss, 'ADJUST_RIDER_CASH', { riderId: 'r1', amount: 10, note: '' });
  check('a reason is required', !r.success && /why/.test(r.error), r);
  r = await op(boss, 'ADJUST_RIDER_CASH', { riderId: 'r1', amount: 0, note: 'nothing' });
  check('an amount of 0 is refused', !r.success, r);
  r = await op(boss, 'ADJUST_RIDER_CASH', { riderId: 'w1', amount: 10, note: 'wrong person' });
  check('only a rider can be corrected', !r.success && /rider/.test(r.error), r);
  r = await dep(boss, { riderId: 'r1', amount: 30 });
  check('the admin receives the last ₹30: zero again', r.success && (await owed('r1')) === 0, r);
  const kinds = (await ledger('r1')).map((l) => l.type).sort().join(',');
  check('the ledger kept every step (2 collected, 3 received, 2 corrections)', kinds === 'ADJUSTED,ADJUSTED,COLLECTED,COLLECTED,DEPOSITED,DEPOSITED,DEPOSITED', kinds);

  console.log(`\n${total - bad} of ${total} passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
