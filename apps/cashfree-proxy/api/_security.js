const crypto = require('crypto');

const ALLOWED_ORIGINS = new Set([
  'https://gddairy.in',
  'https://www.gddairy.in',
  'https://YOUR_PROJECT.web.app',
  'https://YOUR_PROJECT.firebaseapp.com',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

const rateBucket = new Map();

function applySecurityHeaders(req, res) {
  const origin = req.headers.origin;
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Vary', 'Origin');

  if (origin) {
    if (!ALLOWED_ORIGINS.has(origin)) {
      return false;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Firebase-AppCheck');
  return true;
}

function handlePreflight(req, res) {
  const allowed = applySecurityHeaders(req, res);
  if (!allowed) {
    res.status(403).json({ success: false, error: 'Origin not permitted' });
    return true;
  }
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

function normalizeIndianPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  const clean10 = digits.length > 10 && digits.startsWith('91') ? digits.slice(-10) : digits;
  if (!/^[6-9]\d{9}$/.test(clean10)) return null;
  return clean10;
}

// A quick check kept in this server instance's memory. It only saves database calls when one address
// hammers a single instance; the real limit is the one in Firestore (persistentLimit below).
function checkRateLimit(key, maxAttempts, windowMs) {
  const now = Date.now();
  const entry = rateBucket.get(key);
  if (!entry || now > entry.resetAt) {
    rateBucket.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxAttempts) {
    return false;
  }
  entry.count += 1;
  return true;
}

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
}

/**
 * A limit that survives restarts and is shared by every server instance. The counters live in Firestore
 * (collection rate_limits; only this server can touch it). Returns true when allowed, false when over
 * the limit, and throws if the counter cannot be read or saved.
 */
async function persistentLimit(db, key, maxAttempts, windowMs) {
  const ref = db.collection('rate_limits').doc(crypto.createHash('sha256').update(String(key)).digest('hex'));
  return db.runTransaction(async (t) => {
    const snap = await t.get(ref);
    const now = Date.now();
    const old = snap.exists ? snap.data() : null;
    if (!old || now >= old.resetAt) {
      t.set(ref, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (old.count >= maxAttempts) return false;
    t.update(ref, { count: old.count + 1 });
    return true;
  });
}

/**
 * Applies a list of [key, maxAttempts, windowMs] limits. Returns 'ok', 'limited', or 'error' when the
 * counters could not be used (then the caller refuses with "try again": a limit that cannot be checked
 * must not become a way round the limit).
 */
async function passesLimits(db, limits) {
  for (const [key, max, windowMs] of limits) {
    if (!checkRateLimit(key, max, windowMs)) return 'limited';
  }
  try {
    for (const [key, max, windowMs] of limits) {
      if (!(await persistentLimit(db, key, max, windowMs))) return 'limited';
    }
  } catch (err) {
    console.error('rate limit store failed:', err.code || err.message);
    return 'error';
  }
  return 'ok';
}

function signSessionToken(payload) {
  const secret = process.env.SESSION_HMAC_SECRET;
  if (!secret) return null;
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

module.exports = {
  ALLOWED_ORIGINS,
  applySecurityHeaders,
  handlePreflight,
  normalizeIndianPhone,
  checkRateLimit,
  clientIp,
  persistentLimit,
  passesLimits,
  signSessionToken,
};
