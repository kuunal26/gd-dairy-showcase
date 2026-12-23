// Cash on delivery: the cash a rider collects at the door, and the hand-over to the warehouse.
//   rider_cash_balance/{riderId}  what the rider still has to hand over (`owed`), with totals and the rider's name
//   rider_cash/{entryId}          one line per movement: COLLECTED (+), DEPOSITED (-), ADJUSTED (+ or -)
// Both are written only by the server (the database rules let the apps read them, never write). The apps show
// `owed` as a minus on the rider's account ("-₹1,240"): it returns to 0 when the warehouse records the cash received.
// Everything here runs inside a Firestore transaction: read `balanceOf` first, then write.
const { round2 } = require('./_money');

const BALANCE = 'rider_cash_balance';
const LEDGER = 'rider_cash';

const balanceRef = (db, riderId) => db.collection(BALANCE).doc(riderId);

/** The balance record as it is now (a rider who never collected cash has none: nothing owed). */
async function balanceOf(t, db, riderId) {
  const snap = await t.get(balanceRef(db, riderId));
  return snap.exists ? snap.data() : { riderId, owed: 0, collectedTotal: 0, depositedTotal: 0 };
}

/** Writes one ledger line and the new balance. `change` is + when the rider holds more cash, - when less. */
function move(t, db, current, { entryId, riderId, riderName, riderPhone, type, change, orderId, orderNumber, note, by, date }) {
  const owed = round2(Number(current.owed || 0) + change);
  const now = new Date().toISOString();
  t.create(db.collection(LEDGER).doc(entryId), {
    id: entryId,
    riderId,
    type,
    change: round2(change),
    balanceAfter: owed,
    date,
    createdAt: now,
    ...(orderId ? { orderId, orderNumber: orderNumber || '' } : {}),
    ...(note ? { note } : {}),
    ...(by ? { by } : {}),
  });
  t.set(balanceRef(db, riderId), {
    riderId,
    riderName: riderName || current.riderName || '',
    riderPhone: riderPhone || current.riderPhone || '',
    owed,
    collectedTotal: round2(Number(current.collectedTotal || 0) + (type === 'COLLECTED' ? change : 0)),
    depositedTotal: round2(Number(current.depositedTotal || 0) + (type === 'DEPOSITED' ? -change : 0)),
    ...(type === 'COLLECTED' ? { lastCollectedAt: now } : {}),
    ...(type === 'DEPOSITED' ? { lastDepositAt: now } : {}),
    updatedAt: now,
  }, { merge: true });
  return owed;
}

module.exports = { BALANCE, LEDGER, balanceRef, balanceOf, move };
