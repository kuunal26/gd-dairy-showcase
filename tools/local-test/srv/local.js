// Local stand-in for Vercel: real handlers, emulator database, fake SMS and payment gateway.
const http = require('http');
const { generateKeyPairSync } = require('crypto');
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
Object.assign(process.env, {
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8086', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: 'demo-preview', client_email: 't@demo-preview.iam.gserviceaccount.com', private_key: privateKey }),
  CASHFREE_APP_ID: 'x', CASHFREE_SECRET_KEY: 'test-webhook-secret-not-real', FAST2SMS_API_KEY: 'x', FAST2SMS_OTP_ID: 'x', SESSION_HMAC_SECRET: 'x',
});
// Start with FAKE_WHATSAPP=1 to switch the WhatsApp alerts on (pretend token): every message is only written to
// last-whatsapp-calls.jsonl, nothing reaches Meta. Without it the server behaves as it does before WhatsApp is set up.
if (process.env.FAKE_WHATSAPP === '1') Object.assign(process.env, { WHATSAPP_TOKEN: 'test-token', WHATSAPP_PHONE_ID: '12345' });
const realFetch = global.fetch;
// Fake gateway: payments listed in fake-payments.json count as paid; nothing reaches Cashfree.
const fakePayment = (url) => {
  const id = decodeURIComponent(String(url).split('/').pop());
  let all = {}; try { all = JSON.parse(require('fs').readFileSync(__dirname + '/fake-payments.json', 'utf8')); } catch {}
  return all[id] ? { order_id: id, order_status: 'PAID', order_currency: 'INR', ...all[id] } : { order_id: id, order_status: 'ACTIVE' };
};
const fsx = require('fs');
// Test switches live in fake-payments.json under __flags: failCreate, failVerify, failSend, wrongCode.
const flags = () => { try { return JSON.parse(fsx.readFileSync(__dirname + '/fake-payments.json', 'utf8')).__flags || {}; } catch { return {}; } };
const reply = (status, data) => ({ ok: status >= 200 && status < 300, status, json: async () => data });
global.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes('cashfree.com')) {
    const f = flags();
    if (opts?.method === 'POST' && u.endsWith('/pg/orders')) {
      if (f.failCreate) return reply(400, { message: 'GATEWAY-SECRET-WORDING order_id exists', code: 'order_already_exists' });
      fsx.writeFileSync(__dirname + '/last-create-order.json', String(opts.body));
      return reply(200, { payment_session_id: 'sess_test', order_id: JSON.parse(opts.body).order_id });
    }
    if (f.failVerify) return reply(500, { message: 'GATEWAY-SECRET-WORDING is down' });
    return reply(200, fakePayment(url));
  }
  if (u.includes('fast2sms.com')) {
    const f = flags();
    if (u.endsWith('/otp/send') && f.failSend) return reply(200, { return: false, status_code: 400, message: 'GATEWAY-SECRET-WORDING no balance' });
    if (u.endsWith('/otp/verify') && f.wrongCode) return reply(200, { return: false, status_code: 400, message: 'GATEWAY-SECRET-WORDING invalid otp' });
    return reply(200, { return: true, status_code: 200 });
  }
  if (u.includes('graph.facebook.com')) {
    fsx.appendFileSync(__dirname + '/last-whatsapp-calls.jsonl', JSON.stringify({ url: u, body: JSON.parse(opts.body) }) + '\n');
    const f = flags();
    return reply(200, f.whatsappError ? { error: { code: f.whatsappError, message: 'Pretend refusal ' + f.whatsappError } } : { messages: [{ id: 'wamid.local' }] });
  }
  return realFetch(url, opts);
};
http.createServer((req, res) => {
  if (req.url.includes('cashfree-webhook')) {
    const name = 'cashfree-webhook';
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (d) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(d)); console.log(req.method, name, res.statusCode, d.error || d.ignored || d.already || ''); };
    return Promise.resolve(require('./api/' + name)(req, res)).catch((e) => { console.log(e.message); res.statusCode = 500; res.end('{}'); });
  }
  let raw = '';
  req.on('data', (d) => (raw += d));
  req.on('end', async () => {
    const name = req.url.split('?')[0].replace('/api/', '');
    req.query = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (d) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(d)); console.log(req.method, name, res.statusCode, d.error || ''); };
    if (name === 'verify-order' && process.env.VERIFY_DELAY) await new Promise((r) => setTimeout(r, Number(process.env.VERIFY_DELAY)));
    try { try { req.body = raw ? JSON.parse(raw) : {}; } catch { res.statusCode = 400; res.setHeader('Content-Type', 'application/json'); console.log(req.method, name, 400, 'bad JSON'); return res.end(JSON.stringify({ error: 'Invalid JSON' })); } await require('./api/' + name)(req, res); }
    catch (e) { console.log(e.message); res.statusCode = 500; res.end('{}'); }
  });
}).listen(8787);
