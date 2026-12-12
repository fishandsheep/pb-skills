// Usage: node tools/sheet.mjs <out.png> <t0> <t1> ...   -> contact sheet (3 columns, 640x360 tiles)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const [out, ...times] = process.argv.slice(2);
const ts = times.map(Number);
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
pg.on('Runtime.exceptionThrown', (p) => {
  console.log('[pageerror]', p.exceptionDetails?.exception?.description || p.exceptionDetails?.text);
});

await pg.goto(`http://127.0.0.1:${port}/index.html${process.env.Q ? '?' + process.env.Q : ''}`);
await pg.waitForFunction('window.__ready === true', 60000);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jojo5-sheet-'));
for (let i = 0; i < ts.length; i++) {
  const t0 = Date.now();
  await pg.evaluate(`window.renderAt(${ts[i]})`);
  const err = await pg.evaluate('window.__lastError');
  if (err) console.log(`[scene error at t=${ts[i]}]`, err);
  fs.writeFileSync(path.join(tmp, String(i).padStart(3, '0') + '.png'), await pg.screenshotPng());
  console.log(`t=${ts[i]} (${Date.now() - t0}ms)`);
}
await pg.close();
server.close();

const cols = Math.min(3, ts.length), rows = Math.ceil(ts.length / cols);
const inputs = ts.flatMap((_, i) => ['-i', path.join(tmp, String(i).padStart(3, '0') + '.png')]);
let fg = ts.map((t, i) => `[${i}:v]scale=640:360,drawtext=text='t=${t}':x=10:y=10:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=5[v${i}]`).join(';');
fg += ';' + ts.map((_, i) => `[v${i}]`).join('') + `concat=n=${ts.length}:v=1:a=0,tile=${cols}x${rows}[o]`;
execFileSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', fg, '-map', '[o]', '-frames:v', '1', path.resolve(root, out)]);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('wrote', out);
process.exit(0);
