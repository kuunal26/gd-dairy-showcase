// Push notifications. Silent when nobody has turned them on; a failed push never stops the action.
const { getMessaging } = require('firebase-admin/messaging');

// Milk plan alerts, to the admin's own devices (turned on in Admin → Milk plans & wallet).
async function notifyAdmin(adminDb, title, body) {
  try {
    const ref = adminDb.collection('admin_alerts').doc('devices');
    const tokens = ((await ref.get()).data()?.tokens || []).slice(-10);
    if (!tokens.length) return;
    const sent = await getMessaging().sendEachForMulticast({
      tokens,
      notification: { title, body },
      webpush: { fcmOptions: { link: 'https://gddairy.in/admin' } },
    });
    // Forget devices that no longer exist, so old phones do not fill the list.
    const gone = tokens.filter((_, i) =>
      ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(sent?.responses?.[i]?.error?.code)
    );
    if (gone.length) await ref.set({ tokens: tokens.filter((t) => !gone.includes(t)) }, { merge: true });
  } catch (err) {
    console.error('admin alert failed:', err.code || err.message);
  }
}

async function notifyLowWallet(adminDb, uid, balance, dayValue) {
  try {
    const user = (await adminDb.collection('users').doc(uid).get()).data();
    const tokens = (user?.fcmTokens || []).slice(-5);
    if (!tokens.length) return;
    await getMessaging().sendEachForMulticast({
      tokens,
      notification: {
        title: 'GD Dairy: wallet is low',
        body: `₹${balance} left. A day of your milk plan is ₹${dayValue}. Recharge so your milk is not skipped.`,
      },
      webpush: { fcmOptions: { link: 'https://gddairy.in/app' } },
    });
  } catch (err) {
    console.error('low wallet push failed:', err.code || err.message);
  }
}

module.exports = { notifyLowWallet, notifyAdmin };
