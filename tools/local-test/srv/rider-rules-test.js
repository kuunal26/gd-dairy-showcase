// Who may see and change a rider's profile (it holds Aadhaar, PAN and bank details).
// Needs the Firestore and Auth emulators with the rules to be tested copied into ../emulator.
const { createRequire } = require('module');
const { generateKeyPairSync } = require('crypto');
const path = require('path');
const root = createRequire(path.join(__dirname, '../../../package.json'));
const { initializeApp } = root('firebase/app');
const A = root('firebase/auth');
const F = root('firebase/firestore');
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
Object.assign(process.env, {
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8086', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: 'demo-preview', client_email: 't@demo-preview.iam.gserviceaccount.com', private_key: privateKey }),
});
const { getFirebaseAdmin } = require('./api/_firebaseAdmin');

let n = 0;
function client() {
  const app = initializeApp({ apiKey: 'x', projectId: 'demo-preview', authDomain: 'demo-preview.invalid' }, 'r' + n++);
  const auth = A.initializeAuth(app, { persistence: A.inMemoryPersistence });
  A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = F.getFirestore(app);
  F.connectFirestoreEmulator(db, '127.0.0.1', 8086);
  return { auth, db };
}
let bad = 0, total = 0;
const check = (label, ok, extra) => { total++; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', label, ok ? '' : String(extra).slice(0, 200)); };
const outcome = async (fn) => { try { await fn(); return 'allowed'; } catch (e) { return e.code === 'permission-denied' ? 'denied' : e.code || e.message; } };
const allowed = async (label, fn) => { const r = await outcome(fn); check(label, r === 'allowed', r); };
const denied = async (label, fn) => { const r = await outcome(fn); check(label, r === 'denied', r); };

// Exactly what the rider app saves at sign-up (submitRiderOnboarding in src/lib/rider.ts).
const fullProfile = (id, phone) => {
  const now = new Date().toISOString();
  return {
    id, name: 'Rider Test', phone, email: `${phone}@staff.gddairy.in`, routeId: 'ROUTE', area: 'Market Road, Satara',
    shift: 'MORNING', shiftStartTime: '06:00 AM', hasCompletedOnboarding: true, termsAccepted: true, termsAcceptedAt: now,
    signatureText: 'Rider Test',
    kyc: {
      panNumber: 'ABCDE1234F', aadhaarNumber: 'XXXX-XXXX-1234', vehicleNo: 'MH11AB1234', vehicleType: 'EV',
      vehicleInsuranceNo: 'INS1', personalAccidentInsuranceNo: 'PA1', bankAccountNo: '123456789012', bankIfsc: 'SBIN0000001',
      bankHolderName: 'Rider Test', bankBranch: 'Satara', residentialAddress: 'Flat 1, Satara', verificationStatus: 'PENDING',
    },
    strikesCount: 0, strikes: [], todayCompletedStops: 0, todayTotalStops: 4, todayLitres: 0, todayEarnings: 0,
    todayDiwaliBonus: 0, cashCollectedToday: 0, pendingPayout15Days: 0, diwaliBonusAccumulated: 0,
    diwaliPayoutMonth: 'Every October', status: 'ACTIVE', updatedAt: now,
  };
};

(async () => {
  F.setLogLevel('silent');
  const { adminDb: db, adminAuth } = getFirebaseAdmin();
  for (const c of ['riders', 'staff_roles']) for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  const stamp = String(Date.now()).slice(-9);

  const staff = async (role, phone, isActive = true) => {
    const c = client();
    await A.createUserWithEmailAndPassword(c.auth, `${phone}@staff.gddairy.in`, 'local-test-only-1');
    const uid = c.auth.currentUser.uid;
    const id = `staff_${role.toLowerCase()}_${phone}`;
    await db.collection('staff_roles').doc(uid).set({ authUid: uid, staffDocId: id, role, isActive });
    return { ...c, id, phone };
  };
  const a = await staff('RIDER', '7' + stamp);
  const b = await staff('RIDER', '6' + stamp);
  const stopped = await staff('RIDER', '8' + stamp, false);
  const wh = await staff('WAREHOUSE', '9' + stamp);
  const outsider = client();
  await A.createUserWithEmailAndPassword(outsider.auth, `customer${stamp}@example.com`, 'local-test-only-1');
  const nobody = client();

  const adminEmail = 'owner@example.com';
  let au; try { au = await adminAuth.getUserByEmail(adminEmail); } catch { au = await adminAuth.createUser({ email: adminEmail, password: 'local-test-only-1', emailVerified: true }); }
  await adminAuth.updateUser(au.uid, { password: 'local-test-only-1', emailVerified: true });
  const admin = client();
  await A.signInWithEmailAndPassword(admin.auth, adminEmail, 'local-test-only-1');

  const at = (who, id) => F.doc(who.db, 'riders', id);
  const seed = (id, phone, extra = {}) => db.collection('riders').doc(id).set({ ...fullProfile(id, phone), ...extra });
  await seed(b.id, b.phone);
  await seed(stopped.id, stopped.phone);

  console.log('\nA rider and their own profile');
  await allowed('a rider with no profile yet can look for it', () => F.getDoc(at(a, a.id)));
  await allowed('a rider can sign up (full profile)', () => F.setDoc(at(a, a.id), fullProfile(a.id, a.phone), { merge: true }));
  await allowed('a rider can read their own profile', () => F.getDoc(at(a, a.id)));
  await allowed('a rider can accept the terms', () => F.updateDoc(at(a, a.id), { termsAccepted: true, termsAcceptedAt: new Date().toISOString(), signatureText: 'A', status: 'ACTIVE', updatedAt: new Date().toISOString() }));
  await allowed('a rider can save the sign-up form again', () => F.setDoc(at(a, a.id), fullProfile(a.id, a.phone), { merge: true }));

  console.log('\nAnother rider\'s profile');
  await denied('cannot read it', () => F.getDoc(at(a, b.id)));
  await denied('cannot list all profiles', () => F.getDocs(F.collection(a.db, 'riders')));
  await denied('cannot change one field', () => F.updateDoc(at(a, b.id), { name: 'Changed' }));
  await denied('cannot change their bank account', () => F.updateDoc(at(a, b.id), { 'kyc.bankAccountNo': '999999999999' }));
  await denied('cannot overwrite it', () => F.setDoc(at(a, b.id), fullProfile(b.id, b.phone)));
  await denied('cannot delete it', () => F.deleteDoc(at(a, b.id)));
  await denied('cannot create a profile under another id', () => F.setDoc(at(a, 'staff_rider_made_up'), fullProfile('staff_rider_made_up', a.phone)));
  await denied('cannot delete their own either', () => F.deleteDoc(at(a, a.id)));

  console.log('\nStrikes and suspension');
  const strike = { id: 's1', level: 3, title: 'Late', reason: 'Test', timestamp: new Date().toISOString(), resolved: false };
  await seed(a.id, a.phone, { status: 'SUSPENDED', strikes: [strike, strike, strike], strikesCount: 3 });
  await denied('a rider cannot clear their own strikes', () => F.updateDoc(at(a, a.id), { strikes: [], strikesCount: 0, status: 'ACTIVE', updatedAt: new Date().toISOString() }));
  await denied('a rider cannot lift their own suspension', () => F.updateDoc(at(a, a.id), { status: 'ACTIVE' }));
  await denied('nor by saving the sign-up form again', () => F.setDoc(at(a, a.id), fullProfile(a.id, a.phone), { merge: true }));
  await allowed('a suspended rider can still correct their area', () => F.updateDoc(at(a, a.id), { area: 'Godoli, Satara' }));
  await allowed('the admin can clear strikes', () => F.updateDoc(at(admin, a.id), { strikes: [], strikesCount: 0, status: 'ACTIVE', updatedAt: new Date().toISOString() }));

  console.log('\nOthers');
  await denied('a suspended staff login cannot read its profile', () => F.getDoc(at(stopped, stopped.id)));
  await allowed('warehouse can read a profile', () => F.getDoc(at(wh, b.id)));
  await allowed('warehouse can update a profile', () => F.updateDoc(at(wh, b.id), { area: 'Powai Naka, Satara' }));
  await denied('warehouse cannot delete a profile', () => F.deleteDoc(at(wh, b.id)));
  await denied('a customer cannot read one', () => F.getDoc(at(outsider, b.id)));
  await denied('a customer cannot write one', () => F.setDoc(at(outsider, b.id), fullProfile(b.id, b.phone)));
  await denied('a visitor cannot read one', () => F.getDoc(at(nobody, b.id)));
  await allowed('the admin can read any profile', () => F.getDoc(at(admin, b.id)));
  await allowed('the admin can create one', () => F.setDoc(at(admin, 'rider_9000000000'), fullProfile('rider_9000000000', '9000000000'), { merge: true }));
  await allowed('the admin can delete one', () => F.deleteDoc(at(admin, b.id)));

  console.log(`\n${total - bad} of ${total} passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
