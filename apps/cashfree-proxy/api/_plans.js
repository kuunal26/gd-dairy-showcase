// Milk plans and the daily delivery records made from them.
const { Refusal } = require('./_orders');
const R = require('./_rules');
const { notifyLowWallet } = require('./_notify');

const deliveryId = (date, slot, uid) => `${date}_${slot}_${uid}`;

function planDue(plan, slot, date) {
  if (!plan || plan.status !== 'ACTIVE' || !plan.riderId) return [];
  if ((plan.pauses || []).some((p) => date >= p.from && date <= p.to)) return [];
  if (!R.scheduleIncludes(plan.schedule, plan.startDate, date)) return [];
  // A change never reaches a slot whose cutoff had already passed when it was made.
  if (plan.effective?.[slot] && date < plan.effective[slot]) return [];
  return (plan.lines || []).filter((l) => l.slot === slot);
}

/** Money already promised to deliveries that have not happened yet. */
async function reservedAmount(adminDb, uid, tx) {
  const q = adminDb.collection('plan_deliveries').where('customerId', '==', uid).where('status', '==', 'PENDING');
  const snap = tx ? await tx.get(q) : await q.get();
  // A stop left open by mistake stops holding money after a day.
  const since = R.addDays(R.ist().date, -1);
  return snap.docs.reduce((sum, d) => sum + (d.data().date >= since ? Number(d.data().amount || 0) : 0), 0);
}

// Creates (or revives a skipped) delivery for one plan, date and slot.
async function ensureDelivery(adminDb, uid, plan, date, slot) {
  const lines = planDue(plan, slot, date);
  if (!lines.length) return;
  const ref = adminDb.collection('plan_deliveries').doc(deliveryId(date, slot, uid));
  // Most calls find the record already there; skip the transaction for those.
  const found = await ref.get();
  if (found.exists && found.data().status !== 'SKIPPED_LOW_BALANCE') return;
  const userRef = adminDb.collection('users').doc(uid);
  const items = lines.map((l) => ({
    productId: l.productId,
    name: R.PLAN_MILK.find((m) => m.productId === l.productId)?.name || 'Milk',
    litres: l.litres,
    amount: R.lineAmount(l),
  }));
  const amount = R.linesAmount(lines);

  const skipped = await adminDb.runTransaction(async (t) => {
    const [existing, user] = await Promise.all([t.get(ref), t.get(userRef)]);
    if (existing.exists && existing.data().status !== 'SKIPPED_LOW_BALANCE') return null;
    const free = Number(user.data()?.walletBalance || 0) - (await reservedAmount(adminDb, uid, t));
    const status = free + 0.001 >= amount ? 'PENDING' : 'SKIPPED_LOW_BALANCE';
    if (existing.exists && status === 'SKIPPED_LOW_BALANCE') return null;
    t.set(ref, {
      id: ref.id,
      date,
      slot,
      customerId: uid,
      riderId: plan.riderId,
      name: plan.name || user.data()?.name || 'Customer',
      phone: plan.phone || user.data()?.phone || '',
      address: plan.address,
      pin: plan.pin,
      items,
      litres: lines.reduce((sum, l) => sum + l.litres, 0),
      amount,
      status,
      createdAt: new Date().toISOString(),
    });
    return status === 'SKIPPED_LOW_BALANCE' ? { balance: Math.max(0, free), amount } : null;
  });
  if (skipped) await notifyLowWallet(adminDb, uid, skipped.balance, skipped.amount);
}

/** Date and slot pairs whose change cutoff has passed, from today on: their lists are final. */
function lockedSlots(now = Date.now()) {
  const { date, minutes } = R.ist(now);
  const out = [];
  for (const d of [date, R.addDays(date, 1)]) {
    for (const slot of R.SLOTS) {
      // No new stops long after today's round has ended.
      if (d === date && minutes > (slot === 'MORNING' ? 11 * 60 : 21 * 60)) continue;
      if (R.isLocked(d, slot, now)) out.push({ date: d, slot });
    }
  }
  return out;
}

/** Makes every delivery record that is due. Safe to call any number of times. */
async function syncDeliveries(adminDb, now = Date.now()) {
  const plans = await adminDb.collection('milk_plans').where('status', '==', 'ACTIVE').get();
  for (const doc of plans.docs) {
    for (const { date, slot } of lockedSlots(now)) await ensureDelivery(adminDb, doc.id, doc.data(), date, slot);
  }
}

async function morningRoundDone(adminDb, now = Date.now()) {
  await syncDeliveries(adminDb, now);
  const snap = await adminDb.collection('plan_deliveries').where('date', '==', R.ist(now).date).get();
  return !snap.docs.some((d) => d.data().slot === 'MORNING' && d.data().status === 'PENDING');
}

function cleanPlan(input) {
  const lines = Array.isArray(input?.lines) ? input.lines : [];
  if (!lines.length || lines.length > 6) throw new Refusal('Choose at least one milk and quantity.');
  const seen = new Set();
  const clean = lines.map((l) => {
    const slot = String(l?.slot);
    const productId = String(l?.productId);
    const litres = Number(l?.litres);
    if (!R.SLOTS.includes(slot) || !R.PLAN_MILK.some((m) => m.productId === productId)) {
      throw new Refusal('Milk plans can only have milk.');
    }
    if (!(litres >= 0.5 && litres <= 20 && Number.isInteger(litres * 2))) {
      throw new Refusal('Quantity must be in half-litre steps, up to 20 L.');
    }
    if (seen.has(slot + productId)) throw new Refusal('Each milk can appear once per time slot.');
    seen.add(slot + productId);
    return { slot, productId, litres };
  });
  const schedule = String(input.schedule);
  if (!['DAILY', 'ALTERNATE_DAYS', 'WEEKDAYS'].includes(schedule)) throw new Refusal('Choose how often to deliver.');
  const address = String(input.address || '').trim().slice(0, 500);
  if (address.length < 10) throw new Refusal('Enter a complete delivery address.');
  const pin = { lat: Number(input.pin?.lat), lng: Number(input.pin?.lng) };
  const area = R.areaProblem(input.pin ? pin : null);
  if (area) throw new Refusal(area);
  return { lines: clean, schedule, address, pin };
}

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s));

const effectiveFrom = (now = Date.now()) => ({
  MORNING: R.firstChangeableDate('MORNING', now),
  EVENING: R.firstChangeableDate('EVENING', now),
});

module.exports = { effectiveFrom, planDue, ensureDelivery, lockedSlots, syncDeliveries, morningRoundDone, reservedAmount, cleanPlan, isDate };
