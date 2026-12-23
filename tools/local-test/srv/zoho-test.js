// Zoho invoice sync against an in-memory database and a pretend Zoho. Nothing leaves this computer.
const assert = require('assert');
const Z = require('../../../apps/cashfree-proxy/api/_zoho');

function fakeDb(data) {
  const query = (name, filters = []) => ({
    where: (f, op, v) => query(name, [...filters, [f, op, v]]),
    select: () => query(name, filters),
    get: async () => ({
      docs: Object.entries(data[name] || {})
        .filter(([, d]) => filters.every(([f, op, v]) => (op === '==' ? d[f] === v : op === '>=' ? d[f] >= v : d[f] < v)))
        .map(([id, d]) => ({ id, data: () => d })),
    }),
    doc: (id) => {
      const ref = {
        get: async () => ({ data: () => data[name]?.[id] }),
        set: async (v) => { (data[name] ||= {})[id] = v; },
        delete: async () => { delete data[name]?.[id]; },
      };
      return ref;
    },
  });
  return { data, collection: (n) => query(n), runTransaction: (fn) => fn({ get: (r) => r.get(), set: (r, v) => r.set(v) }) };
}

function fakeZoho(items) {
  const made = { invoices: [], contacts: [] };
  const fetcher = async (url, opts) => {
    const u = new URL(url);
    const reply = (x) => ({ json: async () => x });
    if (u.hostname === 'accounts.zoho.in') return reply({ access_token: 't' });
    const body = opts.method === 'POST' ? JSON.parse(opts.body) : null;
    const ok = (x) => reply({ code: 0, ...x });
    if (u.pathname.endsWith('/items')) return ok({ items: items.filter((n) => n === u.searchParams.get('name')).map((n) => ({ name: n, item_id: n })) });
    if (u.pathname.endsWith('/contacts')) {
      if (!body) return ok({ contacts: made.contacts.filter((c) => c.contact_name === u.searchParams.get('contact_name')) });
      const c = { ...body, contact_id: `c${made.contacts.length}` };
      made.contacts.push(c);
      return ok({ contact: c });
    }
    if (!body) return ok({ invoices: made.invoices.filter((i) => i.reference_number === u.searchParams.get('reference_number')) });
    const inv = { ...body, invoice_id: `i${made.invoices.length}` };
    made.invoices.push(inv);
    return ok({ invoice: inv });
  };
  return { made, fetcher };
}

const env = { ZOHO_CLIENT_ID: 'a', ZOHO_CLIENT_SECRET: 'b', ZOHO_REFRESH_TOKEN: 'c', ZOHO_ORG_ID: 'd', ZOHO_INVOICE_FROM: '2026-11-01', ZOHO_PRICES_INCLUDE_TAX: 'yes' };
const now = Date.parse('2026-12-07T10:00:00Z');
const order = (extra) => ({ orderStatus: 'DELIVERED', orderNumber: 'GD-ORD-1', customerName: 'Asha', phone: '9000000000', items: [{ productName: 'Cow Milk', unit: '1 Litre', price: 73, quantity: 2 }], deliveryFee: 10, totalAmount: 156, deliveredAt: '2026-12-01T05:00:00Z', ...extra });
const stop = (date, status, litres, amount) => ({ date, status, customerId: 'u1', name: 'Asha', phone: '9000000000', items: [{ name: 'Cow Milk', litres, amount }] });
const seed = () => fakeDb({
  orders: { o1: order(), old: order({ deliveredAt: '2026-10-01T05:00:00Z' }), failed: order({ orderStatus: 'FAILED' }) },
  plan_deliveries: {
    a: stop('2026-11-01', 'DELIVERED', 1, 73), b: stop('2026-11-02', 'DELIVERED', 1, 73), c: stop('2026-11-03', 'DELIVERED', 0.5, 37),
    d: stop('2026-11-04', 'FAILED_CUSTOMER', 1, 73), e: stop('2026-12-01', 'DELIVERED', 1, 73),
  },
});
const items = ['Cow Milk (1 Litre)', 'Delivery charge', 'Cow Milk (milk plan, per litre)'];

(async () => {
  let z = fakeZoho(items);
  assert.deepStrictEqual(await Z.syncInvoices(seed(), { env: {}, fetcher: z.fetcher }).then((r) => r.configured), false);

  const db = seed();
  const first = await Z.syncInvoices(db, { env, fetcher: z.fetcher, now });
  assert.deepStrictEqual(first, { configured: true, created: 2, remaining: 0, problems: [] });
  const milk = z.made.invoices.find((i) => i.reference_number === 'milk-2026-11-u1');
  assert.strictEqual(milk.date, '2026-11-30');
  assert.strictEqual(milk.line_items.reduce((s, l) => s + l.rate * l.quantity, 0), 183);
  assert.strictEqual(z.made.contacts.length, 1);
  assert.ok(z.made.invoices.every((i) => !('status' in i) && i.is_inclusive_tax === true));

  assert.strictEqual((await Z.syncInvoices(db, { env, fetcher: z.fetcher, now })).created, 0);
  db.data.invoice_sync = {}; // our notes lost: Zoho's reference number still stops a second invoice
  await Z.syncInvoices(db, { env, fetcher: z.fetcher, now });
  assert.strictEqual(z.made.invoices.length, 2);

  z = fakeZoho(['Delivery charge']);
  const db2 = seed();
  const bad = await Z.syncInvoices(db2, { env, fetcher: z.fetcher, now });
  assert.strictEqual(bad.created, 0);
  assert.strictEqual(bad.problems.length, 2);
  assert.strictEqual(z.made.invoices.length, 0);
  assert.deepStrictEqual(db2.data.invoice_sync, {});

  const db3 = seed();
  db3.data.invoice_sync = { 'order-o1': { status: 'WORKING', at: new Date(now).toISOString() } };
  z = fakeZoho(items);
  assert.strictEqual((await Z.syncInvoices(db3, { env, fetcher: z.fetcher, now })).created, 1);
  console.log('zoho-test: all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
