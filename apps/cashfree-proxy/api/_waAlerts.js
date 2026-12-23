// WhatsApp order alerts, sent through Fast2SMS's WhatsApp API (POST https://www.fast2sms.com/dev/whatsapp) from the GD Dairy
// number whose templates are already approved there (HANDOVER.md 11gg). The templates keep Meta's category rules: one-time codes
// only in the Authentication template. Accepted by Fast2SMS is not the same as delivered: the record says SENT for "accepted".
//   NEW_ORDER  to the admin's own number: every new order. Nothing else is ever sent to that number.
//   PACKED     to the customer who ordered: the order is packed.
//   CODE       to the customer: the 4-digit doorstep code, as a message of its own. Meta allows one-time codes only in an
//              "Authentication" template, never in an order-update (utility) template.
//   DELIVERED  to the customer: the order was delivered.
// Off until the owner sets FAST2SMS_WHATSAPP_KEY on the server and turns an alert on in Admin → WhatsApp. The login code
// (send-otp.js, FAST2SMS_API_KEY, FAST2SMS_OTP_ID) is a separate thing and is never touched here.
// Rules kept here:
//  - an alert never holds up, changes or undoes an order: every entry point catches its own errors
//  - one message per order and kind: the record (wa_events/<orderId>_<KIND>) is made before sending, and an unclear
//    result (no answer from WhatsApp) is never sent again; a clear refusal is tried again at most twice, and only when
//    the same event happens again (for example the rider accepting the order)
//  - never to someone who replied STOP; never about an order older than 3 days (so turning alerts on cannot message old orders)
//  - customers agree to the messages in the notice at checkout, which is shown only while a customer message is on: an order
//    placed before they were switched on (settings.customerSince) is never messaged to the customer
//  - a daily total (WHATSAPP_ALERT_DAILY_CAP, 1500 if not set), kept apart from the offers' limit in _whatsapp.js
//  - the doorstep code is only ever in the CODE message to the customer, and never stored in the record
const { normalizeIndianPhone } = require('./_security');

const KINDS = ['NEW_ORDER', 'PACKED', 'CODE', 'DELIVERED'];
const NAMES = { NEW_ORDER: 'gd_new_order_admin', PACKED: 'gd_order_packed', CODE: 'gd_delivery_code', DELIVERED: 'gd_order_delivered' };
// Which setting turns each kind on.
const FLAG = { NEW_ORDER: 'adminNewOrder', PACKED: 'customerPacked', CODE: 'customerCode', DELIVERED: 'customerDelivered' };
const NAME_OK = /^[a-z0-9_]{1,80}$/;
const ID_OK = /^[0-9]{1,12}$/;
// Fast2SMS message ids of the four approved templates (the admin can change them).
const IDS = { NEW_ORDER: '56277', PACKED: '56276', CODE: '56275', DELIVERED: '56274' };
const DEFAULT_PHONE_ID = 'YOUR_WHATSAPP_PHONE_NUMBER_ID'; // the GD Dairy sender. Never the other id in the Fast2SMS export.
const ENDPOINT = 'https://www.fast2sms.com/dev/whatsapp';
const LANG_OK = /^[a-z]{2}(_[A-Z]{2})?$/;
const SEND_TIMEOUT_MS = 3500; // an order is not kept waiting longer than this for WhatsApp
const MAX_ATTEMPTS = 3;
const STALE_MS = 3 * 86400000;
const DEFAULT_CAP = 1500;
const MAX_CAP = 20000;
// Meta error codes that concern one person only: trying again would not help.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ist = (now) => new Date(now + 5.5 * 3600 * 1000);
const istDate = (now) => ist(now).toISOString().slice(0, 10);

/** Names of the server settings that are still missing (empty = alerts can be sent). */
const missing = (env = process.env) => ['FAST2SMS_WHATSAPP_KEY'].filter((n) => !String(env[n] || '').trim());
const phoneIdOf = (env = process.env) => (/^\d{6,20}$/.test(String(env.FAST2SMS_WHATSAPP_PHONE_ID || '').trim()) ? String(env.FAST2SMS_WHATSAPP_PHONE_ID).trim() : DEFAULT_PHONE_ID);

function capOf(env = process.env) {
  const n = Number(env.WHATSAPP_ALERT_DAILY_CAP);
  return Number.isInteger(n) && n >= 1 && n <= MAX_CAP ? n : DEFAULT_CAP;
}

const context = (opts = {}) => ({
  env: opts.env || process.env,
  fetcher: opts.fetcher || ((...args) => fetch(...args)), // looked up at call time, so a test can replace it
  now: opts.now || (() => Date.now()),
  timeoutMs: opts.timeoutMs || SEND_TIMEOUT_MS,
});

// ─── Settings (saved by the admin in Admin → WhatsApp; only the server can read or write them) ───

async function readSettings(db) {
  const s = (await db.collection('wa_alerts').doc('settings').get()).data() || {};
  const names = { ...NAMES };
  for (const k of KINDS) if (NAME_OK.test(String(s.names?.[k] || ''))) names[k] = s.names[k];
  const ids = { ...IDS };
  for (const k of KINDS) if (ID_OK.test(String(s.ids?.[k] || ''))) ids[k] = String(s.ids[k]);
  return {
    adminPhone: normalizeIndianPhone(s.adminPhone) || '',
    adminNewOrder: s.adminNewOrder === true,
    customerPacked: s.customerPacked === true,
    customerCode: s.customerCode === true,
    customerDelivered: s.customerDelivered === true,
    marathi: s.marathi === true,
    // When the customer messages were switched on (set by the admin's save): orders placed before it are not messaged.
    customerSince: Number.isFinite(Date.parse(s.customerSince || '')) ? String(s.customerSince) : '',
    names,
    ids,
    adminLanguage: LANG_OK.test(String(s.adminLanguage || '')) ? s.adminLanguage : 'en',
    customerLanguage: LANG_OK.test(String(s.customerLanguage || '')) ? s.customerLanguage : 'en',
  };
}

/** True when customers will get messages: the app then tells them so at checkout. */
async function customersNotified(db, env = process.env) {
  if (missing(env).length) return false;
  const s = await readSettings(db);
  return s.customerPacked || s.customerCode || s.customerDelivered;
}

// ─── Message texts ───

// A template value may not be blank or hold a line break, a tab or a long run of spaces; Fast2SMS also joins the values
// with "|", so a "|" inside a value becomes "/".
const clean = (v, max = 200) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\|/g, '/').replace(/ {2,}/g, ' ').trim().slice(0, max).trim() || '-';
const rupees = (n) => {
  const x = Math.round(Number(n || 0) * 100) / 100;
  return Number.isInteger(x) ? String(x) : x.toFixed(2);
};
const firstName = (name, lang) => {
  const first = clean(String(name || '').trim().split(/\s+/)[0], 30);
  return first === '-' ? (lang === 'mr' ? 'ग्राहक' : 'Customer') : first;
};

/** "Morning delivery 5:30 AM – 7:30 AM (2026-12-23)" → "… (23 Dec)", and the round's name in Marathi when asked. */
function slotText(order, lang) {
  let s = String(order.slot || '').trim();
  s = s.replace(/\((\d{4})-(\d{2})-(\d{2})\)/, (_, _y, m, d) => `(${Number(d)} ${MONTHS[Number(m) - 1] || m})`);
  if (lang === 'mr') {
    s = s.replace(/^Morning delivery/, 'सकाळची डिलिव्हरी').replace(/^Evening delivery/, 'संध्याकाळची डिलिव्हरी')
      .replace(/^Instant Delivery \((\d+) Mins\)$/, 'झटपट डिलिव्हरी ($1 मिनिटे)');
  }
  return clean(s || (lang === 'mr' ? 'पुढच्या डिलिव्हरीत' : 'your next delivery'), 100);
}

const itemsText = (o) => clean((Array.isArray(o.items) ? o.items : []).map((l) => `${l.productName || 'Item'} ${l.unit || ''} x${l.quantity}`.replace(/ +/g, ' ')).join(', '), 250);
const paymentText = (o) => (o.paymentMethod === 'COD' ? `cash on delivery, collect ₹${rupees(o.totalAmount)}` : o.paymentMethod === 'WALLET' ? 'paid from wallet' : 'paid online');

/** What to send for one kind: the template's values, in the order the template shows them. */
function messageFor(kind, o, secret, s, lang) {
  const base = { kind, template: s.names[kind], templateId: s.ids[kind], language: 'en', button: '' };
  switch (kind) {
    case 'NEW_ORDER':
      // The template Meta has in review has five values, each with its own label in the text:
      // order reference / name and contact number / items / total and payment / round and address.
      return {
        ...base,
        to: s.adminPhone,
        params: [
          clean(o.orderNumber, 30),
          clean(`${clean(o.customerName, 60)}, ${clean(o.phone, 15)}`, 90),
          itemsText(o),
          clean(`₹${rupees(o.totalAmount)}, ${paymentText(o)}`, 80),
          clean(`${slotText(o, 'en')} — ${clean(o.address, 120)}`, 260),
        ],
      };
    case 'PACKED':
      return { ...base, params: [firstName(o.customerName, lang), clean(o.orderNumber, 30), slotText(o, lang)] };
    case 'CODE':
      // An Authentication template: the code is both the text and the "Copy code" button.
      return { ...base, params: [secret], button: secret };
    default:
      return { ...base, params: [firstName(o.customerName, lang), clean(o.orderNumber, 30), rupees(o.totalAmount)] };
  }
}

// ─── Sending ───

/**
 * One template message through Fast2SMS. result: sent (Fast2SMS accepted it) | failed (Fast2SMS clearly said no) |
 * unknown (no clear answer: it may have gone, so it is never sent again). The values go in the template's order, joined by "|".
 */
async function post({ env, fetcher, timeoutMs }, to, templateId, params) {
  let res;
  let data;
  try {
    res = await fetcher(ENDPOINT, {
      method: 'POST',
      headers: { authorization: String(env.FAST2SMS_WHATSAPP_KEY).trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ message_id: String(templateId), phone_number_id: phoneIdOf(env), numbers: String(to), variables_values: params.join('|') }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    data = await res.json();
  } catch {
    return { result: 'unknown' };
  }
  if (data?.return === true) return { result: 'sent', id: String(data.request_id || '').slice(0, 60) };
  if (data?.return !== false) return { result: 'unknown' };
  const code = Number(data.status_code ?? res.status) || 0;
  const message = (Array.isArray(data.message) ? data.message.join(' ') : String(data.message || 'Refused by Fast2SMS.')).slice(0, 200);
  // A refusal that is about this request (4xx) is not worth repeating; a busy or broken service (429, 5xx) is.
  return { result: 'failed', code, message, retry: !(code >= 400 && code < 500 && code !== 429) };
}

/**
 * Takes the right to send this message: only the first caller gets it, and one earlier refused by WhatsApp (not by the
 * person) may be tried again up to MAX_ATTEMPTS. Counts it in today's total in the same step.
 */
function claim(db, key, fields, cap, now) {
  const ref = db.collection('wa_events').doc(key);
  const day = db.collection('wa_days').doc(istDate(now()));
  return db.runTransaction(async (t) => {
    const [snap, dsnap] = await Promise.all([t.get(ref), t.get(day)]);
    const old = snap.data();
    if (old && !(old.status === 'FAILED' && old.retry === true && Number(old.attempts) < MAX_ATTEMPTS)) return { go: false, status: old.status };
    const at = new Date(now()).toISOString();
    const used = Number(dsnap.data()?.alerts || 0);
    if (used >= cap) {
      if (!old) t.create(ref, { ...fields, status: 'SKIPPED', error: `Today's limit of ${cap} alerts is reached.`, attempts: 0, at, updatedAt: at });
      return { go: false, status: 'SKIPPED' };
    }
    t.set(day, { alerts: used + 1 }, { merge: true });
    if (old) t.update(ref, { status: 'SENDING', attempts: Number(old.attempts) + 1, updatedAt: at });
    else t.create(ref, { ...fields, status: 'SENDING', attempts: 1, at, updatedAt: at });
    return { go: true };
  });
}

/** A message that is not sent, with the reason, so the admin can see why. Only the first reason is kept. */
async function skip(db, ctx, fields, key, reason) {
  const at = new Date(ctx.now()).toISOString();
  try {
    await db.collection('wa_events').doc(key).create({ ...fields, status: 'SKIPPED', error: reason, attempts: 0, at, updatedAt: at });
  } catch (err) {
    if (err.code !== 6) throw err; // already recorded
  }
  return 'SKIPPED';
}

/** Sends one message and records what happened. Returns SENT | FAILED | UNKNOWN | SKIPPED | DUPLICATE. */
async function deliver(db, ctx, order, message) {
  const key = `${order.id}_${message.kind}`;
  // The record never holds the values (they include the doorstep code) or the whole number.
  const fields = { kind: message.kind, orderId: order.id, orderNumber: String(order.orderNumber || ''), toLast4: message.to.slice(-4), template: message.template, language: message.language, date: istDate(ctx.now()) };
  const got = await claim(db, key, fields, capOf(ctx.env), ctx.now);
  if (!got.go) return got.status === 'SKIPPED' ? 'SKIPPED' : 'DUPLICATE';
  const r = await post(ctx, message.to, message.templateId, message.params);
  const at = new Date(ctx.now()).toISOString();
  // errorCode is Fast2SMS's status number for a refusal (never the doorstep code).
  const outcome = r.result === 'sent' ? { status: 'SENT', messageId: r.id, error: '', errorCode: 0 }
    : r.result === 'failed' ? { status: 'FAILED', error: r.message, errorCode: r.code, retry: r.retry }
    : { status: 'UNKNOWN', error: 'No clear answer from Fast2SMS. It may or may not have been sent.', errorCode: 0 };
  try {
    await db.collection('wa_events').doc(key).update({ ...outcome, updatedAt: at });
  } catch (err) {
    console.error('whatsapp alert record failed:', err.code || err.message);
  }
  return outcome.status;
}

const stale = (o, now) => {
  const made = Date.parse(o?.createdAt || '');
  return !(now - made < STALE_MS);
};

// ─── The events ───

/** A new order: tells the admin's number. Called once the order is saved; `order` is passed when it was just made. */
async function onNewOrder(db, orderId, order, opts = {}) {
  const ctx = context(opts);
  const out = {};
  try {
    if (missing(ctx.env).length) return out;
    const s = await readSettings(db);
    if (!s.adminNewOrder || !s.adminPhone) return out;
    const o = order || (await db.collection('orders').doc(orderId).get()).data();
    if (!o || stale(o, ctx.now())) return out;
    out.NEW_ORDER = await deliver(db, ctx, { id: orderId, orderNumber: o.orderNumber }, messageFor('NEW_ORDER', o, '', s, 'en'));
  } catch (err) {
    console.error('whatsapp new-order alert failed:', err.code || err.message);
  }
  return out;
}

/** Packed (and the code), or delivered, to the customer. Safe to call again for the same order. */
async function toCustomer(db, orderId, kinds, opts) {
  const ctx = context(opts);
  const out = {};
  try {
    if (missing(ctx.env).length) return out;
    const s = await readSettings(db);
    const wanted = kinds.filter((k) => s[FLAG[k]]);
    if (!wanted.length) return out;
    const [orderSnap, secretSnap] = await Promise.all([db.collection('orders').doc(orderId).get(), db.collection('order_secrets').doc(orderId).get()]);
    const o = orderSnap.data();
    if (!o || stale(o, ctx.now())) return out;
    // Only for what really happened: packed (still waiting for, or already with, a rider) or delivered.
    const states = wanted[0] === 'DELIVERED' ? ['DELIVERED'] : ['PACKED', 'OUT_FOR_DELIVERY'];
    if (!states.includes(o.orderStatus)) return out;
    const order = { id: orderId, orderNumber: o.orderNumber };
    const phone = normalizeIndianPhone(o.phone);
    const secret = secretSnap.data() || {};
    const lang = 'en'; // only the English templates exist at Fast2SMS
    const stopped = phone ? (await db.collection('wa_contacts').doc(phone).get()).data()?.optedOut === true : false;
    // The customer saw the WhatsApp notice at checkout only if the messages were already on when they ordered.
    const since = Date.parse(s.customerSince);
    const beforeNotice = Number.isFinite(since) && !(Date.parse(o.createdAt) >= since);
    for (const kind of wanted) {
      const key = `${orderId}_${kind}`;
      const fields = { kind, orderId, orderNumber: String(o.orderNumber || ''), toLast4: phone ? phone.slice(-4) : '', template: s.names[kind], language: 'en', date: istDate(ctx.now()) };
      if (!phone) { out[kind] = await skip(db, ctx, fields, key, 'The order has no valid mobile number.'); continue; }
      if (stopped) { out[kind] = await skip(db, ctx, fields, key, 'This number asked to stop WhatsApp messages.'); continue; }
      if (beforeNotice) { out[kind] = await skip(db, ctx, fields, key, 'The order was placed before WhatsApp messages to customers were switched on.'); continue; }
      const code = String(secret.code || o.otpCode || '');
      if (kind === 'CODE' && !/^\d{4,8}$/.test(code)) { out[kind] = await skip(db, ctx, fields, key, 'The order has no doorstep code.'); continue; }
      out[kind] = await deliver(db, ctx, order, { ...messageFor(kind, o, code, s, lang), to: phone });
    }
  } catch (err) {
    console.error('whatsapp customer alert failed:', err.code || err.message);
  }
  return out;
}

const onPacked = (db, orderId, opts = {}) => toCustomer(db, orderId, ['PACKED', 'CODE'], opts);
const onDelivered = (db, orderId, opts = {}) => toCustomer(db, orderId, ['DELIVERED'], opts);

// ─── For the admin screen ───

/** Settings, what is missing on the server, today's count and the latest alerts (numbers shown by their last 4 digits). */
async function summary(db, env = process.env) {
  const [settings, recent, day] = await Promise.all([
    readSettings(db),
    db.collection('wa_events').orderBy('at', 'desc').limit(15).get(),
    db.collection('wa_days').doc(istDate(Date.now())).get(),
  ]);
  return {
    settings,
    missing: missing(env),
    cap: capOf(env),
    sentToday: Number(day.data()?.alerts || 0),
    recent: recent.docs.map((d) => {
      const e = d.data();
      return { id: d.id, kind: e.kind, orderNumber: e.orderNumber, toLast4: e.toLast4, status: e.status, error: e.error || '', attempts: e.attempts, at: e.at };
    }),
  };
}

/** Saves what the admin chose. `input` has been checked by the caller. */
async function saveSettings(db, input, by) {
  await db.collection('wa_alerts').doc('settings').set({ ...input, updatedAt: new Date().toISOString(), updatedBy: by });
}

/** Sends the four messages once, with made-up details, to the admin's own number only, so the templates can be checked. */
async function sendTest(db, opts = {}) {
  const ctx = context(opts);
  const s = await readSettings(db);
  const sample = {
    orderNumber: 'GD-ORD-TEST', customerName: 'Test Customer', phone: s.adminPhone, address: 'Test address, Satara',
    items: [{ productName: 'Cow Milk', unit: '1 L', quantity: 2 }], totalAmount: 120, paymentMethod: 'WALLET',
    slot: 'Morning delivery 5:30 AM – 7:30 AM (2026-12-23)',
  };
  const results = [];
  for (const kind of KINDS) {
    const message = { ...messageFor(kind, sample, '0000', s, 'en'), to: s.adminPhone };
    const r = await post(ctx, s.adminPhone, message.templateId, message.params);
    results.push({ kind, template: message.template, result: r.result === 'sent' ? 'SENT' : r.result === 'failed' ? 'FAILED' : 'UNKNOWN', error: r.message || '' });
  }
  return results;
}

module.exports = {
  KINDS, NAMES, IDS, FLAG, NAME_OK, ID_OK, LANG_OK,
  missing, capOf, readSettings, saveSettings, customersNotified, summary, sendTest,
  onNewOrder, onPacked, onDelivered,
  // for the tests
  messageFor, slotText, clean, post,
};
