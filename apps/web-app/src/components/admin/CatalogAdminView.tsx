'use client';

// Products & prices: change prices and pack sizes, switch products or packs on and off, publish the price list,
// and put an earlier one back. Publishing sends the list to the server (PUBLISH_CATALOG); from then on the server
// charges it, the app and the website show it, and milk plans follow the milk prices.
// (HANDOVER.md, "Products & prices".) Names, pictures and descriptions are not editable here: they are in the code.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { callOps } from '@/lib/ops';
import { categories, products } from '@/baseline/demo';
import { COMING_SOON_CATEGORIES, PLAN_MILK } from '@/lib/rules';
import { CATALOG_URL, type LiveCatalog } from '@/lib/liveCatalog';

const UNITS = ['g', 'kg', 'mL', 'Litre'] as const;
type Unit = (typeof UNITS)[number];
const MAX_PACKS = 8;
const MAX_PRICE = 50000;
const BIG_CHANGE = 0.3; // a price that moves by more than this gets a warning in the review

interface EditPack {
  qty: string;
  unit: Unit;
  price: string;
  available: boolean;
}
interface EditProduct {
  available: boolean;
  packs: EditPack[];
}
// The list as the server stores it: pack labels like "250 g".
type Shape = { available: boolean; packs: { unit: string; price: number; available: boolean }[] };

const box = 'bg-white rounded-2xl border border-slate-200 p-4 space-y-3';
const field = 'h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm w-full disabled:bg-slate-50 disabled:text-slate-500';
const rs = (n: number) => `₹${n}`;
const qtyText = (q: number) => (Number.isInteger(q) ? String(q) : String(Math.round(q * 100) / 100));
const labelOf = (p: EditPack) => `${qtyText(Number(p.qty))} ${p.unit}`;
const isMilk = (id: string | number) => PLAN_MILK.some((m) => m.productId === String(id));

function toEdit(shape: Shape | undefined): EditProduct | null {
  if (!shape || !Array.isArray(shape.packs) || !shape.packs.length) return null;
  const packs: EditPack[] = [];
  for (const p of shape.packs) {
    const m = /^(\d+(?:\.\d+)?) (g|kg|mL|Litre)$/.exec(p.unit);
    if (!m) return null;
    packs.push({ qty: m[1], unit: m[2] as Unit, price: String(p.price), available: p.available });
  }
  return { available: shape.available, packs };
}

/** Why this product cannot be published yet, in plain words (the server checks the same things again). */
function problemsOf(e: EditProduct): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  e.packs.forEach((p, i) => {
    const place = `Pack ${i + 1}`;
    const q = Number(p.qty);
    if (p.qty.trim() === '' || !Number.isFinite(q) || q <= 0 || q > 100000 || Math.abs(q * 100 - Math.round(q * 100)) > 1e-6) {
      out.push(`${place}: enter the quantity (a number above 0, at most 2 decimals).`);
    }
    if (!/^\d+$/.test(p.price.trim()) || Number(p.price) < 1 || Number(p.price) > MAX_PRICE) {
      out.push(`${place}: the price must be a whole number of rupees from 1 to ${MAX_PRICE}.`);
    }
    if (Number.isFinite(q) && q > 0) {
      const label = labelOf(p);
      if (seen.has(label)) out.push(`Two packs are both ${label}.`);
      seen.add(label);
    }
  });
  return out;
}

const norm = (e: EditProduct) => [e.available, e.packs.map((p) => [Number(p.qty), p.unit, Number(p.price), p.available])];
const shapeOf = (e: EditProduct): Shape => ({ available: e.available, packs: e.packs.map((p) => ({ unit: labelOf(p), price: Number(p.price), available: p.available })) });

/** The same sentences the server writes into the history. */
function describe(name: string, prev: Shape, next: Shape): string[] {
  const lines: string[] = [];
  if (prev.available !== next.available) lines.push(`${name}: ${next.available ? 'back on sale' : 'taken off sale'}`);
  next.packs.forEach((pack, i) => {
    const old = prev.packs[i];
    if (!old) {
      lines.push(`${name}: new pack ${pack.unit} at ${rs(pack.price)}${pack.available ? '' : ' (off sale)'}`);
      return;
    }
    if (old.unit !== pack.unit) lines.push(`${name}: pack ${old.unit} is now ${pack.unit}`);
    if (old.price !== pack.price) lines.push(`${name} ${pack.unit}: ${rs(old.price)} → ${rs(pack.price)}`);
    if (old.available !== pack.available) lines.push(`${name} ${pack.unit}: ${pack.available ? 'back on sale' : 'taken off sale'}`);
  });
  return lines;
}

/** Price changes of more than 30%: worth a second look before publishing. */
function bigMoves(name: string, prev: Shape, next: Shape): string[] {
  const out: string[] = [];
  next.packs.forEach((pack, i) => {
    const old = prev.packs[i];
    if (old && old.price > 0 && Math.abs(pack.price - old.price) / old.price > BIG_CHANGE) {
      out.push(`${name} ${pack.unit}: ${rs(old.price)} → ${rs(pack.price)} is a change of ${Math.round((Math.abs(pack.price - old.price) / old.price) * 100)}%`);
    }
  });
  return out;
}

/** Price per kg or per litre, to help spot a pack priced by mistake. */
function perUnit(p: EditPack): string {
  const q = Number(p.qty);
  const price = Number(p.price);
  if (!(q > 0) || !(price > 0)) return '';
  const base = p.unit === 'g' || p.unit === 'mL' ? q / 1000 : q;
  const value = price / base;
  return `${rs(Math.round(value * 10) / 10)} per ${p.unit === 'g' || p.unit === 'kg' ? 'kg' : 'litre'}`;
}

const when = (iso?: string | null) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  } catch {
    return iso;
  }
};

const nameOf = (id: string) => products[Number(id)]?.name || `Product ${id}`;

export default function CatalogAdminView() {
  const [live, setLive] = useState<LiveCatalog | null>(null);
  const [draft, setDraft] = useState<Record<string, EditProduct>>({});
  const [unreadable, setUnreadable] = useState<string[]>([]);
  const [loadError, setLoadError] = useState('');
  const [history, setHistory] = useState<any[]>([]);
  const [historyError, setHistoryError] = useState('');
  const [review, setReview] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [putBack, setPutBack] = useState<any | null>(null);

  // Loads the live list. After a publish, `minVersion` makes it wait (up to about 5 seconds) until the server shows
  // the new version: a different server copy may answer with the previous one for a moment.
  const load = useCallback(async (minVersion = 0) => {
    setLoadError('');
    try {
      let data: any = null;
      for (let attempt = 0; attempt < 6; attempt++) {
        const res = await fetch(`${CATALOG_URL}?fresh=1&t=${Date.now()}`, { cache: 'no-store' });
        data = await res.json();
        if (!res.ok || !data?.success) throw new Error('bad answer');
        if (data.version >= minVersion) break;
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      const next: Record<string, EditProduct> = {};
      const bad: string[] = [];
      for (const p of products) {
        if (COMING_SOON_CATEGORIES.includes(p.category)) continue;
        const e = toEdit(data.products[String(p.id)]);
        if (e) next[String(p.id)] = e;
        else bad.push(p.name);
      }
      setLive(data);
      setDraft(next);
      setUnreadable(bad);
    } catch {
      setLoadError('Could not load the price list. Check your internet connection and try again.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'catalog_history'), orderBy('version', 'desc'), limit(20)),
        (snap) => {
          setHistory(snap.docs.map((d) => d.data()));
          setHistoryError('');
        },
        () => setHistoryError('The history of earlier price lists could not be read.')
      ),
    []
  );

  const base = useMemo(() => {
    const out: Record<string, EditProduct> = {};
    if (live) for (const p of products) {
      const e = toEdit(live.products[String(p.id)]);
      if (e) out[String(p.id)] = e;
    }
    return out;
  }, [live]);

  const ids = Object.keys(draft);
  const problems = (id: string) => problemsOf(draft[id]);
  const anyProblem = ids.some((id) => problems(id).length > 0);
  const changedIds = ids.filter((id) => base[id] && JSON.stringify(norm(draft[id])) !== JSON.stringify(norm(base[id])));
  const changes = anyProblem ? [] : changedIds.flatMap((id) => describe(nameOf(id), shapeOf(base[id]), shapeOf(draft[id])));
  const warnings = anyProblem ? [] : changedIds.flatMap((id) => bigMoves(nameOf(id), shapeOf(base[id]), shapeOf(draft[id])));

  const setProduct = (id: string, fn: (e: EditProduct) => EditProduct) => setDraft((d) => ({ ...d, [id]: fn(d[id]) }));
  const setPack = (id: string, i: number, patch: Partial<EditPack>) =>
    setProduct(id, (e) => ({ ...e, packs: e.packs.map((p, k) => (k === i ? { ...p, ...patch } : p)) }));
  const addPack = (id: string) =>
    setProduct(id, (e) => (e.packs.length >= MAX_PACKS ? e : { ...e, packs: [...e.packs, { qty: '', unit: e.packs[e.packs.length - 1].unit, price: '', available: true }] }));
  const dropPack = (id: string, i: number) => setProduct(id, (e) => ({ ...e, packs: e.packs.filter((_, k) => k !== i) }));
  const discard = () => {
    const next: Record<string, EditProduct> = {};
    for (const id of Object.keys(base)) next[id] = JSON.parse(JSON.stringify(base[id]));
    setDraft(next);
    setMessage(null);
  };

  const publish = async () => {
    if (!live) return;
    setBusy(true);
    setMessage(null);
    const payload: Record<string, unknown> = {};
    for (const id of changedIds) {
      const e = draft[id];
      payload[id] = { available: e.available, packs: e.packs.map((p) => ({ qty: Number(p.qty), unit: p.unit, price: Number(p.price), available: p.available })) };
    }
    const res = await callOps('PUBLISH_CATALOG', { baseVersion: live.version, products: payload, note: note.trim() });
    setBusy(false);
    if (res.success) {
      setReview(false);
      setNote('');
      setMessage({ ok: true, text: `Published as version ${res.version} (${res.changeCount} change${res.changeCount === 1 ? '' : 's'}). Orders are charged these prices now; the app and the website show them within about a minute.` });
      await load(res.version);
    } else {
      setReview(false);
      setMessage({ ok: false, text: res.error || 'Could not publish. Nothing was changed.' });
    }
  };

  // What putting an earlier version back would change (the server also keeps any pack added since, switched off).
  const putBackChanges = useMemo(() => {
    if (!putBack || !live) return [];
    const out: string[] = [];
    for (const id of Object.keys(base)) {
      const was = putBack.products?.[id] as Shape | undefined;
      const now = live.products[id] as Shape | undefined;
      if (!was || !now) continue;
      const packs = [...was.packs, ...now.packs.slice(was.packs.length).map((k) => ({ ...k, available: false }))];
      out.push(...describe(nameOf(id), now, { available: was.available, packs }));
    }
    return out;
  }, [putBack, live, base]);

  const restore = async () => {
    if (!live || !putBack) return;
    setBusy(true);
    setMessage(null);
    const res = await callOps('RESTORE_CATALOG', { baseVersion: live.version, version: putBack.version });
    setBusy(false);
    setPutBack(null);
    if (res.success) {
      setMessage({ ok: true, text: `Version ${putBack.version} is back, published as version ${res.version}. The app and the website show it within about a minute.` });
      await load(res.version);
    } else {
      setMessage({ ok: false, text: res.error || 'Could not put that version back. Nothing was changed.' });
    }
  };

  if (loadError) {
    return (
      <div className={box}>
        <p role="alert" className="text-red-700 font-semibold">{loadError}</p>
        <button type="button" className="gd-btn-a" onClick={() => load()}>Try again</button>
      </div>
    );
  }
  if (!live) return <p className="text-sm text-slate-500">Loading the price list…</p>;

  const published = live.source === 'published';

  return (
    <div className="space-y-4 text-sm text-slate-800 pb-24">
      <div className={box}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-base">Products &amp; prices</h3>
            <p className="text-xs text-slate-600 mt-1">
              {published
                ? `Live now: version ${live.version}, published ${when(live.publishedAt)}.`
                : 'No price list has been published yet: the app and the server use the prices from the last app update. Your first publish creates version 1.'}
            </p>
          </div>
          <button type="button" className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold" onClick={() => { setMessage(null); load(); }}>
            Reload
          </button>
        </div>
        <ul className="text-xs text-slate-600 list-disc pl-5 space-y-0.5">
          <li>Publishing changes what the server charges at once, and what the app and the website show within about a minute.</li>
          <li>Milk plans follow the milk prices. Orders that are already placed keep the price they were charged.</li>
          <li>A pack can be changed or switched off but not removed, so customers&rsquo; carts stay correct. Product names, pictures and descriptions are changed in the code.</li>
        </ul>
      </div>

      {message && (
        <p role={message.ok ? 'status' : 'alert'} className={`rounded-2xl p-3 font-semibold ${message.ok ? 'bg-emerald-50 border border-emerald-300 text-emerald-900' : 'bg-red-50 border border-red-300 text-red-900'}`}>
          {message.text}
        </p>
      )}
      {unreadable.length > 0 && (
        <p role="alert" className="rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 p-3">
          These products cannot be edited here because their pack sizes are in a form this page does not read: {unreadable.join(', ')}.
        </p>
      )}

      {categories
        .filter((c) => !COMING_SOON_CATEGORIES.includes(c.name))
        .map((cat) => {
          const inCategory = products.filter((p) => p.category === cat.name && draft[String(p.id)]);
          if (!inCategory.length) return null;
          return (
            <section key={cat.name} className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">{cat.name}</h4>
              {inCategory.map((p) => {
                const id = String(p.id);
                const e = draft[id];
                const milk = isMilk(id);
                const probs = problems(id);
                const changed = changedIds.includes(id);
                const baseCount = base[id]?.packs.length ?? 0;
                return (
                  <div key={id} className={`${box} ${changed ? 'ring-2 ring-emerald-300' : ''} ${e.available ? '' : 'bg-slate-50'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <b className="text-sm">{p.name}</b>
                        {changed && <span className="ml-2 text-[11px] font-bold text-emerald-700">changed</span>}
                        {milk && <p className="text-[11px] text-slate-500">Milk is sold in 1 Litre and 500 mL packs, which milk plans use. Only the prices can change.</p>}
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={e.available}
                          disabled={milk}
                          onChange={(ev) => setProduct(id, (x) => ({ ...x, available: ev.target.checked }))}
                          aria-label={`${p.name} on sale`}
                        />
                        On sale
                      </label>
                    </div>

                    <div className="space-y-2">
                      {e.packs.map((pack, i) => {
                        const fresh = i >= baseCount;
                        return (
                          <div key={i} className="grid grid-cols-2 sm:grid-cols-[110px_110px_130px_1fr_auto_auto] gap-2 items-center">
                            <input
                              className={field}
                              inputMode="decimal"
                              value={pack.qty}
                              disabled={milk}
                              placeholder="Quantity"
                              aria-label={`${p.name} pack ${i + 1} quantity`}
                              onChange={(ev) => setPack(id, i, { qty: ev.target.value })}
                            />
                            <select
                              className={field}
                              value={pack.unit}
                              disabled={milk}
                              aria-label={`${p.name} pack ${i + 1} unit`}
                              onChange={(ev) => setPack(id, i, { unit: ev.target.value as Unit })}
                            >
                              {UNITS.map((u) => (
                                <option key={u} value={u}>{u}</option>
                              ))}
                            </select>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">₹</span>
                              <input
                                className={`${field} pl-7`}
                                inputMode="numeric"
                                value={pack.price}
                                placeholder="Price"
                                aria-label={`${p.name} pack ${i + 1} price`}
                                onChange={(ev) => setPack(id, i, { price: ev.target.value })}
                              />
                            </div>
                            <span className="text-[11px] text-slate-500 col-span-2 sm:col-span-1">{perUnit(pack)}</span>
                            <label className="flex items-center gap-1.5 text-xs">
                              <input
                                type="checkbox"
                                checked={pack.available}
                                disabled={i === 0 || milk}
                                onChange={(ev) => setPack(id, i, { available: ev.target.checked })}
                                aria-label={`${p.name} pack ${i + 1} on sale`}
                              />
                              On sale
                            </label>
                            {fresh ? (
                              <button type="button" className="text-xs font-semibold text-red-700" onClick={() => dropPack(id, i)}>
                                Remove
                              </button>
                            ) : (
                              <span />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {!milk && e.packs.length < MAX_PACKS && (
                      <button type="button" className="text-xs font-semibold text-emerald-800" onClick={() => addPack(id)}>
                        + Add a pack size
                      </button>
                    )}
                    {probs.length > 0 && (
                      <ul role="alert" className="text-xs text-red-700 list-disc pl-5">
                        {probs.map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </section>
          );
        })}

      <div className={box}>
        <h3 className="font-semibold">Earlier price lists</h3>
        {historyError && <p className="text-xs text-red-700">{historyError}</p>}
        {!history.length && !historyError && <p className="text-xs text-slate-500">Nothing has been published from this page yet.</p>}
        <ul className="divide-y divide-slate-100">
          {history.map((h) => (
            <li key={h.version} className="py-2.5 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">
                  Version {h.version}
                  {h.version === live.version && <span className="ml-2 text-[11px] text-emerald-700">live now</span>}
                  {h.kind === 'RESTORE' && <span className="ml-2 text-[11px] text-slate-500">(put back from version {h.restoredFrom})</span>}
                </p>
                <p className="text-xs text-slate-500">
                  {when(h.publishedAt)} · {h.changeCount} change{h.changeCount === 1 ? '' : 's'}
                  {h.note ? ` · ${h.note}` : ''}
                </p>
                <details className="text-xs text-slate-600 mt-1">
                  <summary className="cursor-pointer">What changed</summary>
                  <ul className="list-disc pl-5 mt-1 space-y-0.5">
                    {(h.changes || []).map((c: string) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </details>
              </div>
              {h.version !== live.version && (
                <button type="button" className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold" onClick={() => setPutBack(h)}>
                  Put this back
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="fixed bottom-3 left-3 right-3 lg:left-64 z-30 flex justify-center pointer-events-none">
        <div className="pointer-events-auto bg-[#0C2B1C] text-white rounded-2xl px-4 py-3 flex flex-wrap items-center gap-3 shadow-lg max-w-3xl w-full">
          <span className="text-sm font-semibold flex-1 min-w-[150px]">
            {anyProblem ? 'Fix the marked problems to publish.' : changedIds.length ? `${changes.length} change${changes.length === 1 ? '' : 's'} ready to publish` : 'No changes yet'}
          </span>
          {changedIds.length > 0 && (
            <button type="button" className="h-9 px-3 rounded-xl bg-white/10 text-xs font-semibold" onClick={discard}>
              Discard changes
            </button>
          )}
          <button
            type="button"
            className="h-9 px-4 rounded-xl bg-white text-[#0C2B1C] text-sm font-bold disabled:opacity-50"
            disabled={anyProblem || changedIds.length === 0 || busy}
            onClick={() => setReview(true)}
          >
            Review &amp; publish
          </button>
        </div>
      </div>

      {review && (
        <div role="dialog" aria-modal="true" aria-label="Review the changes" className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-5 space-y-3">
            <h3 className="font-semibold text-base">Publish these changes?</h3>
            <ul className="list-disc pl-5 space-y-1">
              {changes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            {warnings.length > 0 && (
              <div role="alert" className="rounded-xl bg-amber-50 border border-amber-300 text-amber-950 p-3 text-xs space-y-1">
                <b>Please check these twice:</b>
                {warnings.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            )}
            <label className="block text-xs font-semibold">
              Note for the history (optional)
              <input className={`${field} mt-1 font-normal`} maxLength={120} value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="For example: winter prices" />
            </label>
            <p className="text-xs text-slate-600">Orders are charged these prices straight away. The app and the website show them within about a minute.</p>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" className="h-10 px-4 rounded-xl border border-slate-200 font-semibold" onClick={() => setReview(false)} disabled={busy}>
                Cancel
              </button>
              <button type="button" className="gd-btn-a" onClick={publish} disabled={busy}>
                {busy ? 'Publishing…' : 'Publish now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {putBack && (
        <div role="dialog" aria-modal="true" aria-label="Put an earlier price list back" className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-5 space-y-3">
            <h3 className="font-semibold text-base">Put version {putBack.version} back?</h3>
            {changedIds.length > 0 && <p role="alert" className="text-xs rounded-xl bg-amber-50 border border-amber-300 text-amber-950 p-3">The changes you have not published yet on this page will be lost.</p>}
            {putBackChanges.length ? (
              <>
                <p className="text-xs text-slate-600">The prices and settings of version {putBack.version} replace the live ones. This changes:</p>
                <ul className="list-disc pl-5 space-y-1">
                  {putBackChanges.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-xs text-slate-600">Nothing would change: the live list already matches that version.</p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" className="h-10 px-4 rounded-xl border border-slate-200 font-semibold" onClick={() => setPutBack(null)} disabled={busy}>
                Cancel
              </button>
              <button type="button" className="gd-btn-a" onClick={restore} disabled={busy || putBackChanges.length === 0}>
                {busy ? 'Working…' : 'Put it back'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
