process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8086';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'demo-preview' });
const db = admin.firestore();
(async () => {
  const email = 'owner@example.com';
  try { const u = await admin.auth().getUserByEmail(email); await admin.auth().updateUser(u.uid, { password: 'local-test-only-1', emailVerified: true }); }
  catch { await admin.auth().createUser({ email, password: 'local-test-only-1', emailVerified: true }); }
  await db.collection('staff_credentials').doc('r1').set({ id: 'r1', name: 'Test Rider', role: 'RIDER', phone: '9000000789', status: 'ACTIVE', username: 'rider1', facilityOrRoute: 'Market Road' });
  const now = new Date().toISOString();
  for (const [i, st] of ['PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'].entries()) await db.collection('orders').doc('ord_demo' + i).set({ id: 'ord_demo' + i, orderNumber: 'GD-ORD-100' + i, customerName: 'Test Person', phone: '9000000123', deliveryAddress: { formatted: 'Flat 7, Test Residency, Satara' }, totalAmount: 93 + i * 40, paymentStatus: 'PAID', orderStatus: st, createdAt: now });
  console.log('seeded');
})();
