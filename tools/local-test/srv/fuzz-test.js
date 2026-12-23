// Rigorous input and concurrency checks against the LOCAL server + emulators only.
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8086';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-preview' });
const db = admin.firestore();
const API = 'http://localhost:8787/api';
const CATALOG = require('./api/_catalog');
const RULES = require('./api/_rules');

const post = async (path, body, token, extraHeaders = {}) => {
  const res = await fetch(`${API}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extraHeaders }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  let json = {}; try { json = await res.json(); } catch {}
  return { status: res.status, json };
};
async function login(phone) {
  const v = await post('verify-otp', { phone, code: '123456' });
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: v.json.firebaseCustomToken, returnSecureToken: true }) });
  const j = await r.json();
  return { idToken: j.idToken, uid: v.json.uid };
}
let pass = 0, fail = 0;
const check = (name, ok, detail = '') => { (ok ? pass++ : fail++); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };
const km = (lat) => lat; // readability

(async () => {
  const sizes = Object.keys(CATALOG['0'].sizes);
  const unit = sizes[0];
  const phone = '9000000555';
  for (const d of (await db.collection('rate_limits').get()).docs) await d.ref.delete();
  const { idToken, uid } = await login(phone);
  await db.collection('users').doc(uid).set({ walletBalance: 5000, name: 'Fuzz Tester' }, { merge: true });
  const base = (over = {}) => ({ action: 'PLACE_ORDER', paymentMethod: 'WALLET', items: [{ productId: '0', unit, quantity: 1 }], address: 'Flat 4, Rose Residency, Market Road', pin: { lat: 17.698, lng: 74.023 }, customerName: 'Fuzz', slot: 'Instant Delivery (15 Mins)', ...over });
  const expect = async (name, body, wantStatus, token = idToken) => { const r = await post('wallet-action', body, token); check(name, r.status === wantStatus, `status ${r.status} ${r.json.error || r.json.orderId || ''}`.slice(0, 120)); return r; };
  // The store can be closed when this runs (IST hours). Detect and stop clearly.
  const probe = await post('wallet-action', base(), idToken);
  if (/closed now/i.test(probe.json.error || '')) { console.log('STORE CLOSED right now (hours rule). Run again between 9:00 and 17:30 IST.'); process.exit(2); }
  check('valid wallet order succeeds', probe.status === 200, probe.json.error || probe.json.orderId);
  const first = (await db.collection('orders').doc(String(probe.json.orderId)).get()).data() || {};
  check('the new order carries no doorstep code', !('otpCode' in first), Object.keys(first).join());
  const firstSecret = (await db.collection('order_secrets').doc(String(probe.json.orderId)).get()).data();
  check('the doorstep code is kept apart: 4 digits, for this customer', /^\d{4}$/.test(firstSecret?.code || '') && firstSecret.customerId === uid, JSON.stringify(firstSecret));

  console.log('\n-- items');
  await expect('empty items', base({ items: [] }), 400);
  await expect('items null', base({ items: null }), 400);
  await expect('items string', base({ items: 'x' }), 400);
  await expect('items object', base({ items: {} }), 400);
  await expect('16 lines', base({ items: Array(16).fill({ productId: '0', unit, quantity: 1 }) }), 400);
  for (const id of ['__proto__', 'constructor', 'hasOwnProperty', 'toString', ' 0', '0 ', '00', '', 'x', '-1', '999', null, undefined, {}, [], '0;DROP']) await expect(`productId ${JSON.stringify(id)}`, base({ items: [{ productId: id, unit, quantity: 1 }] }), 400);
  for (const u of ['constructor', '__proto__', 'toString', unit.toLowerCase() === unit ? unit.toUpperCase() : unit.toLowerCase(), '', null, 5, 'x']) await expect(`unit ${JSON.stringify(u)}`, base({ items: [{ productId: '0', unit: u, quantity: 1 }] }), 400);
  for (const q of [0, -1, 1.5, 101, 1e21, Infinity, NaN, null, '', 'abc', [], {}, '0', -0]) await expect(`quantity ${JSON.stringify(q)}`, base({ items: [{ productId: '0', unit, quantity: q }] }), 400);
  // A quantity must be sent as a whole number, not as text or a list that happens to convert to one.
  for (const q of ['2', ' 3 ', '0x4', '1e1', true, [5]]) await expect(`quantity ${JSON.stringify(q)} (not a number)`, base({ items: [{ productId: '0', unit, quantity: q }] }), 400);
  // "Coming soon" products are shown in the app but cannot be bought.
  for (const id of ['10', '11', '12']) await expect(`"coming soon" product ${id}`, base({ items: [{ productId: id, unit: Object.keys(CATALOG[id].sizes)[0], quantity: 1 }] }), 400);

  console.log('\n-- address / pin / payment');
  await expect('address 9 chars', base({ address: '123456789' }), 400);
  await expect('address as an object', base({ address: { a: 1, b: 'a long enough value' } }), 400);
  await expect('address as a list', base({ address: ['Flat 4', 'Rose Residency'] }), 400);
  await expect('no pin', base({ pin: undefined }), 400);
  await expect('pin strings accepted or refused cleanly', base({ pin: { lat: '17.698', lng: '74.023' } }), 200);
  await expect('pin null lat', base({ pin: { lat: null, lng: 74.02 } }), 400);
  await expect('pin NaN', base({ pin: { lat: NaN, lng: NaN } }), 400);
  await expect('pin outside India', base({ pin: { lat: 51.5, lng: -0.12 } }), 400);
  const dLat = (k) => RULES.HUB.lat + k / 111.19;
  await expect('pin 3.95 km north (inside)', base({ pin: { lat: dLat(3.95), lng: RULES.HUB.lng } }), 200);
  await expect('pin 4.05 km north (outside)', base({ pin: { lat: dLat(4.05), lng: RULES.HUB.lng } }), 400);
  await expect('payment method lowercase', base({ paymentMethod: 'wallet' }), 400);
  await expect('online without reference', base({ paymentMethod: 'UPI_CASHFREE' }), 400);
  await expect('online with bad reference', base({ paymentMethod: 'UPI_CASHFREE', paymentReference: '../../x' }), 400);
  await expect('online with wallet-prefixed reference', base({ paymentMethod: 'UPI_CASHFREE', paymentReference: 'gd_wallet_abcd' }), 400);
  await expect('unknown action', { action: 'DROP_TABLES' }, 400);
  await expect('no action', {}, 400);
  const raw = await post('wallet-action', '{not json', idToken); check('malformed JSON body is not a 500', raw.status < 500, `status ${raw.status}`);
  await expect('no token', base(), 401, null);
  await expect('garbage token', base(), 401, 'abc.def.ghi');

  console.log('\n-- concurrency (money)');
  const id = String(Date.now()) + '111';
  const same = await Promise.all(Array.from({ length: 6 }, () => post('wallet-action', base({ requestId: id }), idToken)));
  const orders1 = (await db.collection('orders').where('customerId', '==', uid).get()).docs.filter((d) => d.id === `ord_${id}`);
  check('6 identical simultaneous requests make exactly one order', orders1.length === 1, `statuses ${same.map((s) => s.status).join(',')} alreadyPlaced=${same.filter((s) => s.json.alreadyPlaced).length}`);
  const debits = (await db.collection('wallet_transactions').where('customerId', '==', uid).get()).docs.filter((d) => d.data().type === 'DEBIT').length;
  const ordersAll = (await db.collection('orders').where('customerId', '==', uid).get()).size;
  check('one wallet debit per order', debits === ordersAll, `debits ${debits}, orders ${ordersAll}`);

  await db.collection('users').doc(uid).set({ walletBalance: 100 }, { merge: true });
  const before = (await db.collection('orders').where('customerId', '==', uid).get()).size;
  const race = await Promise.all(Array.from({ length: 6 }, (_, i) => post('wallet-action', base({ requestId: String(Date.now() + i) + '222' }), idToken)));
  const okCount = race.filter((r) => r.status === 200).length;
  const after = (await db.collection('orders').where('customerId', '==', uid).get()).size;
  const bal = (await db.collection('users').doc(uid).get()).data().walletBalance;
  check('₹100 wallet, six simultaneous ₹93 orders: only one succeeds', okCount === 1 && after - before === 1 && bal >= 0, `ok=${okCount}, new orders=${after - before}, balance=${bal}`);
  const mine = (await db.collection('orders').where('customerId', '==', uid).get()).docs;
  const numbers = mine.map((d) => d.data().orderNumber);
  check('no two orders share a number', new Set(numbers).size === numbers.length && numbers.every((n) => /^GD-ORD-\d{5,}$/.test(n)), `${numbers.length} orders, ${new Set(numbers).size} different numbers`);
  const withSecret = (await Promise.all(mine.map((d) => db.collection('order_secrets').doc(d.id).get()))).filter((s) => s.exists && /^\d{4}$/.test(s.data().code || '')).length;
  check('every order has its own doorstep code and none sits in the order', withSecret === mine.length && mine.every((d) => !('otpCode' in d.data())), `${withSecret} of ${mine.length}`);

  console.log('\n-- create-order');
  const co = (body, token = idToken) => post('create-order', body, token);
  const c1 = await co({ amount: 1, orderId: 'gd_ord_fuzz0001', type: 'order' }); console.log(`   create-order minimal body -> ${c1.status} ${c1.json.error || 'ok'}`);
  const c1b = await post('create-order', { amount: 93, orderId: 'gd_ord_fuzz0009', customer: { id: uid, name: 'Fuzz', phone } }, null);
  check('create-order for an order, without a sign-in token, is refused', c1b.status === 401, `status ${c1b.status} ${c1b.json.error || ''}`);
  const c1c = await post('verify-order', { orderId: 'gd_ord_fuzz0009' }, null);
  check('verify-order without a sign-in token is refused', c1c.status === 401, `status ${c1c.status} ${c1c.json.error || ''}`);
  const c2 = await co('{bad json'); check('create-order malformed JSON not a 500', c2.status < 500, `status ${c2.status}`);
  const c3 = await co({ orderId: '../../etc', amount: 100, type: 'order' }); check('create-order bad id refused', c3.status === 400, `status ${c3.status} ${c3.json.error || ''}`);
  const c4 = await co({ orderId: 'gd_ord_fuzz0002', amount: -5, type: 'wallet' }); check('negative amount refused', c4.status === 400, `status ${c4.status} ${c4.json.error || ''}`);
  const c5 = await co({ orderId: 'gd_wallet_fuzz0003', amount: 99999999, type: 'wallet' }); check('absurd wallet amount refused', c5.status === 400, `status ${c5.status} ${c5.json.error || ''}`);
  const c6 = await co({ orderId: 'gd_wallet_fuzz0004', amount: 0.5, type: 'wallet' }); console.log(`   wallet recharge of ₹0.50 -> ${c6.status} ${c6.json.error || 'accepted'}`);
  const c7 = await co({ orderId: 'gd_wallet_fuzz0005', amount: '100', type: 'wallet' }); console.log(`   amount as string -> ${c7.status} ${c7.json.error || 'accepted'}`);

  console.log('\n-- otp endpoints');
  const o1 = await post('send-otp', { phone: '12345' }); check('send-otp bad phone 400', o1.status === 400, o1.json.error);
  const o2 = await post('send-otp', { phone: '+91 98765 43210' }); console.log(`   send-otp with +91 and spaces -> ${o2.status} (server normalises; client box does not)`);
  const o3 = await post('verify-otp', { phone: '9000000556', code: '12' }); check('verify-otp short code 400', o3.status === 400, o3.json.error);
  const o4 = await post('verify-otp', { phone: '9000000556', code: 'abcdef' }); check('verify-otp non-digit code 400', o4.status === 400, o4.json.error);
  // Origin handling
  const bad = await fetch(`${API}/send-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: JSON.stringify({ phone: '9876543210' }) });
  check('other website origin refused (403)', bad.status === 403, `status ${bad.status}`);
  const ok = await fetch(`${API}/send-otp`, { method: 'OPTIONS', headers: { Origin: 'https://gddairy.in', 'Access-Control-Request-Method': 'POST' } });
  check('allowed origin preflight 200', ok.status === 200, `status ${ok.status}`);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('script error', e); process.exit(3); });
