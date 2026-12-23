// One address for two callers:
//  - Meta: GET to confirm the webhook, POST for incoming messages (signed with the app secret)
//  - Vercel's timer: GET with the CRON_SECRET, which carries on due campaigns
// Written as a web handler so the signature is checked against the exact bytes Meta sent.
import crypto from 'node:crypto';
import admin from './_firebaseAdmin.js';
import security from './_security.js';
import W from './_whatsapp.js';

const same = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const reply = (status, body) => new Response(body, { status });

export async function GET(request) {
  const url = new URL(request.url);
  if (url.searchParams.get('hub.mode') === 'subscribe') {
    const token = process.env.WHATSAPP_VERIFY_TOKEN;
    return token && same(url.searchParams.get('hub.verify_token'), token) ? reply(200, url.searchParams.get('hub.challenge')) : reply(403, 'Refused');
  }
  const secret = process.env.CRON_SECRET;
  if (!secret || !same(request.headers.get('authorization'), `Bearer ${secret}`)) return reply(401, 'Refused');
  return Response.json({ success: true, results: await W.runDue(admin.getFirebaseAdmin().adminDb) });
}

export async function POST(request) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return reply(503, 'Not set up');
  const raw = Buffer.from(await request.arrayBuffer());
  const expected = `sha256=${crypto.createHmac('sha256', secret).update(raw).digest('hex')}`;
  if (!same(request.headers.get('x-hub-signature-256'), expected)) return reply(401, 'Refused');
  try {
    await W.handleNotice(admin.getFirebaseAdmin().adminDb, JSON.parse(raw.toString('utf8')), security.normalizeIndianPhone);
  } catch (err) {
    console.error('whatsapp notice failed:', err.code || err.message);
    return reply(500, 'Error'); // Meta sends the notice again
  }
  return reply(200, 'OK');
}
