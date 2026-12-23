const {
  handlePreflight,
  normalizeIndianPhone,
  clientIp,
  passesLimits,
  signSessionToken,
} = require('./_security');
const { passesAppCheck } = require('./_appCheck');
const { getFirebaseAdmin } = require('./_firebaseAdmin');
const { secureCustomerAccount, ensureCustomerProfile } = require('./_customerAccount');

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (!(await passesAppCheck(req, res))) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  const FAST2SMS_API_KEY = process.env.FAST2SMS_API_KEY;
  const FAST2SMS_OTP_ID = process.env.FAST2SMS_OTP_ID;
  if (!FAST2SMS_API_KEY || !FAST2SMS_OTP_ID) {
    return res.status(500).json({ success: false, error: 'OTP verification is not configured' });
  }

  try {
    const cleanPhone = normalizeIndianPhone(req.body?.phone);
    const cleanCode = String(req.body?.code || '').replace(/\D/g, '').trim();

    if (!cleanPhone || cleanCode.length < 4 || cleanCode.length > 6) {
      return res.status(400).json({
        success: false,
        verified: false,
        error: 'Valid 10-digit mobile number and 6-digit OTP are required',
      });
    }

    // The tries are counted in the database, shared by every server instance, so a 6-digit code cannot be
    // guessed by spreading attempts across instances or waiting for a restart: 6 tries per number and
    // 20 per address in 10 minutes.
    const { adminDb: limitDb } = getFirebaseAdmin();
    const verdict = await passesLimits(limitDb, [
      [`otp_verify_${cleanPhone}`, 6, 10 * 60 * 1000],
      [`otp_verify_ip_${clientIp(req)}`, 20, 10 * 60 * 1000],
    ]);
    if (verdict === 'limited') {
      return res.status(429).json({
        success: false,
        verified: false,
        error: 'Too many OTP verification attempts. Request a fresh OTP after 10 minutes.',
      });
    }
    if (verdict === 'error') {
      return res.status(503).json({ success: false, verified: false, error: 'Please try again in a moment.' });
    }

    const response = await fetch('https://www.fast2sms.com/dev/otp/verify', {
      method: 'POST',
      headers: {
        authorization: FAST2SMS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        otp_id: FAST2SMS_OTP_ID,
        mobile: cleanPhone,
        otp: cleanCode,
      }),
    });

    const data = await response.json();
    if (data.return === true || data.status_code === 200) {
      const { adminAuth, adminDb } = getFirebaseAdmin();
      const e164Phone = `+91${cleanPhone}`;
      const fbUser = await secureCustomerAccount(adminAuth, cleanPhone);
      // A profile problem must not block sign-in; the app retries it.
      await ensureCustomerProfile(adminDb, fbUser.uid, cleanPhone).catch((err) =>
        console.error('profile create failed:', err.code || err.message)
      );

      const firebaseCustomToken = await adminAuth.createCustomToken(fbUser.uid, {
        phone_number: e164Phone,
        role: 'CUSTOMER',
      });

      const verificationToken = signSessionToken({
        phone: cleanPhone,
        uid: fbUser.uid,
        purpose: 'otp_verified',
        exp: Date.now() + 15 * 60 * 1000,
      });

      return res.status(200).json({
        success: true,
        verified: true,
        phone: cleanPhone,
        uid: fbUser.uid,
        verificationToken,
        firebaseCustomToken,
        message: 'OTP verified successfully',
      });
    }

    return res.status(400).json({
      success: false,
      verified: false,
      error: 'That code is wrong or has expired.',
    });
  } catch (error) {
    console.error('verify-otp failed:', error?.code || error?.message);
    return res.status(500).json({
      success: false,
      verified: false,
      error: 'Could not sign you in. Please try again.',
    });
  }
};
