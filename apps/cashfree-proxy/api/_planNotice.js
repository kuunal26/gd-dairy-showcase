// What a customer did to their milk plan, kept on the plan for the admin: the "New and changed" list,
// the NEW marks and the phone alert. adminUnseen stays true until the admin marks the plan seen.
const R = require('./_rules');

const SCHEDULE = { DAILY: 'every day', ALTERNATE_DAYS: 'alternate days', WEEKDAYS: 'Monday to Friday' };
const SLOT = { MORNING: 'morning', EVENING: 'evening' };
const TITLE = {
  NEW: 'New milk plan',
  CHANGED: 'Milk plan changed',
  PAUSED: 'Milk plan paused',
  RESUMED: 'Milk plan resumed',
  HOLIDAY: 'Milk plan holiday',
  CANCELLED: 'Milk plan stopped',
};

const milk = (id) => R.PLAN_MILK.find((m) => m.productId === id)?.name || 'Milk';
const day = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const linesText = (lines) => (lines || []).map((l) => `${l.litres} L ${milk(l.productId)} ${SLOT[l.slot]}`).join(', ');

/** Short sentences for what differs between the plan that was saved before and the one saved now. */
function planChanges(old, next, today = R.ist().date) {
  const key = (l) => `${l.slot}|${l.productId}`;
  const what = (l) => `${milk(l.productId)} ${SLOT[l.slot]}`;
  const before = new Map((old.lines || []).map((l) => [key(l), l]));
  const after = new Map((next.lines || []).map((l) => [key(l), l]));
  const out = [];
  for (const [k, l] of after) {
    const was = before.get(k);
    if (!was) out.push(`Added ${l.litres} L ${what(l)}`);
    else if (was.litres !== l.litres) out.push(`${what(l)}: ${was.litres} L → ${l.litres} L`);
  }
  for (const [k, l] of before) if (!after.has(k)) out.push(`Removed ${l.litres} L ${what(l)}`);
  if (old.schedule !== next.schedule) out.push(`Days: ${SCHEDULE[old.schedule] || old.schedule} → ${SCHEDULE[next.schedule] || next.schedule}`);
  if (old.address !== next.address) out.push(`Address: ${old.address} → ${next.address}`);
  else if (old.pin && next.pin && R.distanceKm(old.pin, next.pin) > 0.05) out.push('Map pin moved');
  // Only a plan that has not begun yet can have its first day moved by the customer.
  if (old.startDate > today && next.startDate !== old.startDate) out.push(`First day: ${day(old.startDate)} → ${day(next.startDate)}`);
  return out;
}

/** The fields to store. Changes the admin has not seen yet are kept, and a new plan stays NEW until seen. */
function notice(old, kind, changes, at = new Date().toISOString()) {
  const open = old?.adminUnseen ? old.adminNotice : null;
  return {
    adminUnseen: true,
    adminNotice: {
      kind: open?.kind === 'NEW' && kind !== 'CANCELLED' ? 'NEW' : kind,
      at,
      changes: [...(open?.changes || []), ...changes.map((text) => ({ at, text }))].slice(-10),
    },
  };
}

/** savePlan rewrites the whole plan, so a save that changed nothing must carry the notice over. */
const keep = (old) => (old?.adminNotice ? { adminNotice: old.adminNotice, adminUnseen: !!old.adminUnseen } : {});

/** Title and text of the phone alert. No phone number or address: it shows on a lock screen. */
function alertFor(kind, name, changes, plan) {
  const who = name || 'A customer';
  const body =
    kind === 'NEW'
      ? `${who}: ${linesText(plan.lines)}, ${SCHEDULE[plan.schedule]} from ${day(plan.startDate)}.${plan.riderId ? '' : ' Assign a rider.'}`
      : `${who}: ${changes.map((c) => (c.startsWith('Address:') ? 'Address changed' : c)).join('; ')}`;
  return { title: TITLE[kind] || 'Milk plan update', body: body.slice(0, 200) };
}

module.exports = { planChanges, notice, keep, alertFor, day };
