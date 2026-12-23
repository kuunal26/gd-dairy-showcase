// Finds (or creates) the Firebase account for a customer whose OTP has just been verified.
//
// Anyone can register "<phone>@customer.gddairy.in" with a password of their own before the real
// owner ever signs in. So the first time a number passes OTP, any other way into the account is
// removed: the password is replaced with a random one, other sign-in providers are unlinked and
// existing sessions are revoked.
const { randomBytes } = require('crypto');

const customerEmailFor = (phone10) => `${phone10}@customer.gddairy.in`;

async function lookup(fn) {
  try {
    return await fn();
  } catch (err) {
    if (err.code === 'auth/user-not-found') return null;
    throw err;
  }
}

async function secureCustomerAccount(adminAuth, phone10) {
  const e164 = `+91${phone10}`;
  const email = customerEmailFor(phone10);

  // A staff or admin account may carry the same mobile number; OTP login must never open it.
  const byPhone = await lookup(() => adminAuth.getUserByPhoneNumber(e164));
  const phoneIsCustomer = byPhone && (!byPhone.email || byPhone.email === email);
  let user = phoneIsCustomer ? byPhone : await lookup(() => adminAuth.getUserByEmail(email));

  if (!user) {
    user = await adminAuth.createUser({
      uid: `cust_${phone10}`,
      email,
      emailVerified: true,
      ...(byPhone ? {} : { phoneNumber: e164 }),
    });
  }

  if (!user.customClaims?.otpSecured) {
    const otherProviders = (user.providerData || [])
      .map((p) => p.providerId)
      .filter((id) => id !== 'phone' && id !== 'password');
    await adminAuth.updateUser(user.uid, {
      password: randomBytes(32).toString('base64url'),
      ...(otherProviders.length ? { providersToUnlink: otherProviders } : {}),
    });
    await adminAuth.revokeRefreshTokens(user.uid);
    await adminAuth.setCustomUserClaims(user.uid, { ...(user.customClaims || {}), otpSecured: true });
  }

  return user;
}

// The profile record is created here, on the server, so it never depends on the customer's phone
// finishing the sign-up screen. Existing details are left alone.
async function ensureCustomerProfile(adminDb, uid, phone10) {
  const ref = adminDb.collection('users').doc(uid);
  const snap = await ref.get();
  const now = new Date().toISOString();
  if (!snap.exists) {
    await ref.create({ id: uid, name: '', phone: phone10, role: 'CUSTOMER', walletBalance: 0, createdAt: now });
  } else if (!snap.data().phone) {
    await ref.update({ phone: phone10, updatedAt: now });
  }
}

module.exports = { secureCustomerAccount, ensureCustomerProfile };
