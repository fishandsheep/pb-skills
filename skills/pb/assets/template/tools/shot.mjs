// Usage: node tools/shot.mjs <page.html> <out.png> [t0 t1 t2 ...]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.json': 'application/json', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

const [page, out, ...times] = process.argv.slice(2);
const ts = times.length ? times.map(Number) : [0];
fs.mkdirSync(path.dirname(path.resolve(root, out)), { recursive: true });

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const base = u.startsWith('/src/') ? root : pub;
  const f = path.join(base, u === '/' ? 'index.html' : u);
  if (!f.startsWith(base) || !fs.existsSync(f)) { res.statusCode = 404; return res.end('nf'); }
  res.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream');
  res.setHeader('cache-control', 'no-store');
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const pg = await launchBrowser({ width: 1920, height: 1080 });
pg.on('Runtime.consoleAPICalled', (p) => {
  const txt = (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
  if (p.type === 'error' || p.type === 'warning') console.log(`[page ${p.type}]`, txt);
});
pg.on('Runtime.exceptionThrown', (p) => {
  console.log('[pageerror]', p.exceptionDetails?.exception?.description || p.exceptionDetails?.text);
});

await pg.goto(`http://127.0.0.1:${port}/${page}`);
await pg.waitForFunction('window.__ready === true', 60000);

for (let i = 0; i < ts.length; i++) {
  const t0 = Date.now();
  await pg.evaluate(`window.renderAt(${ts[i]})`);
  const err = await pg.evaluate('window.__lastError');
  if (err) console.log(`[scene error at t=${ts[i]}]`, err);
  const shot = await pg.screenshotPng();
  const name = ts.length > 1 ? out.replace(/\.png$/, `-${i}.png`) : out;
  fs.writeFileSync(path.resolve(root, name), shot);
  console.log(`t=${ts[i]} -> ${name} (${Date.now() - t0}ms)`);
}

await pg.close();
server.close();
process.exit(0);
