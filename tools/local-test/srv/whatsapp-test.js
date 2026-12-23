// WhatsApp sending rules against an in-memory database and a pretend WhatsApp. Nothing leaves this computer.
const assert = require('assert');
const W = require('../../../apps/cashfree-proxy/api/_whatsapp');
const norm = (v) => { const d = String(v || '').replace(/\D/g, '').slice(-10); return /^[6-9]\d{9}$/.test(d) ? d : null; };

function fakeDb(data = {}) {
  const col = (n) => (data[n] ||= {});
  const ref = (n, id) => ({
    id,
    get: async () => ({ exists: id in col(n), data: () => (id in col(n) ? structuredClone(col(n)[id]) : undefined) }),
    create: async (v) => { if (id in col(n)) { const e = new Error('exists'); e.code = 6; throw e; } col(n)[id] = structuredClone(v); },
    set: async (v, o) => { col(n)[id] = o?.merge ? { ...col(n)[id], ...v } : structuredClone(v); },
    update: async (v) => { assert.ok(id in col(n), `update of missing ${n}/${id}`); Object.assign(col(n)[id], structuredClone(v)); },
    delete: async () => { delete col(n)[id]; },
  });
  const query = (n, f = [], after = '', max = 1e9) => ({
    where: (k, _o, v) => query(n, [...f, [k, v]], after, max),
    orderBy: () => query(n, f, after, max),
    startAfter: (a) => query(n, f, a, max),
    limit: (m) => query(n, f, after, m),
    get: async () => ({ docs: Object.keys(col(n)).sort().filter((id) => id > after && f.every(([k, v]) => col(n)[id][k] === v)).slice(0, max)
      .map((id) => { const snap = structuredClone(col(n)[id]); return { id, ref: ref(n, id), data: () => snap }; }) }),
    doc: (id) => ref(n, id),
  });
  let chain = Promise.resolve();
  return { data, collection: (n) => query(n), runTransaction: (fn) => (chain = chain.then(() => fn({ get: (r) => r.get(), set: (r, v, o) => r.set(v, o), update: (r, v) => r.update(v) }))) };
}

const env = { WHATSAPP_APP_SECRET: 's', WHATSAPP_VERIFY_TOKEN: 'v', WHATSAPP_TOKEN: 't', WHATSAPP_PHONE_ID: '1', WHATSAPP_DAILY_CAP: '1000' };
const noon = () => Date.parse('2026-12-07T06:30:00Z'); // 12:00 IST
const phone = (i) => `9${String(i).padStart(9, '0')}`;
const seed = (n) => fakeDb({
  wa_state: { webhook: { at: 'x' } },
  wa_contacts: Object.fromEntries(Array.from({ length: n }, (_, i) => [phone(i), { name: `P${i}`, optedOut: false, recent: [] }])),
  wa_campaigns: { c: { status: 'ACTIVE', template: 'x', language: 'mr', params: ['{name}'], tag: '', repeat: 'once', nextRunDate: '2026-12-07', cursor: '' } },
});
function fakeMeta(answer = () => null) {
  const to = [];
  return { to, fetcher: async (_u, o) => {
    const body = JSON.parse(o.body); const a = answer(body.to, to.length);
    if (a === 'throw') { to.push(body.to); throw new Error('timeout'); }
    if (a) return { json: async () => ({ error: a }) };
    to.push(body.to);
    return { json: async () => ({ messages: [{ id: `m${to.length}` }] }) };
  } };
}
const run = (db, m, extra = {}) => W.runCampaign(db, 'c', { env, fetcher: m.fetcher, now: noon, ...extra });

(async () => {
  let db = seed(250); let m = fakeMeta();
  let r = await run(db, m);
  assert.strictEqual(r.sent, 250); assert.ok(r.finished); assert.strictEqual(new Set(m.to).size, 250);
  assert.strictEqual(db.data.wa_campaigns.c.status, 'DONE'); assert.strictEqual(db.data.wa_days['2026-12-07'].count, 250);

  db = seed(50); m = fakeMeta();
  r = await run(db, m, { env: { ...env, WHATSAPP_DAILY_CAP: '23' } });
  assert.strictEqual(m.to.length, 23);
  r = await run(db, m);
  assert.strictEqual(m.to.length, 50); assert.strictEqual(new Set(m.to).size, 50, 'nobody twice after the cap');

  db = seed(30); m = fakeMeta();
  await Promise.all([run(db, m), run(db, m)]);
  await run(db, m);
  assert.strictEqual(m.to.length, 30, 'two runners'); assert.strictEqual(new Set(m.to).size, 30);
  assert.strictEqual(db.data.wa_days['2026-12-07'].count, 30);

  db = seed(25); m = fakeMeta((_t, n) => (n >= 12 ? { code: 190, message: 'token' } : null));
  r = await run(db, m);
  assert.strictEqual(db.data.wa_campaigns.c.status, 'PAUSED'); assert.ok(r.reason.startsWith('WhatsApp refused'));
  db.data.wa_campaigns.c.status = 'ACTIVE'; const m2 = fakeMeta();
  await run(db, m2);
  assert.strictEqual(new Set([...m.to, ...m2.to]).size, 25, 'everyone once'); assert.strictEqual(m.to.length + m2.to.length, 25);

  db = seed(5); m = fakeMeta((t) => (t.endsWith('2') ? 'throw' : t.endsWith('3') ? { code: 131026, message: 'no' } : null));
  r = await run(db, m); assert.strictEqual(r.failed, 1); assert.strictEqual(r.sent, 3); assert.strictEqual(r.unclear, 1);

  db = seed(4); db.data.wa_contacts[phone(0)].optedOut = true; db.data.wa_contacts[phone(1)].recent = ['2026-12-02', '2026-12-06'];
  m = fakeMeta(); r = await run(db, m); assert.strictEqual(m.to.length, 2); assert.strictEqual(r.skipped, 1);

  db = seed(3); m = fakeMeta();
  await run(db, m, { now: () => Date.parse('2026-12-07T15:00:00Z') }); assert.strictEqual(m.to.length, 0, 'night');
  await run(db, m, { env: {} }); assert.strictEqual(m.to.length, 0, 'not set up');
  db.data.wa_campaigns.c.status = 'PAUSED'; await run(db, m); assert.strictEqual(m.to.length, 0, 'paused');

  db = seed(3); db.data.wa_campaigns.c.repeat = 'weekly'; m = fakeMeta(); await run(db, m);
  assert.strictEqual(db.data.wa_campaigns.c.nextRunDate, '2026-12-14'); await run(db, m); assert.strictEqual(m.to.length, 3);

  db = seed(100); m = fakeMeta(() => 'throw'); r = await run(db, m);
  assert.strictEqual(db.data.wa_campaigns.c.status, 'PAUSED', 'outage pauses'); assert.strictEqual(m.to.length, 20);
  for (const code of [131057, 131063, 131016, 999999]) {
    db = seed(3); await run(db, fakeMeta(() => ({ code }))); assert.strictEqual(db.data.wa_campaigns.c.status, 'PAUSED', String(code));
    assert.strictEqual(Object.keys(db.data.wa_sends || {}).length, 0);
  }
  db = seed(3); delete db.data.wa_state.webhook; m = fakeMeta(); await run(db, m); assert.strictEqual(m.to.length, 0, 'webhook first');
  db = seed(40); db.data.wa_campaigns.d = { ...db.data.wa_campaigns.c }; db.data.wa_campaigns.e = { ...db.data.wa_campaigns.c }; m = fakeMeta();
  for (const id of ['c', 'd', 'e']) await W.runCampaign(db, id, { env, fetcher: m.fetcher, now: noon });
  assert.strictEqual(m.to.length, 80, 'two a week');
  db = seed(10); m = fakeMeta();
  await run(db, m, { env: { ...env, WHATSAPP_DAILY_CAP: '5' } }); await run(db, m, { env: { ...env, WHATSAPP_DAILY_CAP: '8' } });
  assert.strictEqual(new Set(m.to).size, 8, 'limit does not stick');
  assert.ok(W.missingSettings({ ...env, WHATSAPP_DAILY_CAP: '5000' }).length);

  db = fakeDb();
  const say = (from, body) => ({ entry: [{ changes: [{ value: { messages: [{ from, text: { body } }] } }] }] });
  await W.handleNotice(db, say('919000000001', 'STOP.'), norm);
  const added = await W.addContacts(db, { list: [{ phone: '9000000001' }, { phone: '9000000002' }, { phone: '123' }], source: 'form', tag: '', by: 'a' }, norm);
  assert.deepStrictEqual(added, { added: 1, already: 1, invalid: 1 });
  assert.strictEqual(db.data.wa_contacts['9000000001'].optedOut, true, 'import cannot undo STOP');
  await W.handleNotice(db, say('919000000002', 'बंद'), norm); assert.strictEqual(db.data.wa_contacts['9000000002'].optedOut, true);
  await W.handleNotice(db, say('919000000002', 'start'), norm); assert.strictEqual(db.data.wa_contacts['9000000002'].optedOut, false);
  await W.handleNotice(db, say('919000000009', 'stop'), norm); await W.handleNotice(db, say('919000000009', 'start'), norm);
  assert.strictEqual(db.data.wa_contacts['9000000009'].optedOut, true, 'START needs earlier consent');
  await W.handleNotice(db, say('919000000002', 'मेसेज थांबवा'), norm); assert.strictEqual(db.data.wa_contacts['9000000002'].optedOut, true);
  console.log('whatsapp-test: all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
