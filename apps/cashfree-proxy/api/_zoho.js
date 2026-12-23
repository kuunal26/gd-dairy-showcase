// Draft invoices in Zoho Books (India). Only reads orders and milk deliveries and keeps its own notes in
// invoice_sync; it never changes an order, a delivery or money. Off until the ZOHO_* variables are set.
// Tax is never worked out here: it comes from the items set up in Zoho Books.
const NAMES = ['ZOHO_CLIENT_ID', 'ZOHO_CLIENT_SECRET', 'ZOHO_REFRESH_TOKEN', 'ZOHO_ORG_ID', 'ZOHO_INVOICE_FROM', 'ZOHO_PRICES_INCLUDE_TAX'];
const ACCOUNTS = 'https://accounts.zoho.in/oauth/v2/token';
const API = 'https://www.zohoapis.in/books/v3';
const STALE_MS = 5 * 60 * 1000;

const round2 = (n) => Math.round(n * 100) / 100;
const istDate = (iso) => new Date(Date.parse(iso) + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

/** What is still to be set up. Names only, never values. */
function missingSettings(env = process.env) {
  const missing = NAMES.filter((n) => !String(env[n] || '').trim());
  if (!missing.includes('ZOHO_INVOICE_FROM') && !/^\d{4}-\d{2}-\d{2}$/.test(env.ZOHO_INVOICE_FROM)) missing.push('ZOHO_INVOICE_FROM');
  if (!missing.includes('ZOHO_PRICES_INCLUDE_TAX') && !['yes', 'no', 'nogst'].includes(env.ZOHO_PRICES_INCLUDE_TAX)) missing.push('ZOHO_PRICES_INCLUDE_TAX');
  return missing;
}

/** One invoice per delivered shop order, and one per customer per finished month of milk. */
async function invoicesDue(db, from, today) {
  const due = [];
  const orders = await db.collection('orders').where('orderStatus', '==', 'DELIVERED')
    .select('orderNumber', 'customerName', 'phone', 'items', 'deliveryFee', 'totalAmount', 'deliveredAt').get();
  for (const doc of orders.docs) {
    const o = doc.data();
    if (!o.deliveredAt || istDate(o.deliveredAt) < from) continue;
    const lines = (o.items || []).map((i) => ({ item: `${i.productName} (${i.unit})`, rate: i.price, quantity: i.quantity }));
    if (o.deliveryFee > 0) lines.push({ item: 'Delivery charge', rate: o.deliveryFee, quantity: 1 });
    due.push({
      key: `order-${doc.id}`, date: istDate(o.deliveredAt), name: o.customerName, phone: o.phone,
      note: `Order #${o.orderNumber}`, lines, total: o.totalAmount,
    });
  }

  // Delivery records carry a door photo, so only the fields needed are read.
  const milk = await db.collection('plan_deliveries').where('date', '>=', from).where('date', '<', `${today.slice(0, 7)}-01`)
    .select('date', 'status', 'customerId', 'name', 'phone', 'items').get();
  const months = new Map();
  for (const doc of milk.docs) {
    const d = doc.data();
    // Only milk that reached the door. A charged "customer not available" stop is left to the accountant.
    if (d.status !== 'DELIVERED') continue;
    const month = d.date.slice(0, 7);
    const key = `milk-${month}-${d.customerId}`;
    if (!months.has(key)) {
      const last = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).toISOString().slice(0, 10);
      months.set(key, { key, date: last, name: d.name, phone: d.phone, note: `Milk delivered in ${month}`, byLine: new Map(), total: 0 });
    }
    const bill = months.get(key);
    for (const i of d.items || []) {
      const item = `${i.name} (milk plan, per litre)`;
      const rate = round2(i.amount / i.litres);
      const id = `${item}|${rate}`;
      const line = bill.byLine.get(id) || { item, rate, quantity: 0 };
      line.quantity = round2(line.quantity + i.litres);
      bill.byLine.set(id, line);
      bill.total = round2(bill.total + i.amount);
    }
  }
  for (const { byLine, ...bill } of months.values()) due.push({ ...bill, lines: [...byLine.values()] });
  return due.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}

async function connect(env, fetcher) {
  const form = new URLSearchParams({
    grant_type: 'refresh_token', client_id: env.ZOHO_CLIENT_ID, client_secret: env.ZOHO_CLIENT_SECRET, refresh_token: env.ZOHO_REFRESH_TOKEN,
  });
  const token = await (await fetcher(ACCOUNTS, { method: 'POST', body: form, signal: AbortSignal.timeout(8000) })).json();
  if (!token.access_token) throw new Error(`Zoho did not accept the sign-in (${token.error || 'no token'}).`);
  return async function zoho(method, path, query = {}, body) {
    const url = `${API}${path}?${new URLSearchParams({ organization_id: env.ZOHO_ORG_ID, ...query })}`;
    const res = await fetcher(url, {
      method,
      headers: { Authorization: `Zoho-oauthtoken ${token.access_token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json();
    if (data.code !== 0) throw new Error(`Zoho: ${data.message || res.status}`);
    return data;
  };
}

async function createDraft(zoho, env, bill, itemIds) {
  // Made earlier but not noted here (a lost reply): use that one.
  const old = (await zoho('GET', '/invoices', { reference_number: bill.key })).invoices || [];
  const same = old.find((i) => i.reference_number === bill.key);
  if (same) return same.invoice_id;

  const lines = [];
  for (const line of bill.lines) {
    if (!itemIds.has(line.item)) {
      const found = (await zoho('GET', '/items', { name: line.item })).items || [];
      itemIds.set(line.item, found.find((i) => i.name === line.item)?.item_id || '');
    }
    if (!itemIds.get(line.item)) throw new Error(`Add the item "${line.item}" in Zoho Books, with its tax.`);
    lines.push({ item_id: itemIds.get(line.item), rate: line.rate, quantity: line.quantity });
  }

  const contactName = `${bill.name || 'Customer'} (${bill.phone || 'no number'})`;
  const gst = env.ZOHO_PRICES_INCLUDE_TAX !== 'nogst';
  const contacts = (await zoho('GET', '/contacts', { contact_name: contactName })).contacts || [];
  let contactId = contacts.find((c) => c.contact_name === contactName)?.contact_id;
  if (!contactId) {
    contactId = (await zoho('POST', '/contacts', {}, {
      contact_name: contactName, contact_type: 'customer',
      ...(gst ? { gst_treatment: 'consumer', place_of_contact: 'MH' } : {}),
    })).contact.contact_id;
  }
  // No "send" and no status change: it stays a draft until someone checks it in Zoho.
  const made = await zoho('POST', '/invoices', {}, {
    customer_id: contactId, reference_number: bill.key, date: bill.date, notes: bill.note, line_items: lines,
    ...(gst ? { is_inclusive_tax: env.ZOHO_PRICES_INCLUDE_TAX === 'yes', place_of_supply: 'MH' } : {}),
  });
  return made.invoice.invoice_id;
}

/** Makes as many draft invoices as fit in one request; press again for the rest. */
async function syncInvoices(db, { env = process.env, fetcher = fetch, now = Date.now(), limit = 20, budgetMs = 7000 } = {}) {
  const missing = missingSettings(env);
  if (missing.length) return { configured: false, missing };
  const started = Date.now();
  const due = await invoicesDue(db, env.ZOHO_INVOICE_FROM, istDate(new Date(now).toISOString()));
  const notes = db.collection('invoice_sync');
  const done = new Set((await notes.where('status', '==', 'DONE').select('status').get()).docs.map((d) => d.id));
  const waiting = due.filter((b) => !done.has(b.key));
  const result = { configured: true, created: 0, remaining: waiting.length, problems: [] };
  if (!waiting.length) return result;

  const zoho = await connect(env, fetcher);
  const itemIds = new Map();
  for (const bill of waiting) {
    if (result.created >= limit || Date.now() - started > budgetMs) break;
    const ref = notes.doc(bill.key);
    // Two presses at once must not bill the same thing twice.
    const mine = await db.runTransaction(async (t) => {
      const note = (await t.get(ref)).data();
      if (note && (note.status === 'DONE' || now - Date.parse(note.at) < STALE_MS)) return false;
      t.set(ref, { status: 'WORKING', at: new Date(now).toISOString() });
      return true;
    });
    if (!mine) continue;
    try {
      const invoiceId = await createDraft(zoho, env, bill, itemIds);
      await ref.set({ status: 'DONE', invoiceId, total: bill.total, at: new Date(now).toISOString() });
      result.created += 1;
      result.remaining -= 1;
    } catch (err) {
      await ref.delete();
      if (!result.problems.includes(err.message)) result.problems.push(err.message);
      if (result.problems.length >= 5) break;
    }
  }
  return result;
}

module.exports = { missingSettings, invoicesDue, syncInvoices };
