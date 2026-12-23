// Checks that the prices in the app, the server list and the website agree, and that every picture exists.
// Run from anywhere:  node tools/local-test/check-prices.js   (after  node gen-catalog.js)
const fs = require('fs'), path = require('path');
const path0 = require('path');
const root = path0.resolve(__dirname, '../..');
const ts = require(root + '/node_modules/typescript');
const src = fs.readFileSync(root + '/apps/web-app/src/baseline/demo.ts', 'utf8');
const js = ts.transpileModule(src, { compilerOptions: { module: 'commonjs', target: 'es2020' } }).outputText;
const m = { exports: {} }; new Function('module', 'exports', 'require', js)(m, m.exports, require);
const { products } = m.exports;
const CAT = require(root + '/apps/cashfree-proxy/api/_catalog.js');
const issues = [];
console.log('products in app:', products.length, '| in server catalogue:', Object.keys(CAT).length);
for (const p of products) {
  const id = String(p.id); const c = CAT[id];
  const sizes = p.variants ? Object.fromEntries(p.variants.map((v) => [v.unit, v.price])) : { [p.unit]: p.price };
  if (!c) { issues.push(`#${id} ${p.name}: missing on server`); continue; }
  for (const [u, price] of Object.entries(sizes)) { if (c.sizes[u] !== price) issues.push(`#${id} ${p.name} ${u}: app ₹${price} vs server ₹${c.sizes[u]}`); }
  for (const u of Object.keys(c.sizes)) if (!(u in sizes)) issues.push(`#${id} ${p.name}: server has size ${u} the app does not`);
  const imgs = [p.image, ...(p.variants || []).map((v) => v.image).filter(Boolean)];
  for (const im of imgs) { const f = root + '/apps/web-app/public' + im; if (!fs.existsSync(f)) issues.push(`#${id} ${p.name}: image missing ${im}`); }
  if (!p.description) issues.push(`#${id} ${p.name}: no description`);
}
for (const id of Object.keys(CAT)) if (!products.find((p) => String(p.id) === id)) issues.push(`server product #${id} ${CAT[id].name} not in app`);
console.log('app vs server price/size/image problems:', issues.length ? issues : 'none');
// products that share one picture
const byImg = {}; for (const p of products) (byImg[p.image] ||= []).push(p.name);
console.log('shared pictures:', Object.entries(byImg).filter(([, v]) => v.length > 1).map(([k, v]) => `${k.split('/').pop()}: ${v.join(', ')}`));
// website prices
const html = fs.readFileSync(root + '/website/index.html', 'utf8').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const hits = [...html.matchAll(/(.{0,34})₹\s?([\d,]+(?:\.\d+)?)(.{0,22})/g)].map((x) => `${x[1].trim().slice(-30)} ₹${x[2]}${x[3].slice(0, 16)}`);
console.log('website ₹ mentions:', hits.length); hits.forEach((h) => console.log('  ', h));
console.log('app prices:', products.map((p) => p.variants ? `${p.name} ${p.variants.map((v) => v.unit + '=₹' + v.price).join('/')}` : `${p.name} ${p.unit}=₹${p.price}`).join('; '));
