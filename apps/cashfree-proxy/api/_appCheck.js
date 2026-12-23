const { getFirebaseAdmin } = require('./_firebaseAdmin');

/**
 * Bot protection (Firebase App Check). Once a reCAPTCHA key is set in the app (src/lib/appCheck.ts),
 * every call to this server carries a token proving it came from our own app.
 *
 * Vercel variable APPCHECK=enforce refuses calls without a valid token. Without it, calls are let
 * through and a bad token is only noted in the log, so switching the key on cannot lock anyone out.
 * Not used by the Cashfree and WhatsApp notices, the price list or the website enquiry form:
 * those callers are not our app.
 */
async function passesAppCheck(req, res) {
  const enforce = process.env.APPCHECK === 'enforce';
  const token = req.headers['x-firebase-appcheck'];
  if (token) {
    try {
      const { admin } = getFirebaseAdmin();
      await admin.appCheck().verifyToken(String(token));
      return true;
    } catch (err) {
      console.warn('App Check: token refused.', (err && err.code) || (err && err.message));
    }
  }
  if (!enforce) return true;
  res.status(401).json({ success: false, error: 'Please reload the app and try again.' });
  return false;
}

module.exports = { passesAppCheck };
