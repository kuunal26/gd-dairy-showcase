// Tiny static server for the exported site, with clean URLs like Firebase Hosting (/rider -> rider.html).
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.resolve(process.argv[2] || 'out');
const port = Number(process.argv[3] || 3000);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml', '.woff2': 'font/woff2', '.map': 'application/json' };
const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  let f = path.join(root, p);
  if (!f.startsWith(root)) { res.statusCode = 403; return res.end('no'); }
  if (!isFile(f) && isFile(f + '.html')) f += '.html';
  if (!isFile(f) && isFile(path.join(f, 'index.html'))) f = path.join(f, 'index.html');
  if (!isFile(f)) { res.statusCode = 404; res.setHeader('Content-Type', 'text/html'); return res.end(isFile(path.join(root, '404.html')) ? fs.readFileSync(path.join(root, '404.html')) : 'not found'); }
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Access-Control-Allow-Origin', '*');
  fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log('static on', port, root));
