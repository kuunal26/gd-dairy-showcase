// Wallet movements shared by the order and plan code. Always called inside a Firestore transaction.
const { COINS_PER_RUPEE_SPENT } = require('./_rules');

const round2 = (n) => Math.round(n * 100) / 100;

// `user` is the snapshot already read in this transaction.
function moveWallet(t, adminDb, user, uid, amount, description, extra = {}) {
  const balance = round2(Number(user.data()?.walletBalance || 0) + amount);
  const now = new Date().toISOString();
  const txnRef = adminDb.collection('wallet_transactions').doc();
  t.set(adminDb.collection('users').doc(uid), { walletBalance: balance, updatedAt: now, ...extra }, { merge: true });
  t.set(txnRef, {
    id: txnRef.id,
    customerId: uid,
    type: amount >= 0 ? 'CREDIT' : 'DEBIT',
    amount: Math.abs(round2(amount)),
    description: String(description).slice(0, 280),
    balanceAfter: balance,
    timestamp: now,
  });
  return balance;
}

const coinsFor = (rupees) => Math.floor(rupees * COINS_PER_RUPEE_SPENT);

function riderEarning(t, adminDb, id, riderId, date, type, amount, extra = {}) {
  if (!riderId || !(amount > 0)) return;
  t.set(adminDb.collection('rider_earnings').doc(id), {
    id,
    riderId,
    date,
    type,
    amount: round2(amount),
    createdAt: new Date().toISOString(),
    ...extra,
  });
}

module.exports = { round2, moveWallet, coinsFor, riderEarning };
