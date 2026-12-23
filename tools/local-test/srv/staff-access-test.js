// Tests of the staff access repair (ops.js REPAIR_STAFF_ACCESS): a staff login whose access record is missing is
// refused by the database ("Access not set up"); after the repair it works. Also: old logins are linked, the password
// can be set, suspended staff stay blocked, bad data and two records on one number are reported, nothing is changed
// twice, only the admin may ask. Runs against the emulators and the local server (local.js on :8787).
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8086';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-preview' });
const db = admin.firestore();

const API = 'http://localhost:8787/api';
const ADMIN_EMAIL = 'owner@example.com';
const TEST_PASSWORD = 'local-test-only-1'; // exists only in the emulator
const results = [];
const check = (name, ok, extra = '') => {
  results.push(ok);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
};

const call = (method, path, body, headers = {}) =>
  fetch(`${API}/${path}`, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })
    .then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
const bearer = (who) => ({ Authorization: `Bearer ${who.token}` });
const repair = (who, body = {}) => call('POST', 'ops', { action: 'REPAIR_STAFF_ACCESS', ...body }, who ? bearer(who) : {});

async function exchange(uid) {
  const custom = await admin.auth().createCustomToken(uid);
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=x', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  return (await r.json()).idToken;
}
async function adminLogin() {
  let u;
  try { u = await admin.auth().getUserByEmail(ADMIN_EMAIL); await admin.auth().updateUser(u.uid, { password: TEST_PASSWORD, emailVerified: true }); }
  catch { u = await admin.auth().createUser({ email: ADMIN_EMAIL, password: TEST_PASSWORD, emailVerified: true }); }
  const r = await signIn(ADMIN_EMAIL, TEST_PASSWORD);
  return { uid: u.uid, token: r.idToken };
}
async function signIn(email, password) {
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const j = await r.json();
  return { ok: r.ok, uid: j.localId, idToken: j.idToken };
}
// What the staff app does first: read its own profile. The database lets only an active staff login do it.
const readsProfile = async (idToken, collection, id) =>
  (await fetch(`http://127.0.0.1:8086/v1/projects/demo-preview/databases/(default)/documents/${collection}/${id}`, { headers: { Authorization: `Bearer ${idToken}` } })).status;

const EMAIL = (phone) => `${phone}@staff.gddairy.in`;
async function removeLogin(phone) {
  try { await admin.auth().deleteUser((await admin.auth().getUserByEmail(EMAIL(phone))).uid); } catch {}
}
async function login(phone, password = 'old-pass-1') {
  await removeLogin(phone);
  return (await admin.auth().createUser({ email: EMAIL(phone), password })).uid;
}
const staff = (id, fields) => db.collection('staff_credentials').doc(id).set({ id, name: `Person ${id}`, username: id, status: 'ACTIVE', ...fields });
const roleOf = async (uid) => (await db.collection('staff_roles').doc(uid).get()).data();
const credOf = async (id) => (await db.collection('staff_credentials').doc(id).get()).data();

(async () => {
  for (const c of ['staff_credentials', 'staff_roles', 'staff_secrets', 'rate_limits', 'riders', 'warehouse_managers'])
    for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  const adm = await adminLogin();
  const cust = { uid: 'cust_7000009901', token: null };
  await admin.auth().createUser({ uid: cust.uid, email: '7000009901@customer.gddairy.in', emailVerified: true }).catch(() => {});
  cust.token = await exchange(cust.uid);
  const someStaff = await login('7000009902');
  const staffWho = { token: await exchange(someStaff) };

  // ─── only the admin ───
  let r = await repair(null);
  check('without sign-in: refused', r.status === 401);
  r = await repair(cust);
  check('a customer cannot repair staff access', r.status === 400 && /administrator/i.test(r.body.error || ''), JSON.stringify(r.body));
  r = await repair(staffWho);
  check('a staff login cannot repair staff access', r.status === 400 && /administrator/i.test(r.body.error || ''));

  // ─── the situations ───
  await removeLogin('7000001001');                                           // A: an old login nobody linked (it could be a stranger's: it also has a phone number of its own)
  const uidA = (await admin.auth().createUser({ email: EMAIL('7000001001'), password: 'old-pass-1', phoneNumber: '+917000001001' })).uid;
  await staff('A', { role: 'RIDER', phone: '7000001001' });
  const uidB = await login('7000001002');                                    // B: linked, access record missing
  await staff('B', { role: 'WAREHOUSE', phone: '7000001002', authUid: uidB });
  const uidC = await login('7000001003');                                    // C: suspended, but the access record says active
  await staff('C', { role: 'RIDER', phone: '7000001003', status: 'SUSPENDED', authUid: uidC });
  await db.collection('staff_roles').doc(uidC).set({ authUid: uidC, staffDocId: 'C', role: 'RIDER', isActive: true });
  await removeLogin('7000001004');
  await staff('D', { role: 'RIDER', phone: '7000001004' });                  // D: no login at all
  const uidE = await login('7000001005', 'old-pass-1');                      // E: linked, fine, but the admin will change the password
  await staff('E', { role: 'RIDER', phone: '7000001005', authUid: uidE });
  await staff('F', { role: 'RIDER', phone: '12345' });                       // F: not a mobile number
  await login('7000001007');                                                 // G and H: one number on two records, an old login nobody linked
  await staff('G', { role: 'RIDER', phone: '7000001007' });
  await staff('H', { role: 'WAREHOUSE', phone: '7000001007' });
  const uidI = await login('7000001008');                                    // I: points at a login that no longer exists; the login that does exist is not linked
  await staff('I', { role: 'RIDER', phone: '7000001008', authUid: 'gone_login_uid' });
  await db.collection('staff_roles').doc('gone_login_uid').set({ authUid: 'gone_login_uid', staffDocId: 'I', role: 'RIDER', isActive: true });
  await login('7000001009');                                                 // J: a role the apps do not know
  await staff('J', { role: 'BOSS', phone: '7000001009' });
  const uidK = await login('7000001010');                                    // K and L: one number on two records; the login and its access record belong to L
  await staff('K', { role: 'RIDER', phone: '7000001010' });
  await staff('L', { role: 'RIDER', phone: '7000001010', authUid: uidK });
  await db.collection('staff_roles').doc(uidK).set({ authUid: uidK, staffDocId: 'L', role: 'RIDER', isActive: true });
  const uidM = await login('7000001012');                                    // M: a Business Associate, an old login nobody linked
  await staff('M', { role: 'MARKETING', phone: '7000001012' });
  const uidN = await login('7000001013');                                    // N: an old login whose access record names a staff record that was deleted
  await staff('N', { role: 'RIDER', phone: '7000001013' });
  await db.collection('staff_roles').doc(uidN).set({ authUid: uidN, staffDocId: 'DELETED_STAFF', role: 'WAREHOUSE', isActive: true });
  const uidO = await login('7000001014');                                    // O: in order, only the informational fields of the access record are missing
  await staff('O', { role: 'RIDER', phone: '7000001014', authUid: uidO, authEmail: EMAIL('7000001014'), e164Phone: '+917000001014' });
  await db.collection('staff_roles').doc(uidO).set({ authUid: uidO, staffDocId: 'O', role: 'RIDER', isActive: true });
  const uidP = await login('7000001015');                                    // P and Q: damaged data, both records name the same login
  await staff('P', { role: 'RIDER', phone: '7000001015', authUid: uidP });
  await staff('Q', { role: 'RIDER', phone: '7000001015', authUid: uidP });
  const uidR = await login('7000001016');                                    // R: not linked on the record, but the saved password (written by the panel) names the login
  await staff('R', { role: 'RIDER', phone: '7000001016' });
  await db.collection('staff_secrets').doc('R').set({ staffId: 'R', authUid: uidR, authEmail: EMAIL('7000001016'), password: 'old-pass-1' });

  // The symptom: signed in, but the database refuses the app's first read.
  const tokenA = (await signIn(EMAIL('7000001001'), 'old-pass-1')).idToken;
  const tokenB = (await signIn(EMAIL('7000001002'), 'old-pass-1')).idToken;
  const tokenC = (await signIn(EMAIL('7000001003'), 'old-pass-1')).idToken;
  check('before: a rider login with no access record is refused (this is "Access not set up")', (await readsProfile(tokenA, 'riders', 'A')) === 403);
  check('before: a warehouse login with no access record is refused', (await readsProfile(tokenB, 'warehouse_managers', 'B')) === 403);

  // ─── repair everyone ───
  r = await repair(adm);
  const report = r.body;
  const problemOf = (id) => (report.problems || []).find((p) => p.id === id)?.problem || '';
  const kindOf = (id) => (report.problems || []).find((p) => p.id === id)?.kind || '';
  check('the repair answers with what it checked and fixed', r.status === 200 && report.success && report.checked === 18 && Array.isArray(report.fixedNames), JSON.stringify(report).slice(0, 220));
  check('fixed on its own: B, C, E (linked, access record missing or wrong), L, P, R (the saved password names the login)', ['Person B', 'Person C', 'Person E', 'Person L', 'Person P', 'Person R'].every((n) => report.fixedNames.includes(n)) && report.fixedNames.length === 6, report.fixedNames.join(', '));
  check('O: a login that was already in order is not reported as fixed (only informational fields were missing)', !report.fixedNames.includes('Person O'), report.fixedNames.join(', '));
  check('reported: D (no login yet) in plain words', /No login exists/.test(problemOf('D')), problemOf('D'));
  check('reported: F (not a mobile number)', /not a valid 10-digit/.test(problemOf('F')), problemOf('F'));
  check('reported: J (a role the apps do not know)', /not one the apps know/.test(problemOf('J')), problemOf('J'));
  check('reported: K (its login belongs to another staff record)', /already uses this number's login/.test(problemOf('K')) && /Person L/.test(problemOf('K')), problemOf('K'));
  check('reported: Q (damaged data: two records on one login)', /same mobile number/.test(problemOf('Q')) && /Person P/.test(problemOf('Q')), problemOf('Q'));
  check('reported: old logins nobody linked (A, G, H, I, M, N) are not taken over, and the reason says what to do', ['A', 'G', 'H', 'I', 'M', 'N'].every((i) => kindOf(i) === 'unlinked-login' && /Press Password/.test(problemOf(i))), ['A', 'G', 'H', 'I', 'M', 'N'].map((i) => `${i}:${kindOf(i)}`).join(' '));
  check('each problem carries a kind the admin screen can act on', kindOf('D') === 'no-login' && kindOf('F') === 'bad-phone' && kindOf('J') === 'bad-role' && kindOf('K') === 'login-taken' && kindOf('Q') === 'shared-number', ['D', 'F', 'J', 'K', 'Q'].map((i) => `${i}:${kindOf(i)}`).join(' '));
  check('nothing else is reported', (report.problems || []).length === 11, (report.problems || []).map((p) => p.id).join(','));

  // The security point: an old login that nobody linked could belong to a stranger who registered the address first.
  check('A: the old login was NOT linked and got no access record', !(await credOf('A')).authUid && !(await roleOf(uidA)));
  check('A: so a stranger who knows its password is still refused by the database', (await signIn(EMAIL('7000001001'), 'old-pass-1')).ok && (await readsProfile(tokenA, 'riders', 'A')) === 403);
  check('the same for G, H, I, M and N: no link, no access record made for them', !(await credOf('G')).authUid && !(await credOf('H')).authUid && !(await credOf('M')).authUid && !(await credOf('N')).authUid && (await credOf('I')).authUid === 'gone_login_uid' && !(await roleOf(uidI)) && (await roleOf(uidN))?.staffDocId === 'DELETED_STAFF');
  check('B: the missing access record was made (warehouse)', (await roleOf(uidB))?.role === 'WAREHOUSE' && (await roleOf(uidB)).isActive === true);
  check('C: suspended staff get an access record that says "not active"', (await roleOf(uidC))?.isActive === false);
  check('E: the access record was made', (await roleOf(uidE))?.staffDocId === 'E' && (await roleOf(uidE)).role === 'RIDER');
  check('L keeps its record; K got no link', (await roleOf(uidK))?.staffDocId === 'L' && !(await credOf('K')).authUid && (await credOf('L')).authUid === uidK);
  check('P took the login; Q did not', (await roleOf(uidP))?.staffDocId === 'P');
  const roleR = await roleOf(uidR);
  check('R: linked through the saved password, access record made, password untouched', (await credOf('R')).authUid === uidR && roleR?.staffDocId === 'R' && (await signIn(EMAIL('7000001016'), 'old-pass-1')).ok);
  check('the invalid ones were not touched (D, F, J)', !(await credOf('D')).authUid && !(await credOf('F')).authUid && !(await credOf('J')).authUid);

  check('after: the warehouse login now reads its profile (404 = allowed, nothing saved yet)', (await readsProfile(tokenB, 'warehouse_managers', 'B')) === 404);
  check('after: a suspended login stays refused', (await readsProfile(tokenC, 'riders', 'C')) === 403);

  // ─── again: nothing is changed twice ───
  r = await repair(adm);
  check('running it again changes nothing and finds the same problems', r.body.fixed === 0 && r.body.problems.length === 11 && r.body.checked === 18, JSON.stringify(r.body).slice(0, 160));

  // ─── one person, with a password: the admin takes the login over ───
  r = await repair(adm, { staffId: 'D', password: 'Newpass-77' });
  const uidD = (await credOf('D')).authUid;
  check('D, with a password: the login is made, linked, and the password works', r.status === 200 && r.body.fixed === 1 && !!uidD && (await signIn(EMAIL('7000001004'), 'Newpass-77')).ok && (await roleOf(uidD))?.staffDocId === 'D', JSON.stringify(r.body));
  check('the password is kept where the admin can see and reset it', (await db.collection('staff_secrets').doc('D').get()).data()?.password === 'Newpass-77');
  r = await repair(adm, { staffId: 'E', password: 'Newer-pass-8' });
  check('E, with a new password: the old password stops working and the new one works', r.status === 200 && !(await signIn(EMAIL('7000001005'), 'old-pass-1')).ok && (await signIn(EMAIL('7000001005'), 'Newer-pass-8')).ok, JSON.stringify(r.body));
  r = await repair(adm, { staffId: 'A', password: 'Taken-over-1' });
  const userA = await admin.auth().getUser(uidA);
  check('A, with a password: the old login is taken over (old password dead, new one works, linked, access made)', r.status === 200 && r.body.fixed === 1 && !(await signIn(EMAIL('7000001001'), 'old-pass-1')).ok && (await signIn(EMAIL('7000001001'), 'Taken-over-1')).ok && (await credOf('A')).authUid === uidA && (await roleOf(uidA))?.staffDocId === 'A', JSON.stringify(r.body));
  check('A: any other way into the old login (its phone number) is removed', !userA.providerData.some((p) => p.providerId === 'phone') && !userA.phoneNumber, userA.providerData.map((p) => p.providerId).join(','));
  r = await repair(adm, { staffId: 'I', password: 'Relinked-pass-2' });
  check('I, with a password: moved to the login that exists; the leftover access record of the old login is gone', r.status === 200 && (await credOf('I')).authUid === uidI && (await roleOf(uidI))?.staffDocId === 'I' && !(await db.collection('staff_roles').doc('gone_login_uid').get()).exists, JSON.stringify(r.body));
  r = await repair(adm, { staffId: 'M', password: 'Associate-pass-3' });
  check('M, with a password: a Business Associate is covered too', r.status === 200 && (await roleOf(uidM))?.role === 'MARKETING' && (await credOf('M')).authUid === uidM && (await signIn(EMAIL('7000001012'), 'Associate-pass-3')).ok, JSON.stringify(r.body));
  r = await repair(adm, { staffId: 'N', password: 'Fresh-pass-4' });
  check('N, with a password: an access record that names a deleted staff record is taken over (right person, right role)', r.status === 200 && (await roleOf(uidN))?.staffDocId === 'N' && (await roleOf(uidN)).role === 'RIDER' && (await credOf('N')).authUid === uidN, JSON.stringify(r.body));
  r = await repair(adm, { staffId: 'G', password: 'Another-pass-9' });
  check('G, with a password: takes the old login of a number that two records share', r.status === 200 && (await signIn(EMAIL('7000001007'), 'Another-pass-9')).ok, JSON.stringify(r.body));
  r = await repair(adm, { staffId: 'H' });
  check('H, the other record on that number, is then told the login is taken', r.status === 200 && r.body.problems.length === 1 && r.body.problems[0].kind === 'login-taken' && /Person G/.test(r.body.problems[0].problem), JSON.stringify(r.body).slice(0, 200));
  r = await repair(adm, { staffId: 'K', password: 'Steal-pass-1' });
  check('K, with a password, cannot change the password of the login that belongs to L', r.status === 200 && r.body.problems.length === 1 && r.body.problems[0].kind === 'login-taken' && (await signIn(EMAIL('7000001010'), 'old-pass-1')).ok && !(await signIn(EMAIL('7000001010'), 'Steal-pass-1')).ok && !(await db.collection('staff_secrets').doc('K').get()).exists, JSON.stringify(r.body).slice(0, 200));
  r = await repair(adm, { staffId: 'A', password: '123' });
  check('a password under 6 characters is refused', r.status === 400 && /6 to 128/.test(r.body.error || ''), JSON.stringify(r.body));
  r = await repair(adm, { password: 'Whatever-123' });
  check('a password without saying whose is refused', r.status === 400 && /one person/.test(r.body.error || ''), JSON.stringify(r.body));
  r = await repair(adm, { staffId: 'NOBODY' });
  check('an unknown staff record is refused', r.status === 400 && /not found/.test(r.body.error || ''), JSON.stringify(r.body));
  r = await repair(adm, { staffId: 'F', password: 'Valid-pass-1' });
  check('a bad mobile number is reported, and no password is set', r.status === 200 && r.body.problems.length === 1 && !(await db.collection('staff_secrets').doc('F').get()).exists, JSON.stringify(r.body));

  // ─── the limit ───
  let limited = 0;
  for (let i = 0; i < 60 && !limited; i++) {
    const x = await repair(adm, { staffId: 'B' });
    if (/Too many repairs/.test(x.body.error || '')) limited = i + 1;
  }
  check('asking over and over is slowed down', limited > 0, `after ${limited} more tries in this run`);

  const failed = results.filter((x) => !x).length;
  console.log(`${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((err) => { console.error('crashed:', err); process.exit(2); });
