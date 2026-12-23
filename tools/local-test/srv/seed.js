process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8086';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-preview' });
const db = admin.firestore();
async function staff(role, id, phone, name) {
  const email = `${phone}@staff.gddairy.in`;
  let u; try { u = await admin.auth().getUserByEmail(email); await admin.auth().updateUser(u.uid, { password: 'local-test-only-1' }); } catch { u = await admin.auth().createUser({ email, password: 'local-test-only-1' }); }
  await db.collection('staff_credentials').doc(id).set({ id, name, role, phone, authUid: u.uid, authEmail: email, status: 'ACTIVE' });
  await db.collection('staff_roles').doc(u.uid).set({ authUid: u.uid, staffDocId: id, role, phone, isActive: true });
}
(async () => {
  const cmd = process.argv[2];
  if (cmd === 'setup') {
    for (const c of ['orders', 'users', 'wallet_transactions', 'milk_plans', 'plan_deliveries', 'rider_earnings', 'staff_credentials', 'staff_roles']) for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
    await staff('WAREHOUSE', 'staff_warehouse_test', '9000000456', 'Test Manager');
    await staff('RIDER', 'staff_rider_test', '9000000789', 'Test Rider');
    await db.collection('warehouse_managers').doc('staff_warehouse_test').set({ id: 'staff_warehouse_test', termsAccepted: true, status: 'ACTIVE' });
    await db.collection('riders').doc('staff_rider_test').set({ id: 'staff_rider_test', name: 'Test Rider', phone: '9000000789', hasCompletedOnboarding: true, termsAccepted: true, status: 'ACTIVE', kyc: { vehicleNo: 'MH11 TEST' }, strikes: [] });
    return console.log('staff ready');
  }
  if (cmd === 'credit') for (const d of (await db.collection('users').get()).docs) { await d.ref.update({ walletBalance: 600, coins: 520 }); console.log('credited', d.id); }
  if (cmd === 'today') {
    const plan = (await db.collection('milk_plans').get()).docs[0];
    const p = plan.data(); const date = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
    const id = `${date}_EVENING_${plan.id}`;
    await db.collection('plan_deliveries').doc(id).set({ id, date, slot: 'EVENING', customerId: plan.id, riderId: p.riderId, name: p.name, phone: p.phone, address: p.address, pin: p.pin, items: [{ productId: '0', name: 'Cow Milk', litres: 1, amount: 73 }], litres: 1, amount: 73, status: 'PENDING', createdAt: new Date().toISOString() });
    console.log('stop for today created, rider', p.riderId);
  }
  if (cmd === 'show') {
    for (const d of (await db.collection('users').get()).docs) console.log('wallet', d.data().walletBalance, 'coins', d.data().coins);
    for (const d of (await db.collection('milk_plans').get()).docs) console.log('plan', d.data().status, d.data().schedule, JSON.stringify(d.data().lines), 'rider', d.data().riderId || '-', 'from', d.data().startDate);
    for (const d of (await db.collection('plan_deliveries').get()).docs) console.log('delivery', d.data().date, d.data().slot, d.data().status, d.data().charged ?? '-', d.data().photo ? 'photo' : '');
    for (const d of (await db.collection('orders').get()).docs) console.log('order', d.data().orderStatus, d.data().totalAmount, 'fee', d.data().deliveryFee, 'refunded', d.data().refundedAmount ?? '-');
  }
})();
