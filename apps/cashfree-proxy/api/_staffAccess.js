// Staff logins and their access records.
//
// A staff member needs two things: a login (Firebase Authentication: <mobile>@staff.gddairy.in and a password) and an
// access record (staff_roles/{login id}: their role, whether they are active, and which staff record they are). The
// database rules read the access record before they let a staff app show anything. When it is missing, or names
// another role, or says "not active", the app shows "Access not set up".
//
// The admin panel's browser used to write the access record itself and ignored a failure, and it could not link a
// login that already existed (for example after a staff member was deleted and added again with the same number).
// This module, run by the admin only (ops.js REPAIR_STAFF_ACCESS), makes the two agree from the server: it finds
// the login by mobile number, links it to the staff record, writes the access record, and, when the admin gives a
// password, sets it (creating the login if there is none). It is safe to run again: it only changes what differs.
//
// An old login that nothing links to this staff record is NOT taken over unless the admin gives a password in the same
// request (the password replaces the old one, other sign-in methods are removed, sessions are ended): anyone can
// register a staff login address before the real person is added, and linking that login would let them in.
const { normalizeIndianPhone } = require('./_security');
const { getFirebaseAdmin } = require('./_firebaseAdmin');
const { Refusal } = require('./_refusal');

// The roles the staff apps know (ADMIN is a person's own login, never made here).
const ROLES = ['WAREHOUSE', 'RIDER', 'TRANSPORTER', 'SUPPLIER', 'MARKETING', 'OPS'];

async function findLogin(auth, email) {
  try {
    return await auth.getUserByEmail(email);
  } catch (err) {
    if (err?.code === 'auth/user-not-found') return null;
    throw err;
  }
}

/**
 * Whether an existing login is known to belong to this staff record: the record names it, its access record names this
 * record, or the saved password (written only by the admin panel or this server) names it.
 */
async function isKnownLogin({ db, id, uid, s, have }) {
  if (s.authUid === uid) return true;
  if (have && have.staffDocId === id) return true;
  const secret = await db.collection('staff_secrets').doc(id).get();
  return secret.exists && secret.data().authUid === uid;
}

/**
 * Checks one staff record and fixes what is wrong. Adds to `report` and returns nothing.
 * `claimed` remembers which login each staff record took in this run, so two records with the same mobile number
 * cannot both take one login.
 */
async function repairOne({ db, auth, doc, password, report, claimed }) {
  const s = doc.data() || {};
  const id = doc.id;
  const name = String(s.name || id);
  report.checked += 1;
  // `kind` lets the admin screen react (for example "no-login" asks for a password); `text` is for the admin to read.
  const problem = (kind, text) => report.problems.push({ id, name, phone: String(s.phone || ''), kind, problem: text });

  const phone = normalizeIndianPhone(s.phone);
  if (!phone) return problem('bad-phone', 'The mobile number is not a valid 10-digit number.');
  if (!ROLES.includes(s.role)) return problem('bad-role', `The role "${String(s.role)}" is not one the apps know.`);
  const email = `${phone}@staff.gddairy.in`;

  let changed = false;
  let user = await findLogin(auth, email);
  const created = !user;
  if (!user) {
    if (!password) return problem('no-login', 'No login exists for this number yet. Press Password and set one: that creates the login.');
    user = await auth.createUser({ email, password });
    changed = true;
  }
  const uid = user.uid;

  // One login belongs to one staff record. Two records with the same mobile number would fight over it.
  if (claimed.has(uid) && claimed.get(uid).id !== id) {
    return problem('shared-number', `Another staff record (${claimed.get(uid).name}) has the same mobile number, so both would share one login. Delete one of the two.`);
  }
  const roleRef = db.collection('staff_roles').doc(uid);
  const have = (await roleRef.get()).data() || null;
  if (have && have.staffDocId && have.staffDocId !== id) {
    const other = await db.collection('staff_credentials').doc(String(have.staffDocId)).get();
    if (other.exists) {
      return problem('login-taken', `Another staff record (${String(other.data().name || have.staffDocId)}) already uses this number's login. Delete one of the two.`);
    }
  }
  // A login that already exists is taken over only when it is known to be this person's, or when the admin gives a
  // password now. Anyone can register "<mobile>@staff.gddairy.in" with a password of their own before the real person
  // is added, and without this check the repair would hand that stranger the staff app.
  if (!created && !password && !(await isKnownLogin({ db, id, uid, s, have }))) {
    return problem('unlinked-login', 'A login for this number already exists, but it was not made through this panel. Press Password and set a new password to take it over (the old password stops working).');
  }
  claimed.set(uid, { id, name });
  if (!created && password) {
    // Taking over: the new password replaces the old one, any other way of signing in is removed, sessions are ended.
    const others = (user.providerData || []).map((p) => p.providerId).filter((p) => p !== 'password');
    await auth.updateUser(uid, { password, ...(others.length ? { providersToUnlink: others } : {}) });
    await auth.revokeRefreshTokens(uid);
    changed = true;
  }

  const now = new Date().toISOString();
  const want = { authUid: uid, staffDocId: id, role: s.role, isActive: s.status !== 'SUSPENDED', phone, e164Phone: `+91${phone}`, authEmail: email };
  // Only what the database and the apps read counts as a fix; the other fields (phone, email) are filled in whenever a
  // write happens anyway, but missing ones alone are not reported as something that was wrong.
  if (!have || ['authUid', 'staffDocId', 'role', 'isActive'].some((k) => have[k] !== want[k])) {
    await roleRef.set({ ...want, updatedAt: now }, { merge: true });
    changed = true;
  }
  if (s.authUid !== uid || s.authEmail !== email || s.e164Phone !== want.e164Phone) {
    await doc.ref.set({ authUid: uid, authEmail: email, e164Phone: want.e164Phone, updatedAt: now }, { merge: true });
    changed = true;
  }
  // The record this person had for an older login (deleted and made again) is of no use any more.
  if (s.authUid && s.authUid !== uid) {
    const oldRef = db.collection('staff_roles').doc(String(s.authUid));
    const old = await oldRef.get();
    if (old.exists && old.data().staffDocId === id) {
      await oldRef.delete();
      changed = true;
    }
  }
  // The password the admin just chose is kept where the admin can see and reset it (as for every staff login).
  if (password) {
    await db.collection('staff_secrets').doc(id).set({ staffId: id, authUid: uid, authEmail: email, password, updatedAt: now });
  }
  if (changed) {
    report.fixed += 1;
    report.fixedNames.push(name);
  }
}

/**
 * Makes every staff login (or just `staffId`) agree with its staff record. With `staffId` and `password` it also sets
 * that person's password. Returns { checked, fixed, fixedNames, problems: [{ id, name, phone, kind, problem }] } where
 * kind is one of bad-phone, bad-role, no-login, unlinked-login, shared-number, login-taken.
 */
async function repairStaffAccess({ staffId, password } = {}) {
  const { adminAuth: auth, adminDb: db } = getFirebaseAdmin();
  const wantsPassword = password !== undefined && password !== null && password !== '';
  if (wantsPassword) {
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) throw new Refusal('The password must be 6 to 128 characters.');
    if (!staffId) throw new Refusal('A password can only be set for one person at a time.');
  }
  let docs;
  if (staffId) {
    const one = await db.collection('staff_credentials').doc(String(staffId)).get();
    if (!one.exists) throw new Refusal('That staff member was not found.');
    docs = [one];
  } else {
    docs = (await db.collection('staff_credentials').get()).docs;
  }
  const report = { checked: 0, fixed: 0, fixedNames: [], problems: [] };
  const claimed = new Map();
  for (const doc of docs) {
    await repairOne({ db, auth, doc, password: wantsPassword ? password : undefined, report, claimed });
  }
  return report;
}

module.exports = { ROLES, repairStaffAccess };
