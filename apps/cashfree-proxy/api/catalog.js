// The live price list, for the app, the website and the admin panel to show. Anyone may read it (it holds only
// which products are on sale, their pack sizes and prices); only the admin can change it (ops.js).
//   GET /api/catalog            the list, at most a few seconds old
//   GET /api/catalog?fresh=1    the list, at most 2 seconds old (the admin panel, and the app after a price change)
const { handlePreflight } = require('./_security');
const { getFirebaseAdmin } = require('./_firebaseAdmin');
const { cachedCatalog, publicView } = require('./_catalogStore');

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'GET') return res.status(405).json({ success: false, error: 'Method Not Allowed' });

  try {
    const { adminDb } = getFirebaseAdmin();
    const fresh = String(req.query?.fresh || '') === '1';
    return res.status(200).json(publicView(await cachedCatalog(adminDb, fresh ? 2000 : 10000)));
  } catch (err) {
    // Not an error a customer sees: the app keeps the prices it already has.
    console.error('catalog failed:', err?.code || err?.message);
    return res.status(503).json({ success: false, error: 'Please try again in a moment.' });
  }
};
