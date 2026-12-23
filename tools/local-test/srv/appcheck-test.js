// Bot protection on the server (api/_appCheck.js): harmless until APPCHECK=enforce. Needs no emulator.
const { generateKeyPairSync } = require('crypto');
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({ project_id: 'demo-preview', client_email: 't@demo-preview.iam.gserviceaccount.com', private_key: privateKey });
const { passesAppCheck } = require('./api/_appCheck');
const { handlePreflight } = require('./api/_security');

let bad = 0, total = 0;
const check = (label, ok, extra) => { total++; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', label, ok ? '' : JSON.stringify(extra)); };
const reply = () => ({ headers: {}, code: 200, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(d) { this.body = d; return this; }, end() { return this; } });
console.warn = () => {};

(async () => {
  for (const [mode, expected] of [['', true], ['enforce', false]]) {
    process.env.APPCHECK = mode;
    for (const [label, headers] of [['no token', {}], ['a made-up token', { 'x-firebase-appcheck': 'not.a.token' }]]) {
      const res = reply();
      const passed = await passesAppCheck({ headers }, res);
      check(`${mode || 'off'}: ${label} is ${expected ? 'let through' : 'refused'}`, passed === expected && res.code === (expected ? 200 : 401), { passed, code: res.code });
    }
  }
  const res = reply();
  handlePreflight({ method: 'OPTIONS', headers: { origin: 'https://gddairy.in' } }, res);
  check('the browser is allowed to send the token header', String(res.headers['Access-Control-Allow-Headers']).includes('X-Firebase-AppCheck'), res.headers);
  console.log(`\n${total - bad} of ${total} passed`);
  process.exit(bad ? 1 : 0);
})();
