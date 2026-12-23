process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8086';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-preview' });
const db = admin.firestore();
(async () => {
  for (const c of ['pre_registrations', 'marketing_leads', 'orders', 'users', 'wallet_transactions', 'milk_plans', 'plan_deliveries']) for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  const list = await admin.auth().listUsers(); for (const u of list.users) if ((u.email || '').endsWith('@customer.gddairy.in')) await admin.auth().deleteUser(u.uid);
  await db.collection('referral_codes').doc('TESTREF').set({ code: 'TESTREF', staffId: 'staff_mkt_test', affiliateName: 'Test Associate', role: 'MARKETING', active: true });
  console.log('ready');
})();
