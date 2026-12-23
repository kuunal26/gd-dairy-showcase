// A website enquiry (the form on /gdbiogas): checked, saved in the database, then added to Zoho CRM.
// Nothing here touches an order, a wallet or a payment. Only this server can read or write `enquiries`
// (the database rules refuse every browser). Off until Zoho CRM is set up, so an enquiry is never saved
// where nobody would see it.
const crypto = require('crypto');
const { normalizeIndianPhone, passesLimits } = require('./_security');
const { missingCrmSettings, sendLead } = require('./_zohoCrm');

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const CONSENT_VERSION = 'enquiry-2026-12-11';
const MAX_ATTEMPTS = 5;

const TOPICS = {
  'sugar-mill': 'Sugar mill',
  investor: 'Investor or lender',
  land: 'Land owner',
  buyer: 'Buyer of pellets or products',
  other: 'Something else',
};

/** Whether the form should be shown. Says nothing about which settings are missing. */
const enquiryReady = (env = process.env) => missingCrmSettings(env).length === 0;

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, max);
const fail = (status, error) => ({ status, json: { success: false, error } });

/** Checks the fields. Returns the cleaned enquiry, or { error } in plain words. */
function checkFields(body) {
  const name = clean(body.name, 80).replace(/\s+/g, ' ');
  if (name.length < 2) return { error: 'Please enter your name.' };
  const phone = normalizeIndianPhone(body.phone);
  if (!phone) return { error: 'Please enter a valid 10-digit mobile number.' };
  const email = clean(body.email, 120).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: 'That email address does not look right.' };
  if (!Object.hasOwn(TOPICS, String(body.topic))) return { error: 'Please choose what your enquiry is about.' };
  if (String(body.message ?? '').length > 1000) return { error: 'The message is too long. Please keep it under 1,000 characters.' };
  const message = clean(body.message, 1000);
  if (body.consent !== true) return { error: 'Please tick the box to agree that we may contact you.' };
  const page = /^\/(gdbiogas)\/?$/.test(String(body.page || '')) ? `gddairy.in${body.page}` : 'gddairy.in';
  return { name, phone, email, org: clean(body.org, 100), topic: String(body.topic), topicLabel: TOPICS[body.topic], message, page };
}

async function pushToCrm(ref, enquiry, attempts, { env, fetcher, now }) {
  try {
    const r = await sendLead(env, enquiry, { fetcher, now });
    await ref.update({ crm: { status: 'SENT', id: r.id, duplicate: Boolean(r.duplicate), attempts: attempts + 1, at: new Date(now).toISOString() } });
    return true;
  } catch (err) {
    // The reason stays in the database and the log, never on the visitor's screen.
    await ref.update({ crm: { status: 'FAILED', error: String(err.message).slice(0, 200), attempts: attempts + 1, at: new Date(now).toISOString() } });
    console.error('enquiry: CRM did not take it:', String(err.message).slice(0, 120));
    return false;
  }
}

/** Tries again for a few enquiries the CRM refused earlier (Zoho down, a token problem since fixed). */
async function retryFailed(db, ctx, started, budgetMs) {
  const snap = await db.collection('enquiries').where('crm.status', '==', 'FAILED').limit(3).get();
  for (const doc of snap.docs) {
    if (Date.now() - started > budgetMs) break;
    const e = doc.data();
    if ((e.crm?.attempts || 0) >= MAX_ATTEMPTS) continue;
    await pushToCrm(doc.ref, e, e.crm?.attempts || 0, ctx);
  }
}

async function handleEnquiry({ db, env = process.env, fetcher = fetch, now = Date.now(), body = {}, ip = 'unknown', budgetMs = 12000 }) {
  if (!enquiryReady(env)) return fail(503, 'Enquiries are not open on this page yet. Please call or email us.');
  const started = Date.now();
  if (typeof body !== 'object' || body === null) return fail(400, 'Please fill in the form.');
  // A hidden field only a program fills in: say thanks and keep nothing.
  if (clean(body.website, 200)) return { status: 200, json: { success: true } };

  const f = checkFields(body);
  if (f.error) return fail(400, f.error);

  const verdict = await passesLimits(db, [
    [`enquiry_phone_${f.phone}`, 3, DAY],
    [`enquiry_ip_${ip}`, 8, HOUR],
    ['enquiry_all_10min', 20, 10 * MIN],
    ['enquiry_all_day', 150, DAY],
  ]);
  if (verdict === 'limited') return fail(429, 'Too many enquiries just now. Please try again later, or call us.');
  if (verdict === 'error') return fail(503, 'Please try again in a moment.');

  // The page makes one id per press, so a double tap or a retry is saved once.
  const rid = /^[A-Za-z0-9_-]{16,64}$/.test(String(body.requestId || '')) ? String(body.requestId) : crypto.randomUUID();
  const ref = db.collection('enquiries').doc(rid);
  const enquiry = { ...f, consentAt: new Date(now).toISOString(), consentVersion: CONSENT_VERSION };
  try {
    await ref.create({ ...enquiry, createdAt: enquiry.consentAt, crm: { status: 'PENDING', attempts: 0 } });
  } catch (err) {
    if (err.code === 6 || /already exists/i.test(String(err.message))) return { status: 200, json: { success: true } };
    throw err;
  }

  const ctx = { env, fetcher, now };
  await pushToCrm(ref, enquiry, 0, ctx);
  // The visitor is thanked either way: the enquiry is safe in the database even when the CRM said no.
  try { await retryFailed(db, ctx, started, budgetMs); } catch (err) { console.error('enquiry: retry skipped:', err.code || err.message); }
  return { status: 200, json: { success: true } };
}

module.exports = { handleEnquiry, enquiryReady, TOPICS, CONSENT_VERSION };
