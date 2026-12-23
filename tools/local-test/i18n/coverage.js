const ts = require('/path/to/repo/node_modules/typescript');
const fs = require('fs');
const root = '/path/to/repo/apps/web-app/src/';
const load = (f) => { const js = ts.transpileModule(fs.readFileSync(root + f, 'utf8'), { compilerOptions: { module: 1, target: 7 } }).outputText; const m = { exports: {} }; new Function('module', 'exports', 'require', js)(m, m.exports, () => ({})); return m.exports; };
const MR = load('lib/i18n-mr.ts').MR;
const keys = require('./keys.json');
const demo = fs.readFileSync(root + 'baseline/demo.ts', 'utf8');
const extra = new Set();
const m = load('baseline/demo.ts');
m.products.forEach((p) => { extra.add(p.name); extra.add(p.description); extra.add(p.category); extra.add(p.unit); (p.variants || []).forEach((v) => extra.add(v.unit)); });
m.categories.forEach((c) => extra.add(c.name));
const app = fs.readFileSync(root + 'baseline/App.tsx', 'utf8');
for (const name of ['TAB_NAMES', 'TITLES']) { const block = app.slice(app.indexOf('const ' + name), app.indexOf('};', app.indexOf('const ' + name))); (block.match(/: '([^']+)'/g) || []).forEach((x) => extra.add(x.slice(3, -1))); }
const missing = [...new Set([...keys, ...extra])].filter((k) => k && !(k in MR));
console.log('keys', keys.length, 'extra', extra.size, 'missing', missing.length);
console.log(missing.map((k) => JSON.stringify(k)).join('\n'));
