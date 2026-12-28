// Multi-worker headless Chromium frame renderer (zero npm dependencies)
// Usage: node tools/render.mjs [--from 0] [--to N] [--workers 4] [--dir frames] [--resume] [--every 1] [--sample]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => {
  if (x.startsWith('--')) a.push([x.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return a;
}, []));

const tl = JSON.parse(fs.readFileSync(path.join(pub, 'timeline.json'), 'utf8'));
const FPS = tl.fps, TOTAL = Math.round(tl.duration * FPS);
const from = +(args.from ?? 0), to = Math.min(TOTAL - 1, +(args.to ?? TOTAL - 1));
const workers = +(args.workers ?? 4), every = +(args.every ?? 1);
if (![workers, every].every(n => Number.isSafeInteger(n) && n > 0)) {
  throw new Error('workers and every must be positive integers');
}
const dir = path.resolve(root, args.dir ?? 'frames');
fs.mkdirSync(dir, { recursive: true });

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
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

// A fresh serial page visits scene boundaries, transitions and mid-action in order.
const samples = new Set([0, TOTAL - 1]);
if (args.sample) {
  for (const { t0, t1 } of tl.scenes) {
    samples.add(Math.round(t0 * FPS));
    samples.add(Math.round((t0 + t1) * FPS / 2));
    samples.add(Math.round(t1 * FPS) - 1);
  }
}
const frames = [];
for (let i = from; i <= to; i += every) {
  if (args.sample && !samples.has(i)) continue;
  if (args.resume && fs.existsSync(path.join(dir, `f${String(i).padStart(5, '0')}.png`))) continue;
  frames.push(i);
}
console.log(`rendering ${frames.length} frames (${from}..${to}, every ${every}) with ${workers} workers -> ${dir}`);
let done = 0, next = 0;
const failed = [], errFrames = [];
const t0 = Date.now();

async function worker(k) {
  const pg = await launchBrowser({ width: 1920, height: 1080 });
  try {
    pg.on('Runtime.exceptionThrown', (p) => {
      console.log(`[w${k} pageerror]`, p.exceptionDetails?.exception?.description || p.exceptionDetails?.text);
    });
    await pg.goto(`http://127.0.0.1:${port}/index.html${args.query ? '?' + args.query : ''}`);
    await pg.waitForFunction('window.__ready === true', 60000);

    while (next < frames.length) {
      const i = frames[next++];
      const file = path.join(dir, `f${String(i).padStart(5, '0')}.png`);
      let ok = false;
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        try {
          const err = await pg.evaluate(`window.renderAt(${i / FPS}).then(() => window.__lastError)`);
          if (err) {
            console.log(`[w${k}] frame ${i} (t=${(i / FPS).toFixed(2)}) scene error: ${err}`);
            errFrames.push(i);
            break;
          }
          await fs.promises.writeFile(file + '.part', await pg.screenshotPng());
          await fs.promises.rename(file + '.part', file);
          ok = true;
        } catch (e) {
          console.log(`[w${k}] frame ${i} attempt ${attempt} failed: ${e.message.split('\n')[0]}`);
        }
      }
      if (!ok) failed.push(i);
      done++;
      if (done % 60 === 0 || done === frames.length) {
        const el = (Date.now() - t0) / 1000;
        const rate = done / Math.max(0.01, el);
        console.log(`${done}/${frames.length}  ${rate.toFixed(2)} fps  eta ${Math.round((frames.length - done) / Math.max(0.01, rate))}s`);
      }
    }
  } finally {
    await pg.close();
  }
}

try {
  const jobs = Array.from({ length: Math.min(workers, frames.length) }, (_, k) => worker(k));
  const results = await Promise.allSettled(jobs);
  for (const result of results) if (result.status === 'rejected') throw result.reason;
} finally {
  server.close();
}

console.log(`done in ${Math.round((Date.now() - t0) / 1000)}s; failed: ${failed.length ? failed.join(',') : 'none'}; scene errors: ${errFrames.length}; filled: 0`);
if (failed.length || errFrames.length) process.exitCode = 1;
