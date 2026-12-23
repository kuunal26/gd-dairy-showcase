// Puts staff in different states into the EMULATOR, to look at the Staff & access screen and the staff apps.
//   9000000801  Asha Rider      an old login that was never linked (the case behind "Access not set up")
//   9000000802  Bala Manager    linked, but the access record (staff_roles) is missing
//   9000000803  Chitra Rider    no login at all
//   9000000804  Dev Rider       everything in order
//   9000000805  Eknath + Farid  one mobile number on two staff records
//   9000000806  (no staff)      an old login with no staff record: try "Add staff" with this number
// Every login gets the throw-away password below (it exists only in the emulator).
// Run:  node staff-access-seed.js   (also clears staff data, riders and warehouse managers in the emulator)
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8086';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-preview' });
const db = admin.firestore();

const PASSWORD = 'staff-test-pass-1';
const email = (phone) => `${phone}@staff.gddairy.in`;
async function login(phone) {
  try { await admin.auth().deleteUser((await admin.auth().getUserByEmail(email(phone))).uid); } catch {}
  return (await admin.auth().createUser({ email: email(phone), password: PASSWORD })).uid;
}
const staff = (id, fields) =>
  db.collection('staff_credentials').doc(id).set({
    id, username: id, status: 'ACTIVE', facilityOrRoute: 'Market Road', salaryOrRate: '₹5/L + ₹20/order',
    assignedAt: new Date().toISOString(), ...fields, authEmail: email(fields.phone), e164Phone: `+91${fields.phone}`,
  });
const profile = (collection, id, name, phone) =>
  db.collection(collection).doc(id).set({
    id, name, phone, hasCompletedOnboarding: true, termsAccepted: true, status: 'ACTIVE', kyc: { vehicleNo: 'MH11 TEST' }, strikes: [],
  });

(async () => {
  for (const c of ['staff_credentials', 'staff_roles', 'staff_secrets', 'riders', 'warehouse_managers', 'rate_limits']) {
    for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  }
  await login('9000000801');
  await staff('asha', { name: 'Asha Rider', role: 'RIDER', phone: '9000000801' });
  await profile('riders', 'asha', 'Asha Rider', '9000000801');

  const bala = await login('9000000802');
  await staff('bala', { name: 'Bala Manager', role: 'WAREHOUSE', phone: '9000000802', authUid: bala });
  await profile('warehouse_managers', 'bala', 'Bala Manager', '9000000802');

  await staff('chitra', { name: 'Chitra Rider', role: 'RIDER', phone: '9000000803' });

  const dev = await login('9000000804');
  await staff('dev', { name: 'Dev Rider', role: 'RIDER', phone: '9000000804', authUid: dev });
  await db.collection('staff_roles').doc(dev).set({ authUid: dev, staffDocId: 'dev', role: 'RIDER', phone: '9000000804', isActive: true });
  await profile('riders', 'dev', 'Dev Rider', '9000000804');

  await login('9000000805');
  await staff('eknath', { name: 'Eknath Rider', role: 'RIDER', phone: '9000000805' });
  await staff('farid', { name: 'Farid Rider', role: 'RIDER', phone: '9000000805' });

  await login('9000000806');
  console.log('staff seeded (emulator only). Logins use the password inside this script.');
})().catch((err) => { console.error(err); process.exit(1); });
