// Zero-dependency Chromium Headless CDP driver (Node 22+ built-in WebSocket & fetch)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function findChrome() {
  const env = process.env.CHROME_PATH;
  if (env && fs.existsSync(env)) return env;
  const cands = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  for (const c of cands) if (fs.existsSync(c)) return c;
  throw new Error('Chromium/Chrome executable not found. Set CHROME_PATH.');
}

export async function launchBrowser({ width = 1920, height = 1080 } = {}) {
  const exe = findChrome();
  const hardware = process.env.PB_WEBGL === 'hardware';
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jojo5-chrome-'));
  const args = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    `--window-size=${width},${height}`,
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-crash-reporter',
    '--disable-dev-shm-usage',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--use-gl=angle',
    ...(hardware ? ['--enable-gpu', '--use-angle=gl', '--disable-software-rasterizer']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ];
  const proc = spawn(exe, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, XDG_CONFIG_HOME: userDataDir, XDG_CACHE_HOME: userDataDir },
  });
  let wsUrl = null;
  let stderrBuf = '';

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timed out waiting for Chromium DevTools:\n' + stderrBuf)), 20000);
    const onData = (chunk) => {
      const s = chunk.toString();
      stderrBuf += s;
      const m = s.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        wsUrl = m[1];
        clearTimeout(timeout);
        resolve();
      }
    };
    proc.stderr.on('data', onData);
    proc.on('exit', (code) => {
      if (!wsUrl) {
        clearTimeout(timeout);
        reject(new Error(`Chromium exited early (${code}):\n${stderrBuf}`));
      }
    });
  });

  // Get page target websocket
  const httpBase = wsUrl.replace(/^ws:\/\//, 'http://').replace(/\/devtools\/.*$/, '');
  const list = await (await fetch(`${httpBase}/json/list`)).json();
  const pageTarget = list.find((t) => t.type === 'page') || list[0];
  if (!pageTarget || !pageTarget.webSocketDebuggerUrl) {
    throw new Error('No page target found in Chromium');
  }

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
    if (msg.id) {
      const p = pending.get(msg.id);
      if (p) {
        pending.delete(msg.id);
        if (msg.error) p.reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else p.resolve(msg.result);
      }
    } else if (msg.method) {
      const arr = listeners.get(msg.method);
      if (arr) for (const fn of arr) fn(msg.params);
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const on = (method, fn) => {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(fn);
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });

  return {
    send,
    on,
    async goto(url) {
      const loaded = new Promise((res) => {
        const handler = () => res();
        on('Page.loadEventFired', handler);
      });
      await send('Page.navigate', { url });
      await loaded;
    },
    async evaluate(expr) {
      const r = await send('Runtime.evaluate', {
        expression: expr,
        awaitPromise: true,
        returnByValue: true,
      });
      if (r.exceptionDetails) {
        const txt = r.exceptionDetails.exception?.description || r.exceptionDetails.text;
        throw new Error('Page eval error: ' + txt);
      }
      return r.result?.value;
    },
    async waitForFunction(expr, timeoutMs = 60000) {
      const t0 = Date.now();
      while (Date.now() - t0 < timeoutMs) {
        const v = await this.evaluate(`Boolean(${expr})`);
        if (v) {
          if (hardware && expr.includes('__ready')) {
            const renderer = await this.evaluate(`(() => {
              const gl = window.drawingContext;
              const ext = gl?.getExtension('WEBGL_debug_renderer_info');
              return ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
            })()`);
            console.log('WebGL renderer:', renderer);
            if (!renderer || /swiftshader|llvmpipe|softpipe|software|lavapipe/i.test(renderer)) {
              throw new Error('Hardware WebGL was requested but could not be verified');
            }
          }
          return true;
        }
        await new Promise((r) => setTimeout(r, 80));
      }
      throw new Error(`waitForFunction timed out: ${expr}`);
    },
    async screenshotPng() {
      const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, optimizeForSpeed: true });
      return Buffer.from(data, 'base64');
    },
    async close() {
      try { ws.close(); } catch {}
      try { proc.kill('SIGTERM'); } catch {}
      await new Promise((r) => setTimeout(r, 150));
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}
