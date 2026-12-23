// Every plain message the server can send, checked against the Marathi list.
const ts = require('/path/to/repo/node_modules/typescript');
const fs = require('fs');
const root = '/path/to/repo/apps/web-app/src/';
const load = (f) => { const js = ts.transpileModule(fs.readFileSync(root + f, 'utf8'), { compilerOptions: { module: 1, target: 7 } }).outputText; const m = { exports: {} }; new Function('module', 'exports', 'require', js)(m, m.exports, () => ({})); return m.exports; };
const MR = load('lib/i18n-mr.ts').MR;
const dir = '/path/to/repo/apps/cashfree-proxy/api/';
const out = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js') && !x.startsWith('_catalog') && !x.startsWith('_rules'))) {
  const src = fs.readFileSync(dir + f, 'utf8');
  const re = /(?:Refusal\(|error:\s*)(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
  let m;
  while ((m = re.exec(src))) {
    const msg = m[2].replace(/\\'/g, "'");
    if (msg.includes('${')) continue; // built from numbers: matched by pattern in the app
    out.push([f, msg, msg in MR]);
  }
}
const missing = out.filter((x) => !x[2]);
console.log('server messages', out.length, 'translated', out.length - missing.length, 'not translated', missing.length);
for (const [f, msg] of missing) console.log(' ', f.padEnd(20), JSON.stringify(msg));
