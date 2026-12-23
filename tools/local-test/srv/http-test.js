// HTTP-level checks of the batch-2 server changes: sign-in and ownership, limits that survive a restart,
// plain error messages, origin checks. Runs against the emulators and the local copy of the server (local.js
// on :8787). Nothing real is touched.
//   node http-test.js 1      (then restart local.js)      node http-test.js 2
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8086';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const crypto = require('crypto');
const fs = require('fs');
const { execSync } = require('child_process');
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-preview' });
const db = admin.firestore();

const API = 'http://localhost:8787/api';
const PROJECT = '/path/to/repo';
const PAYMENTS = __dirname + '/fake-payments.json';
const phase = process.argv[2] || '1';
const results = [];
const check = (name, ok, extra = '') => {
  results.push(ok);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
};
const setPayments = (o, flags = {}) => fs.writeFileSync(PAYMENTS, JSON.stringify({ ...o, __flags: flags }));
const keyDoc = (key) => crypto.createHash('sha256').update(key).digest('hex');
const LEAK = /GATEWAY-SECRET-WORDING/;

async function tokenFor(uid) {
  const custom = await admin.auth().createCustomToken(uid);
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=x', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  return (await r.json()).idToken;
}
async function customer(phone, name) {
  const uid = `cust_${phone}`;
  try { await admin.auth().deleteUser(uid); } catch {}
  await admin.auth().createUser({ uid, email: `${phone}@customer.gddairy.in`, emailVerified: true });
  await db.collection('users').doc(uid).set({ id: uid, name, phone, role: 'CUSTOMER', walletBalance: 0, createdAt: new Date().toISOString() });
  return { uid, phone, name, token: await tokenFor(uid) };
}
async function staffMember(phone) {
  const uid = `staff_${phone}`;
  try { await admin.auth().deleteUser(uid); } catch {}
  await admin.auth().createUser({ uid, email: `${phone}@staff.gddairy.in`, emailVerified: true });
  return { uid, phone, token: await tokenFor(uid) };
}
const call = (method, path, body, headers = {}) =>
  fetch(`${API}/${path}`, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })
    .then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})), headers: r.headers }));
const post = (path, body, headers) => call('POST', path, body, headers);
const get = (path, headers) => call('GET', path, undefined, headers);
const bearer = (c) => ({ Authorization: `Bearer ${c.token}` });
const ip = (n) => ({ 'x-forwarded-for': `10.20.${phase}.${n}` });

const cartOK = [{ productId: '0', unit: '1 Litre', quantity: 1 }]; // Cow Milk ₹73, free delivery with the round
const orderOf = (extra = {}) => ({ items: cartOK, address: 'Flat 4, Test Society, near Radhika Road', slot: 'Instant Delivery (15 Mins)', pin: { lat: 17.6977, lng: 74.0225 }, customerName: 'Pay Tester', ...extra });
const pay = (c, id, extra = {}) => ({ amount: 73, orderId: id, customer: { id: c.uid, name: c.name, phone: c.phone }, order: orderOf(), ...extra });

(async () => {
  if (phase === '1') {
    for (const c of ['pending_payments', 'orders', 'order_secrets', 'counters', 'rate_limits', 'payment_claims', 'wallet_transactions'])
      for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
    setPayments({});

    // ─── removed files and callers ───
    for (const f of ['verify-admin.js', 'staff-password.js', 'verify-kyc.js'])
      check(`${f} is gone from the server`, !fs.existsSync(`${PROJECT}/apps/cashfree-proxy/api/${f}`));
    const callers = execSync(`grep -rlE "/(verify-admin|staff-password|verify-kyc)([^A-Za-z-]|$)|api/(verify-admin|staff-password|verify-kyc)" ${PROJECT}/apps/web-app/src || true`).toString().trim();
    check('nothing in the app calls the removed endpoints', callers === '', callers);

    // ─── origin and method ───
    let r = await fetch(`${API}/send-otp`, { method: 'OPTIONS', headers: { Origin: 'https://gddairy.in' } });
    check('preflight from the site is allowed', r.status === 200 && r.headers.get('access-control-allow-origin') === 'https://gddairy.in');
    r = await post('send-otp', { phone: '9000000801' }, { Origin: 'https://evil.example', ...ip(1) });
    check('a page on another site is refused (send-otp)', r.status === 403);
    r = await get('verify-order?orderId=gd_ord_http_0001', { Origin: 'https://evil.example' });
    check('a page on another site is refused (verify-order)', r.status === 403);
    r = await get('send-otp', ip(1));
    check('GET on send-otp is refused', r.status === 405);

    // ─── verify-order: sign-in, ownership, minimal answer ───
    const A = await customer('9000000811', 'Verify A');
    const B = await customer('9000000812', 'Verify B');
    const idA = 'gd_ord_http_v001';
    setPayments({
      [idA]: { order_amount: 73, cf_order_id: 77, customer_details: { customer_id: A.uid, customer_phone: A.phone, customer_name: 'Secret Name', customer_email: 'secret@example.com' } },
      gd_ba_http_v001: { order_amount: 500, customer_details: { customer_id: 'ba_x', customer_phone: '9111111111', customer_name: 'Secret Name' } },
      gd_wallet_http_v001: { order_amount: 200, customer_details: { customer_id: 'someone_else', customer_phone: A.phone, customer_name: 'Secret Name' } },
    });
    r = await get(`verify-order?orderId=${idA}`);
    check('verify-order without sign-in is refused', r.status === 401 && r.body.paid === false, JSON.stringify(r.body));
    r = await get(`verify-order?orderId=${idA}`, { Authorization: 'Bearer not-a-token' });
    check('a made-up token is refused', r.status === 401);
    r = await get(`verify-order?orderId=${idA}`, bearer(A));
    const shown = JSON.stringify(r.body);
    check('the owner sees the payment as paid', r.status === 200 && r.body.paid === true && r.body.order_amount === 73 && r.body.order_status === 'PAID', shown);
    check('no name, phone or email in the answer', !/Secret Name|secret@example|9000000811|customer_/.test(shown), shown);
    check('only the fields the app needs', Object.keys(r.body).every((k) => ['success', 'paid', 'order_status', 'order_id', 'cf_order_id', 'order_amount', 'order_currency'].includes(k)), Object.keys(r.body).join());
    r = await get(`verify-order?orderId=${idA}`, bearer(B));
    check("another customer cannot ask about someone's payment", r.status === 403 && r.body.paid === false, JSON.stringify(r.body));
    r = await post('verify-order', { orderId: idA }, bearer(A));
    check('POST works for the owner too', r.status === 200 && r.body.paid === true);
    r = await get('verify-order?orderId=gd_wallet_http_v001', bearer(A));
    check("a top-up made with the customer's own number is theirs", r.status === 200 && r.body.paid === true, JSON.stringify(r.body));
    r = await get('verify-order?orderId=gd_wallet_http_v001', bearer(B));
    check("…and not another customer's", r.status === 403);
    r = await get('verify-order?orderId=gd_ba_http_v001', bearer(B));
    check('associate fee: any signed-in account may check, and sees no payer details', r.status === 200 && r.body.paid === true && !/Secret Name|9111111111/.test(JSON.stringify(r.body)));
    for (const bad of ['abc', 'gd_ord_', 'gd_ord_../x', 'other_shop_123', 'gd_ord_a b c', 'GD_ORD_http'])
      check(`bad payment id "${bad}" is refused`, (await get(`verify-order?orderId=${encodeURIComponent(bad)}`, bearer(A))).status === 400);
    r = await call('PUT', `verify-order?orderId=${idA}`, undefined, bearer(A));
    check('PUT is refused', r.status === 405);
    setPayments({ [idA]: { order_amount: 73, customer_details: { customer_id: A.uid } } }, { failVerify: true });
    r = await get(`verify-order?orderId=${idA}`, bearer(A));
    check('gateway trouble: plain message, no gateway wording', r.status === 502 && !LEAK.test(JSON.stringify(r.body)) && /Could not check/.test(r.body.error), JSON.stringify(r.body));
    setPayments({});

    // 120 checks in 10 minutes are allowed, the 121st is not (and the limit is kept in the database).
    const E = await customer('9000000813', 'Verify E');
    const statuses = [];
    for (let i = 0; i < 120; i++) statuses.push((await get('verify-order?orderId=gd_ord_http_unknown', bearer(E))).status);
    check('120 checks are answered (403 for a payment that is not theirs)', statuses.every((s) => s === 403), [...new Set(statuses)].join());
    r = await get('verify-order?orderId=gd_ord_http_unknown', bearer(E));
    check('the 121st check is slowed down', r.status === 429, String(r.status));

    // ─── create-order: sign-in, cart checks, identity, plain errors ───
    const C = await customer('9000000821', 'Pay Tester');
    const S = await staffMember('7000000821');
    r = await post('create-order', pay(C, 'gd_ord_http_c001'), ip(1));
    check('an order payment without sign-in is refused', r.status === 401, JSON.stringify(r.body));
    r = await post('create-order', pay(C, 'gd_wallet_http_c001'), ip(1));
    check('a top-up without sign-in is refused', r.status === 401);
    r = await post('create-order', pay(C, 'gd_ord_http_c002'), { ...ip(1), Authorization: 'Bearer junk' });
    check('a made-up token is refused', r.status === 401);
    r = await post('create-order', pay(C, 'gd_ord_http_c003'), { ...ip(1), ...bearer(S) });
    check('a staff login cannot pay as a customer', r.status === 401);
    r = await post('create-order', { amount: 500, orderId: 'gd_ba_http_c001', customer: { name: 'Associate', phone: '9000000822' } }, ip(2));
    check('the associate fee still works without sign-in', r.status === 200 && !!r.body.payment_session_id, JSON.stringify(r.body));
    r = await post('create-order', pay(C, 'other_shop_c001'), { ...ip(1), ...bearer(C) });
    check('a payment id from another shop is refused', r.status === 400 && /Invalid orderId/.test(r.body.error || ''), JSON.stringify(r.body));
    r = await post('create-order', pay(C, 'gd_ord_http_c010', { amount: 90 }), { ...ip(1), ...bearer(C) });
    check('amount that does not match the cart is refused', r.status === 400 && /does not match/.test(r.body.error || ''), JSON.stringify(r.body));
    r = await post('create-order', pay(C, 'gd_ord_http_c011', { amount: 159, order: orderOf({ items: [{ productId: '10', unit: '1 kg', quantity: 1 }] }) }), { ...ip(1), ...bearer(C) });
    check('a "coming soon" product is refused before payment', r.status === 400 && /no longer available/.test(r.body.error || ''), JSON.stringify(r.body));
    for (const q of [0, 1.5, 101, -2])
      check(`quantity ${q} is refused before payment`, (await post('create-order', pay(C, 'gd_ord_http_c012', { order: orderOf({ items: [{ productId: '0', unit: '1 Litre', quantity: q }] }) }), { ...ip(1), ...bearer(C) })).status === 400);
    r = await post('create-order', pay(C, 'gd_ord_http_c013', { order: orderOf({ address: { street: 'x', city: 'y', more: 'zzzzzz' } }) }), { ...ip(1), ...bearer(C) });
    check('an address that is not text is refused', r.status === 400 && /complete delivery address/.test(r.body.error || ''), JSON.stringify(r.body));
    r = await post('create-order', pay(C, 'gd_ord_http_c014', { order: orderOf({ address: 'abc' }) }), { ...ip(1), ...bearer(C) });
    check('a very short address is refused', r.status === 400);
    r = await post('create-order', pay(C, 'gd_ord_http_c015', { order: orderOf({ pin: { lat: 19.07, lng: 72.87 } }) }), { ...ip(1), ...bearer(C) });
    check('a pin outside the delivery area is refused', r.status === 400 && !!r.body.error, JSON.stringify(r.body));
    check('nothing was saved and no order number was used by the refused payments',
      (await db.collection('pending_payments').get()).size === 0 &&
      (await db.collection('orders').get()).size === 0 && !(await db.collection('counters').doc('orders').get()).exists);

    r = await post('create-order', pay(C, 'gd_ord_http_c020', { customer: { id: 'someone_else_uid', name: 'Pay Tester', phone: '9111111111' } }), { ...ip(1), ...bearer(C) });
    const sent = JSON.parse(fs.readFileSync(__dirname + '/last-create-order.json', 'utf8'));
    check('good order payment: page created, nothing more in the answer', r.status === 200 && r.body.payment_session_id === 'sess_test' && Object.keys(r.body).sort().join() === 'orderId,payment_session_id,success', JSON.stringify(r.body));
    check('the gateway is told the signed-in account, not the id and number typed into the request', sent.customer_details.customer_id === C.uid && sent.customer_details.customer_phone === C.phone, JSON.stringify(sent.customer_details));
    check('what the payment is for was saved', (await db.collection('pending_payments').doc('gd_ord_http_c020').get()).data()?.uid === C.uid);
    check('creating a payment page does not use up an order number', !(await db.collection('counters').doc('orders').get()).exists);
    r = await post('create-order', pay(C, 'gd_ord_http_c020'), { ...ip(1), ...bearer(C) });
    check('the same checkout asking again is fine', r.status === 200);
    r = await post('create-order', pay(B, 'gd_ord_http_c020'), { ...ip(1), ...bearer(B) });
    check("another customer cannot reuse someone's payment id", r.status === 400, JSON.stringify(r.body));
    setPayments({}, { failCreate: true });
    r = await post('create-order', pay(C, 'gd_ord_http_c021'), { ...ip(1), ...bearer(C) });
    check('gateway refuses: plain message, no gateway wording', r.status === 400 && r.body.error === 'Could not start the payment. Please try again.' && !LEAK.test(JSON.stringify(r.body)), JSON.stringify(r.body));
    check('…and the saved details are removed again', !(await db.collection('pending_payments').doc('gd_ord_http_c021').get()).exists);
    setPayments({});

    // 12 payment pages per customer in 10 minutes, the 13th waits.
    const D = await customer('9000000823', 'Pay D');
    let ok12 = 0;
    for (let i = 1; i <= 12; i++) if ((await post('create-order', pay(D, `gd_ord_http_d${String(i).padStart(2, '0')}`), { ...ip(3), ...bearer(D) })).status === 200) ok12++;
    check('12 payment pages are made', ok12 === 12, String(ok12));
    r = await post('create-order', pay(D, 'gd_ord_http_d13'), { ...ip(3), ...bearer(D) });
    check('the 13th is slowed down, with a plain message', r.status === 429 && /Too many payment attempts/.test(r.body.error || ''), JSON.stringify(r.body));

    // ─── OTP limits and messages ───
    const P1 = '9000000831';
    const sends = [];
    for (let i = 0; i < 5; i++) sends.push((await post('send-otp', { phone: P1 }, ip(10))).status);
    check('a number gets 4 codes in 10 minutes, the 5th is refused', sends.join() === '200,200,200,200,429', sends.join());
    r = await post('send-otp', { phone: '9000000832' }, ip(10));
    check('another number from the same address still works', r.status === 200);
    r = await post('send-otp', { phone: '12345' }, ip(10));
    check('a bad number is refused', r.status === 400);
    const ipSends = [];
    for (let i = 0; i < 13; i++) ipSends.push((await post('send-otp', { phone: `90000008${40 + i}` }, ip(11))).status);
    check('one address gets 12 codes in 10 minutes, the 13th is refused', ipSends.slice(0, 12).every((s) => s === 200) && ipSends[12] === 429, ipSends.join());
    setPayments({}, { failSend: true });
    r = await post('send-otp', { phone: '9000000860' }, ip(12));
    check('SMS gateway refuses: plain message, no gateway wording', r.status === 400 && r.body.error === 'Could not send the code. Please try again.' && !LEAK.test(JSON.stringify(r.body)), JSON.stringify(r.body));
    setPayments({}, { wrongCode: true });
    r = await post('verify-otp', { phone: '9000000861', code: '123456' }, ip(12));
    check('wrong code: plain message, no gateway wording, no sign-in token', r.status === 400 && r.body.error === 'That code is wrong or has expired.' && !LEAK.test(JSON.stringify(r.body)) && !r.body.firebaseCustomToken, JSON.stringify(r.body));
    setPayments({});
    r = await post('verify-otp', { phone: '9000000861', code: '12' }, ip(12));
    check('a code of the wrong length is refused', r.status === 400);

    const P2 = '9000000833';
    const tries = [];
    for (let i = 0; i < 7; i++) tries.push(await post('verify-otp', { phone: P2, code: '123456' }, ip(13)));
    check('a number gets 6 code tries in 10 minutes', tries.slice(0, 6).every((t) => t.status === 200 && t.body.verified === true && typeof t.body.firebaseCustomToken === 'string'), tries.map((t) => t.status).join());
    check('the 7th try is refused with a plain message', tries[6].status === 429 && /Too many OTP verification attempts/.test(tries[6].body.error || '') && !tries[6].body.firebaseCustomToken, JSON.stringify(tries[6].body));

    // ─── the limit helper itself ───
    const sec = require('./api/_security');
    const memoryDb = { collection: () => ({ doc: () => ({}) }), runTransaction: async () => true };
    const answers = [];
    for (let i = 0; i < 3; i++) answers.push(await sec.passesLimits(memoryDb, [['unit_http_key', 2, 60000]]));
    check('limit helper: the third call in the window is limited', answers.join() === 'ok,ok,limited', answers.join());
    const brokenDb = { collection: () => { throw new Error('store down'); } };
    check('limit helper: when the counters cannot be used the answer is "error", never "ok"', (await sec.passesLimits(brokenDb, [['unit_http_key_2', 2, 60000]])) === 'error');
    check('a database-backed counter was written', (await db.collection('rate_limits').doc(keyDoc(`otp_send_phone_${P1}`)).get()).data()?.count === 4);
  } else {
    // ─── after the server was restarted: its memory is empty, only the database remembers ───
    let res = await post('send-otp', { phone: '9000000831' }, ip(20));
    check('after a restart: the number that used its 4 codes is still refused', res.status === 429, String(res.status));
    res = await post('verify-otp', { phone: '9000000833', code: '123456' }, ip(21));
    check('after a restart: the number that used its 6 tries is still refused', res.status === 429, String(res.status));
    const D = await customer('9000000823', 'Pay D');
    res = await post('create-order', pay(D, 'gd_ord_http_d14'), { ...ip(22), ...bearer(D) });
    check('after a restart: the customer who used 12 payment pages is still slowed down', res.status === 429, String(res.status));
    const E = await customer('9000000813', 'Verify E');
    res = await get('verify-order?orderId=gd_ord_http_unknown', bearer(E));
    check('after a restart: the customer who used 120 payment checks is still slowed down', res.status === 429, String(res.status));
    res = await post('send-otp', { phone: '9000000870' }, ip(23));
    check('a fresh number is not affected', res.status === 200, String(res.status));
    const doc = db.collection('rate_limits').doc(keyDoc('otp_send_phone_9000000831'));
    await doc.update({ resetAt: Date.now() - 1000 });
    res = await post('send-otp', { phone: '9000000831' }, ip(24));
    check('when the 10 minutes are over the number can ask again', res.status === 200, String(res.status));
    check('…and its count starts again at 1', (await doc.get()).data()?.count === 1);
  }

  const failed = results.filter((x) => !x).length;
  console.log(`${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('crashed:', e); process.exit(2); });
