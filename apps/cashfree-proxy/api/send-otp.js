const { handlePreflight, normalizeIndianPhone, clientIp, passesLimits } = require('./_security');
const { passesAppCheck } = require('./_appCheck');
const { getFirebaseAdmin } = require('./_firebaseAdmin');

const TEN_MINUTES = 10 * 60 * 1000;

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (!(await passesAppCheck(req, res))) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  const FAST2SMS_API_KEY = process.env.FAST2SMS_API_KEY;
  const FAST2SMS_OTP_ID = process.env.FAST2SMS_OTP_ID;
  if (!FAST2SMS_API_KEY || !FAST2SMS_OTP_ID) {
    return res.status(500).json({ success: false, error: 'OTP service is not configured' });
  }

  try {
    const cleanPhone = normalizeIndianPhone(req.body?.phone);
    if (!cleanPhone) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid 10-digit Indian mobile number',
      });
    }

    // Every text message costs money, so the limits are kept in the database where all server
    // instances share them: 4 codes per number and 12 per address in 10 minutes.
    const { adminDb } = getFirebaseAdmin();
    const verdict = await passesLimits(adminDb, [
      [`otp_send_phone_${cleanPhone}`, 4, TEN_MINUTES],
      [`otp_send_ip_${clientIp(req)}`, 12, TEN_MINUTES],
    ]);
    if (verdict === 'limited') {
      return res.status(429).json({
        success: false,
        error: 'Too many OTP requests. Please wait a few minutes before retrying.',
      });
    }
    if (verdict === 'error') {
      return res.status(503).json({ success: false, error: 'Please try again in a moment.' });
    }

    const response = await fetch('https://www.fast2sms.com/dev/otp/send', {
      method: 'POST',
      headers: {
        authorization: FAST2SMS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        otp_id: FAST2SMS_OTP_ID,
        mobile: cleanPhone,
        otp_length: 6,
        variables_values: '{otp}|0000000000',
      }),
    });

    const data = await response.json();
    const ok = Boolean(data.return === true || data.status_code === 200);

    if (!ok) {
      // The gateway's own wording stays in the server log, not on a customer's screen.
      console.error('send-otp: gateway refused:', String(data.message || data.status_code || 'unknown').slice(0, 200));
      return res.status(400).json({
        success: false,
        error: 'Could not send the code. Please try again.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'OTP dispatched via SMS gateway',
      phone: cleanPhone,
      requestId: data.request_id || null,
    });
  } catch (error) {
    console.error('send-otp failed:', error?.code || error?.message);
    return res.status(500).json({
      success: false,
      error: 'Could not send the code. Please try again.',
    });
  }
};
