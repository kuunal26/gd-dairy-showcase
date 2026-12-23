// Website enquiries -> database -> Zoho CRM, against an in-memory database and a pretend Zoho.
// Nothing leaves this computer. Run: node tools/local-test/srv/enquiry-test.js
const assert = require('assert');
const { handleEnquiry, enquiryReady } = require('../../../apps/cashfree-proxy/api/_enquiry');
const { resetTokenCache, leadFrom } = require('../../../apps/cashfree-proxy/api/_zohoCrm');

function fakeDb() {
  const data = {};
  const col = (n) => (data[n] ||= {});
  const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const ref = (n, id) => ({
    id,
    get: async () => ({ exists: id in col(n), data: () => (id in col(n) ? structuredClone(col(n)[id]) : undefined) }),
    create: async (v) => { if (id in col(n)) { const e = new Error('Document already exists'); e.code = 6; throw e; } col(n)[id] = structuredClone(v); },
    set: async (v) => { col(n)[id] = structuredClone(v); },
    update: async (v) => { assert.ok(id in col(n), `update of missing ${n}/${id}`); Object.assign(col(n)[id], structuredClone(v)); },
  });
  const query = (n, f = [], max = 1e9) => ({
    where: (k, _o, v) => query(n, [...f, [k, v]], max),
    limit: (m) => query(n, f, m),
    get: async () => ({ docs: Object.keys(col(n)).sort().filter((id) => f.every(([k, v]) => get(col(n)[id], k) === v)).slice(0, max)
      .map((id) => { const snap = structuredClone(col(n)[id]); return { id, ref: ref(n, id), data: () => snap }; }) }),
    doc: (id) => ref(n, id),
  });
  let chain = Promise.resolve();
  return { data, collection: (n) => query(n), runTransaction: (fn) => (chain = chain.then(() => fn({ get: (r) => r.get(), set: (r, v) => r.set(v), update: (r, v) => r.update(v) }))) };
}

const env = { ZOHO_CLIENT_ID: 'cid', ZOHO_CLIENT_SECRET: 'SECRET-VALUE', ZOHO_CRM_REFRESH_TOKEN: 'REFRESH-VALUE' };
const t0 = Date.parse('2026-12-11T06:30:00Z');
// The limits keep their own clock (Date.now), so each test moves it a day on and starts with clean limits.
let clock = t0; Date.now = () => clock;
const fresh = () => { resetTokenCache(); clock += 25 * 3600 * 1000; };

// A pretend Zoho. `answer` may return a Lead reply or 'down'.
function fakeZoho(answer = () => ({ code: 'SUCCESS', details: { id: 'lead1' } })) {
  const log = { tokens: 0, leads: [] };
  const fetcher = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('accounts.zoho.in')) { log.tokens++; return { ok: true, status: 200, json: async () => ({ access_token: 'AT', expires_in: 3600 }) }; }
    if (u.endsWith('/crm/v6/Leads')) {
      assert.ok(String(opts.headers.Authorization).startsWith('Zoho-oauthtoken '), 'sends the token');
      const body = JSON.parse(opts.body);
      const a = answer(body.data[0], log.leads.length);
      if (a === 'down') throw new Error('network down');
      log.leads.push(body.data[0]);
      return { ok: true, status: 200, json: async () => ({ data: [a] }) };
    }
    throw new Error('unexpected url ' + u);
  };
  return { fetcher, log };
}

let P = 0; // every test gets its own number and address, because the in-memory limits are shared by the whole process
const uniq = () => '9' + String(700000000 + ++P);
const good = (o = {}) => ({ name: 'Ramesh Patil', phone: uniq(), email: 'Ramesh@Mill.example', org: 'Krishna Sugar Mill', topic: 'sugar-mill', message: 'Please send the DPR.', consent: true, page: '/gdbiogas/', requestId: 'req-0000000000000001', website: '', ...o });
let n = 0;
const ips = new WeakMap(); let I = 0;
const ipOf = (db) => ips.get(db) || (ips.set(db, `10.1.${++I}.7`), ips.get(db));
const run = (db, zoho, body, extra = {}) => handleEnquiry({ db, env, fetcher: zoho.fetcher, now: t0 + n++ * 1000, body, ip: ipOf(db), ...extra });
const ok = (name) => console.log('ok  ', name);

(async () => {
  // 1. A good enquiry is saved and reaches the CRM once, as a Lead.
  { fresh(); const db = fakeDb(), z = fakeZoho();
    const r = await run(db, z, good({ phone: '98765 43210' }));
    assert.deepStrictEqual(r, { status: 200, json: { success: true } });
    const saved = Object.values(db.data.enquiries);
    assert.strictEqual(saved.length, 1);
    assert.strictEqual(saved[0].phone, '9876543210'); assert.strictEqual(saved[0].email, 'ramesh@mill.example');
    assert.strictEqual(saved[0].crm.status, 'SENT'); assert.strictEqual(saved[0].crm.id, 'lead1');
    assert.strictEqual(saved[0].consentVersion, 'enquiry-2026-12-11'); assert.ok(saved[0].consentAt);
    assert.strictEqual(z.log.leads.length, 1);
    const lead = z.log.leads[0];
    assert.strictEqual(lead.First_Name, 'Ramesh'); assert.strictEqual(lead.Last_Name, 'Patil'); assert.strictEqual(lead.Company, 'Krishna Sugar Mill');
    assert.strictEqual(lead.Mobile, '+919876543210'); assert.strictEqual(lead.Email, 'ramesh@mill.example');
    assert.ok(lead.Description.includes('Topic: Sugar mill') && lead.Description.includes('Please send the DPR.') && lead.Description.includes('gddairy.in/gdbiogas/') && lead.Description.includes('Agreed to be contacted'));
    ok('saved, sent once as a Lead with name split, company, +91 mobile and a description'); }

  // 2. One-word name, no company, no email.
  { fresh(); const db = fakeDb(), z = fakeZoho();
    await run(db, z, good({ name: 'Sunita', org: '', email: '', message: '', requestId: 'req-0000000000000002' }));
    const lead = z.log.leads[0];
    assert.strictEqual(lead.Last_Name, 'Sunita'); assert.ok(!('First_Name' in lead)); assert.strictEqual(lead.Company, '(not given)'); assert.ok(!('Email' in lead));
    assert.ok(lead.Description.includes('Message: (none)'));
    ok('one-word name, no company, no email, no message'); }

  // 3. Not set up: refused, nothing saved, nothing sent; the form is told "not ready".
  { const db = fakeDb(), z = fakeZoho();
    const r = await handleEnquiry({ db, env: {}, fetcher: z.fetcher, body: good(), ip: 'x' });
    assert.strictEqual(r.status, 503); assert.ok(!db.data.enquiries); assert.strictEqual(z.log.leads.length, 0);
    assert.strictEqual(enquiryReady({}), false); assert.strictEqual(enquiryReady({ ...env, ZOHO_CRM_REFRESH_TOKEN: ' ' }), false); assert.strictEqual(enquiryReady(env), true);
    ok('not set up: refused with a plain message, nothing saved, ready=false'); }

  // 4. Bad input is refused with a plain reason and saves nothing.
  { const cases = [
      [{ name: ' ' }, /name/i], [{ name: 'A' }, /name/i], [{ phone: '12345' }, /mobile/i], [{ phone: '5876543210' }, /mobile/i],
      [{ email: 'not-an-email' }, /email/i], [{ topic: 'nope' }, /about/i], [{ topic: '__proto__' }, /about/i], [{ topic: 'constructor' }, /about/i],
      [{ consent: false }, /tick/i], [{ consent: 'true' }, /tick/i], [{ consent: undefined }, /tick/i], [{ message: 'x'.repeat(1001) }, /too long/i],
    ];
    for (const [patch, re] of cases) {
      const db = fakeDb(), z = fakeZoho(); const r = await run(db, z, good(patch));
      assert.strictEqual(r.status, 400, JSON.stringify(patch)); assert.match(r.json.error, re, JSON.stringify(patch));
      assert.ok(!db.data.enquiries && !z.log.leads.length, 'nothing saved or sent for ' + JSON.stringify(patch));
    }
    const r2 = await run(fakeDb(), fakeZoho(), null); assert.strictEqual(r2.status, 400);
    ok(`${cases.length + 1} kinds of bad input refused, nothing saved`); }

  // 5. Hidden field filled in (a program): thanked, nothing kept.
  { const db = fakeDb(), z = fakeZoho(); const r = await run(db, z, good({ website: 'http://spam.example' }));
    assert.strictEqual(r.status, 200); assert.ok(!db.data.enquiries && !z.log.leads.length);
    ok('hidden field filled: thanked, nothing saved or sent'); }

  // 6. The same press twice (double tap) is saved and sent once.
  { fresh(); const db = fakeDb(), z = fakeZoho();
    const same = good(); await run(db, z, same); const r = await run(db, z, same);
    assert.strictEqual(r.status, 200); assert.strictEqual(Object.keys(db.data.enquiries).length, 1); assert.strictEqual(z.log.leads.length, 1);
    ok('same request twice: saved once, sent once'); }

  // 7. Limits: 3 a day per number, 8 an hour per address, 20 in ten minutes overall.
  { fresh(); const db = fakeDb(), z = fakeZoho();
    for (let i = 0; i < 3; i++) assert.strictEqual((await run(db, z, good({ phone: '9000000001', requestId: `req-phone-limit-${i}0000` }))).status, 200);
    const r = await run(db, z, good({ phone: '9000000001', requestId: 'req-phone-limit-40000' }));
    assert.strictEqual(r.status, 429); assert.strictEqual(Object.keys(db.data.enquiries).length, 3);
    const other = await run(db, z, good({ phone: '9123456780', requestId: 'req-other-number-0001' })); assert.strictEqual(other.status, 200);
    ok('4th enquiry from one number in a day refused; another number still fine'); }
  { fresh(); const db = fakeDb(), z = fakeZoho(); let last;
    for (let i = 0; i < 9; i++) last = await run(db, z, good({ phone: `91234567${String(10 + i)}`, requestId: `req-ip-limit-${i}00000` }));
    assert.strictEqual(last.status, 429); assert.strictEqual(Object.keys(db.data.enquiries).length, 8);
    ok('9th enquiry from one address in an hour refused'); }
  { fresh(); const db = fakeDb(), z = fakeZoho(); let refused = 0;
    for (let i = 0; i < 25; i++) { const r = await handleEnquiry({ db, env, fetcher: z.fetcher, now: t0 + i * 1000, ip: `9.9.9.${i}`, body: good({ phone: `9${String(100000000 + i)}`, requestId: `req-global-limit-${i}0000` }) }); if (r.status === 429) refused++; }
    assert.strictEqual(refused, 5); ok('overall cap of 20 in ten minutes holds'); }

  // 8. The CRM is down: the visitor is still thanked, it is kept as FAILED, and sent on a later enquiry.
  { fresh(); const db = fakeDb(); let down = true;
    const z = fakeZoho(() => (down ? 'down' : { code: 'SUCCESS', details: { id: 'lateLead' } }));
    const r = await run(db, z, good({ requestId: 'req-crm-down-00000001' }));
    assert.strictEqual(r.status, 200); const first = db.data.enquiries['req-crm-down-00000001'];
    assert.strictEqual(first.crm.status, 'FAILED'); assert.ok(first.crm.error.includes('network down'));
    assert.ok(!JSON.stringify(r).includes('network'), 'the reason is not shown to the visitor');
    down = false;
    await run(db, z, good({ phone: '9123456780', name: 'Anil Jadhav', requestId: 'req-crm-down-00000002' }));
    assert.strictEqual(db.data.enquiries['req-crm-down-00000001'].crm.status, 'SENT'); assert.strictEqual(db.data.enquiries['req-crm-down-00000002'].crm.status, 'SENT');
    ok('CRM down: thanked, kept as FAILED, sent by the next enquiry'); }

  // 9. Zoho refuses the Lead: kept, visitor thanked, reason stored but not shown; retried up to 5 times, then left alone.
  { fresh(); const db = fakeDb(); const z = fakeZoho(() => ({ code: 'INVALID_DATA', message: 'bad field SECRET-DETAIL' }));
    const r = await run(db, z, good({ requestId: 'req-refused-0000001' }));
    assert.strictEqual(r.status, 200); assert.ok(!JSON.stringify(r.json).includes('INVALID') );
    const e = db.data.enquiries['req-refused-0000001']; assert.strictEqual(e.crm.status, 'FAILED'); assert.ok(e.crm.error.includes('INVALID_DATA'));
    for (let i = 0; i < 8; i++) await run(db, z, good({ phone: `912345679${i}`, requestId: `req-refused-more-${i}000` }), { ip: `8.8.8.${i}` });
    assert.ok(db.data.enquiries['req-refused-0000001'].crm.attempts <= 5, 'stops after 5 attempts');
    ok('Zoho refuses: kept, reason stored not shown, retries stop at 5'); }

  // 10. A duplicate in the CRM counts as done.
  { fresh(); const db = fakeDb(); const z = fakeZoho(() => ({ code: 'DUPLICATE_DATA', message: 'duplicate' }));
    await run(db, z, good()); const e = Object.values(db.data.enquiries)[0];
    assert.strictEqual(e.crm.status, 'SENT'); assert.strictEqual(e.crm.duplicate, true);
    ok('duplicate in CRM treated as done'); }

  // 11. The token is reused (Zoho allows few new tokens), and a bad sign-in is reported without the secret.
  { fresh(); const db = fakeDb(), z = fakeZoho();
    for (let i = 0; i < 3; i++) await run(db, z, good({ phone: `912345670${i}`, requestId: `req-token-reuse-${i}000` }));
    assert.strictEqual(z.log.tokens, 1); assert.strictEqual(z.log.leads.length, 3);
    ok('one Zoho sign-in serves three enquiries'); }
  { fresh(); const db = fakeDb();
    const fetcher = async (u) => ({ ok: true, status: 400, json: async () => ({ error: 'invalid_code' }) });
    const r = await handleEnquiry({ db, env, fetcher, now: t0, body: good(), ip: 'x' });
    const e = Object.values(db.data.enquiries)[0];
    assert.strictEqual(r.status, 200); assert.strictEqual(e.crm.status, 'FAILED');
    const all = JSON.stringify(db.data) + JSON.stringify(r);
    assert.ok(!all.includes('SECRET-VALUE') && !all.includes('REFRESH-VALUE'), 'no secret in the database or the reply');
    ok('bad Zoho sign-in: kept as FAILED, no secret stored or shown'); }

  // 12. Odd text: control characters and markup are kept as plain text only.
  { fresh(); const db = fakeDb(), z = fakeZoho();
    await run(db, z, good({ name: 'Ram\u0000esh <b>Patil</b>', message: 'Line one\nLine two \u0007 <script>x</script>', topic: 'land' }));
    const e = Object.values(db.data.enquiries)[0];
    assert.ok(!/[\u0000-\u0008]/.test(e.name + e.message)); assert.ok(e.message.includes('Line one\nLine two'));
    assert.strictEqual(e.topicLabel, 'Land owner');
    ok('control characters removed, newlines kept, stored as text'); }

  // 13. Enquiries never carry anything but the cleaned fields (no extra keys from the request).
  { fresh(); const db = fakeDb(), z = fakeZoho();
    await run(db, z, good({ isAdmin: true, role: 'ADMIN', crm: { status: 'SENT' }, createdAt: 'x', extra: { a: 1 } }));
    const e = Object.values(db.data.enquiries)[0];
    assert.deepStrictEqual(Object.keys(e).sort(), ['consentAt', 'consentVersion', 'createdAt', 'crm', 'email', 'message', 'name', 'org', 'page', 'phone', 'topic', 'topicLabel'].sort());
    assert.strictEqual(e.crm.status, 'SENT'); assert.ok(e.crm.id === 'lead1');
    ok('unknown fields in the request are ignored'); }

  console.log('\nenquiry tests passed');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
