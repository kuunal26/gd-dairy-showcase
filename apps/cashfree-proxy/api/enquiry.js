// POST: a website enquiry. GET: whether the form should be shown ({ ready }).
const { handlePreflight, clientIp } = require('./_security');
const { getFirebaseAdmin } = require('./_firebaseAdmin');
const { handleEnquiry, enquiryReady } = require('./_enquiry');

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;

  if (req.method === 'GET') return res.status(200).json({ ready: enquiryReady() });
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method Not Allowed' });

  try {
    const { adminDb } = getFirebaseAdmin();
    const out = await handleEnquiry({ db: adminDb, body: req.body, ip: clientIp(req) });
    return res.status(out.status).json(out.json);
  } catch (err) {
    console.error('enquiry failed:', err?.code || err?.message);
    return res.status(500).json({ success: false, error: 'Could not send your enquiry. Please call or email us.' });
  }
};
