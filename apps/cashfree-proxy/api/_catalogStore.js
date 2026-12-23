// The live price list.
//
// What is for sale, in which pack sizes and at what price is kept in Firestore (catalog/published) and is
// changed from the admin panel (Products & prices). Names, categories and "coming soon" stay in the code
// (_catalog.js, made by gen-catalog.js from the app's product list). If no list has been published yet, the
// prices in _catalog.js are used, so ordering never depends on this document existing.
//
// The server prices every order from this list, the app and the website show it, and milk plans follow the milk
// prices in it. Every publish is also written to catalog_history, so any earlier list can be put back.
const BUNDLED = require('./_catalog');
const R = require('./_rules');
const { Refusal } = require('./_refusal');

const UNITS = ['g', 'kg', 'mL', 'Litre'];
const MAX_PACKS = 8;
const MAX_PRICE = 50000;
const NOTE_MAX = 120;

const publishedRef = (db) => db.collection('catalog').doc('published');
const historyRef = (db, version) => db.collection('catalog_history').doc(String(version));

// ─── The list as the code has it ───

function bundledPacks(product) {
  const packs = Array.isArray(product.packs) && product.packs.length
    ? product.packs
    : Object.entries(product.sizes || {}).map(([unit, price]) => ({ unit, price }));
  return packs.map((p) => ({ unit: String(p.unit), price: Number(p.price), available: true }));
}

const validPack = (p) =>
  p && typeof p.unit === 'string' && p.unit.length > 0 && typeof p.price === 'number' && Number.isFinite(p.price) && p.price >= 0;

/**
 * The list in force: the published one laid over the code's list. `pub` is the content of catalog/published, or
 * null. A product missing from (or damaged in) the published list keeps the code's prices.
 */
function mergeEffective(pub) {
  const out = {
    version: Number(pub?.version || 0),
    publishedAt: pub?.publishedAt || null,
    source: pub ? 'published' : 'bundled',
    products: {},
  };
  for (const [id, b] of Object.entries(BUNDLED)) {
    const live = pub?.products?.[id];
    const usable = live && Array.isArray(live.packs) && live.packs.length >= 1 && live.packs.every(validPack);
    out.products[id] = {
      name: b.name,
      category: b.category || '',
      sellable: b.sellable !== false,
      available: usable ? live.available !== false : true,
      packs: usable
        ? live.packs.map((p) => ({ unit: p.unit, price: p.price, available: p.available !== false }))
        : bundledPacks(b),
    };
  }
  return out;
}

const bundledEffective = () => mergeEffective(null);

async function loadCatalog(db) {
  const snap = await publishedRef(db).get();
  return mergeEffective(snap.exists ? snap.data() : null);
}

// A short memory for places where a few seconds of delay does not matter (the public list, milk-plan prices).
// Orders and payments never use it: they always read the current list.
let remembered = null;
async function cachedCatalog(db, ttlMs) {
  const now = Date.now();
  if (remembered && now - remembered.at < ttlMs) return remembered.value;
  const value = await loadCatalog(db);
  remembered = { at: now, value };
  return value;
}
const forgetCatalog = () => {
  remembered = null;
};

/** What anyone may see: ids, availability, pack sizes and prices. */
function publicView(eff) {
  const products = {};
  for (const [id, p] of Object.entries(eff.products)) {
    products[id] = { available: p.available, packs: p.packs.map((k) => ({ unit: k.unit, price: k.price, available: k.available })) };
  }
  return { success: true, version: eff.version, publishedAt: eff.publishedAt, source: eff.source, products };
}

/** Milk plans charge the 1 litre and 500 mL prices of the three milks, so they follow the list. */
function applyPlanPrices(eff) {
  for (const milk of R.PLAN_MILK) {
    const p = eff.products[milk.productId];
    if (!p) continue;
    const litre = p.packs.find((k) => k.unit === '1 Litre');
    const half = p.packs.find((k) => k.unit === '500 mL');
    if (litre && half && Number.isFinite(litre.price) && Number.isFinite(half.price)) {
      milk.litre = litre.price;
      milk.half = half.price;
    }
  }
}

async function refreshPlanPrices(db) {
  applyPlanPrices(await cachedCatalog(db, 20000));
}

// ─── Checking an edit ───

const isMilk = (id) => R.PLAN_MILK.some((m) => m.productId === id);

function quantityText(q) {
  return Number.isInteger(q) ? String(q) : String(Math.round(q * 100) / 100);
}

/**
 * Turns the admin's edit of one product into the stored form, or refuses it with a plain reason.
 *   edit = { available: boolean, packs: [{ qty: number, unit: 'g'|'kg'|'mL'|'Litre', price: whole rupees, available: boolean }] }
 * Pack sizes keep their place (customers' carts and the website's links point at a pack by its place), so a
 * pack can be changed, switched off or added at the end, never removed.
 */
function normalizeEdit(id, edit, before) {
  const name = before.name;
  if (!before.sellable) throw new Refusal(`${name} is not for sale yet, so its price cannot be changed here.`);
  if (!edit || typeof edit !== 'object' || typeof edit.available !== 'boolean') throw new Refusal(`Check the details of ${name}.`);
  if (!Array.isArray(edit.packs) || edit.packs.length < 1 || edit.packs.length > MAX_PACKS) {
    throw new Refusal(`${name} needs between 1 and ${MAX_PACKS} pack sizes.`);
  }
  if (edit.packs.length < before.packs.length) {
    throw new Refusal(`${name}: a pack size cannot be removed. Switch it off instead.`);
  }
  if (isMilk(id) && edit.available !== true) {
    throw new Refusal(`${name} is used by milk plans, so it cannot be switched off here.`);
  }

  const seen = new Set();
  const packs = edit.packs.map((p, i) => {
    const place = `${name}, pack ${i + 1}`;
    const unit = String(p?.unit);
    if (!UNITS.includes(unit)) throw new Refusal(`${place}: choose g, kg, mL or Litre.`);
    const qty = Number(p?.qty);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 100000 || Math.abs(qty * 100 - Math.round(qty * 100)) > 1e-6) {
      throw new Refusal(`${place}: enter the quantity (a number above 0, at most 2 decimals).`);
    }
    const price = p?.price;
    if (typeof price !== 'number' || !Number.isInteger(price) || price < 1 || price > MAX_PRICE) {
      throw new Refusal(`${place}: the price must be a whole number of rupees from 1 to ${MAX_PRICE}.`);
    }
    if (typeof p?.available !== 'boolean') throw new Refusal(`${place}: say whether it is on sale.`);
    if (i === 0 && p.available !== true) {
      throw new Refusal(`${name}: the first pack cannot be switched off. Switch the whole product off instead.`);
    }
    const label = `${quantityText(qty)} ${unit}`;
    if (seen.has(label)) throw new Refusal(`${name}: two packs are both ${label}.`);
    seen.add(label);
    return { unit: label, price, available: p.available };
  });

  // The three milks are priced in 1 litre and 500 mL packs by the milk-plan screens.
  if (isMilk(id)) {
    const labels = packs.map((p) => p.unit).join('|');
    if (packs.length !== 2 || labels !== '1 Litre|500 mL' || packs.some((p) => !p.available)) {
      throw new Refusal(`${name}: milk is sold in 1 Litre and 500 mL packs (milk plans use them). Only the prices can change.`);
    }
  }
  return { available: edit.available, packs };
}

/** The stored form of the whole list after applying `input` (a map of product id → edit) to `prev`. */
function applyEdits(input, prev) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Refusal('There is nothing to publish.');
  const products = {};
  for (const [id, p] of Object.entries(prev.products)) products[id] = { available: p.available, packs: p.packs.map((k) => ({ ...k })) };
  for (const [id, edit] of Object.entries(input)) {
    if (!Object.prototype.hasOwnProperty.call(prev.products, id)) throw new Refusal('This price list has a product the shop does not know. Reload the page and try again.');
    products[id] = normalizeEdit(id, edit, prev.products[id]);
  }
  return products;
}

const rs = (n) => `₹${n}`;

/** Plain sentences for every difference between two lists: what the admin confirms, and what history shows. */
function describeChanges(prev, nextProducts) {
  const lines = [];
  for (const id of Object.keys(prev.products).sort((a, b) => Number(a) - Number(b))) {
    const before = prev.products[id];
    const after = nextProducts[id];
    if (!after) continue;
    const name = before.name;
    if (before.available !== after.available) lines.push(`${name}: ${after.available ? 'back on sale' : 'taken off sale'}`);
    after.packs.forEach((pack, i) => {
      const old = before.packs[i];
      if (!old) {
        lines.push(`${name}: new pack ${pack.unit} at ${rs(pack.price)}${pack.available ? '' : ' (off sale)'}`);
        return;
      }
      if (old.unit !== pack.unit) lines.push(`${name}: pack ${old.unit} is now ${pack.unit}`);
      if (old.price !== pack.price) lines.push(`${name} ${pack.unit}: ${rs(old.price)} → ${rs(pack.price)}`);
      if (old.available !== pack.available) lines.push(`${name} ${pack.unit}: ${pack.available ? 'back on sale' : 'taken off sale'}`);
    });
  }
  return lines;
}

// ─── Publishing ───

const cleanNote = (note) => String(note ?? '').trim().slice(0, NOTE_MAX);

/**
 * Writes a new version of the list. `baseVersion` is the version the admin started from: if someone published
 * since, nothing is written. The previous version stays in catalog_history, which is how an earlier list is
 * put back.
 */
async function publish(db, { uid, baseVersion, products, note, kind = 'PUBLISH', restoredFrom = null }) {
  const result = await db.runTransaction(async (t) => {
    const snap = await t.get(publishedRef(db));
    const current = snap.exists ? snap.data() : null;
    const currentVersion = Number(current?.version || 0);
    if (Number(baseVersion) !== currentVersion) {
      throw new Refusal('The price list was changed by someone else since you opened it. Reload the page and try again.');
    }
    const prev = mergeEffective(current);
    const next = applyEdits(products, prev);
    const changes = describeChanges(prev, next);
    if (!changes.length) throw new Refusal('Nothing has changed.');

    const version = currentVersion + 1;
    const now = new Date().toISOString();
    const doc = { version, publishedAt: now, publishedBy: uid, note: cleanNote(note), products: next };
    t.set(publishedRef(db), doc);
    t.set(historyRef(db, version), {
      ...doc,
      kind,
      restoredFrom,
      changeCount: changes.length,
      changes: changes.slice(0, 60),
    });
    return { version, changeCount: changes.length, changes: changes.slice(0, 60) };
  });
  forgetCatalog();
  return { success: true, ...result };
}

/** Puts an earlier version back as a new version (nothing in the history is overwritten). */
async function restore(db, { uid, version, baseVersion, note }) {
  const v = Number(version);
  if (!Number.isInteger(v) || v < 1) throw new Refusal('Choose a version to put back.');
  const snap = await historyRef(db, v).get();
  if (!snap.exists) throw new Refusal('That version is not in the history.');
  const old = snap.data().products || {};
  // Packs the list has gained since that version stay, switched off, so every pack keeps its place.
  const current = await loadCatalog(db);
  const input = {};
  for (const [id, p] of Object.entries(current.products)) {
    if (!p.sellable) continue;
    const was = old[id];
    if (!was || !Array.isArray(was.packs) || !was.packs.length) continue;
    const packs = was.packs.map((k) => ({ ...parseLabel(k.unit), price: k.price, available: k.available !== false }));
    for (let i = was.packs.length; i < p.packs.length; i++) packs.push({ ...parseLabel(p.packs[i].unit), price: p.packs[i].price, available: false });
    input[id] = { available: was.available !== false, packs };
  }
  return publish(db, {
    uid,
    baseVersion,
    products: input,
    note: cleanNote(note) || `Version ${v} put back`,
    kind: 'RESTORE',
    restoredFrom: v,
  });
}

/** "250 g" → { qty: 250, unit: 'g' } (labels in the list are always made by quantityText). */
function parseLabel(label) {
  const m = /^(\d+(?:\.\d+)?) (g|kg|mL|Litre)$/.exec(String(label));
  return m ? { qty: Number(m[1]), unit: m[2] } : { qty: NaN, unit: '' };
}

module.exports = {
  UNITS,
  MAX_PACKS,
  MAX_PRICE,
  bundledEffective,
  mergeEffective,
  loadCatalog,
  cachedCatalog,
  forgetCatalog,
  publicView,
  applyPlanPrices,
  refreshPlanPrices,
  normalizeEdit,
  applyEdits,
  describeChanges,
  parseLabel,
  publish,
  restore,
};
