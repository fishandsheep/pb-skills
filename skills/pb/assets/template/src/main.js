/* main.js — Universal scene dispatcher + live multi-style transitions (slat, inkwash, curtain, goldburst, tunnel, flash, fade, spin) */
(function () {
  const HALF = 0.30;
  V.TL = null;
  V.noTransitions = /notrans/.test(location.search);

  function resetState() {
    V.resetBrush(); V.mReset(); V.pending = false;
    blendMode(BLEND); noTint(); brush.noStroke();
  }

  function drawScene(i, t) {
    const meta = V.TL.scenes[i];
    const sc = V.scenes[meta.id];
    resetState();
    randomSeed(1); noiseSeed(1);
    const u = t - meta.t0;
    background(8);
    if (sc && sc.draw) sc.draw(t, u, meta);
    else { V.bg('#1a1426'); V.text(`${meta.id} (not built yet)`, 960, 540, 68, { color: '#f5c842', align: 'center', font: 'Noto Sans CJK SC' }); }
    V.flush(); resetState(); V.hud(u, meta); V.flush();
  }

  const snaps = [];
  V.snapshot = function (i) {
    if (!snaps[i]) snaps[i] = createGraphics(V.W, V.H);
    const c = snaps[i].canvas.getContext('2d');
    c.clearRect(0, 0, V.W, V.H); c.drawImage(drawingContext.canvas, 0, 0, V.W, V.H);
    return snaps[i];
  };

  V.frame = function (t) {
    V.T = t; V.tick = Math.floor(t * 12);
    const sc = V.TL.scenes;
    let i = sc.findIndex((s) => t >= s.t0 && t < s.t1);
    if (i < 0) i = t < 0 ? 0 : sc.length - 1;
    if (V.TL.mode === '3d') {
      V.world3d(t, sc[i], V.scenes[sc[i].id]);
      return;
    }
    const half = j => Math.min(HALF,
      (sc[j].t1 - sc[j].t0) / 2, (sc[j+1].t1 - sc[j+1].t0) / 2);
    let tr = null;
    for (const a of [i - 1, i]) {
      if (a < 0 || a + 1 >= sc.length) continue;
      const delta = t - sc[a].t1, h = half(a);
      if (Math.abs(delta) < h) tr = { a, b: a + 1, p: 0.5 + delta / (2 * h) };
    }
    if (!tr || V.noTransitions) { drawScene(i, t); return; }
    drawScene(tr.a, t); const snapA = V.snapshot(0);
    drawScene(tr.b, t); const snapB = V.snapshot(1);
    V.transition(snapA, snapB, tr.p, sc[tr.a], sc[tr.b]);
    V.flush();
  };

  V.transition = function (A, B, p, mA, mB) {
    const kind = mA.trans || 'slat';
    const e = V.E.io3(V.clamp(p));

    V.with2d((ctx) => {
      if (kind === 'inkwash') {
        // Wuxia / Traditional Chinese ink-brush wipe
        ctx.drawImage(A.canvas, 0, 0);
        ctx.save();
        ctx.beginPath(); ctx.arc(V.W * 0.5, V.H * 0.5, e * 1450, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(B.canvas, 0, 0);
        ctx.restore();
        const fl = Math.sin(p * Math.PI);
        ctx.strokeStyle = `rgba(20,16,22,${fl * 0.85})`; ctx.lineWidth = 48 * fl;
        ctx.beginPath(); ctx.arc(V.W * 0.5, V.H * 0.5, e * 1450, 0, Math.PI * 2); ctx.stroke();
        return;
      }
      if (kind === 'curtain') {
        // Palace red silk / golden stage curtain split
        const cx = e * (V.W / 2);
        ctx.drawImage(B.canvas, 0, 0);
        ctx.drawImage(A.canvas, 0, 0, V.W / 2, V.H, -cx, 0, V.W / 2, V.H);
        ctx.drawImage(A.canvas, V.W / 2, 0, V.W / 2, V.H, V.W / 2 + cx, 0, V.W / 2, V.H);
        ctx.fillStyle = mA.accent || '#d93829';
        ctx.fillRect(V.W / 2 - cx - 14, 0, 14, V.H); ctx.fillRect(V.W / 2 + cx, 0, 14, V.H);
        return;
      }
      if (kind === 'tunnel') {
        const dark = Math.sin(p * Math.PI);
        ctx.drawImage(p < 0.5 ? A.canvas : B.canvas, 0, 0);
        ctx.fillStyle = `rgba(4,6,14,${V.clamp(dark * 1.5)})`; ctx.fillRect(0, 0, V.W, V.H);
        return;
      }
      if (kind === 'fade') {
        ctx.drawImage(A.canvas, 0, 0); ctx.globalAlpha = e; ctx.drawImage(B.canvas, 0, 0); return;
      }
      if (kind === 'goldburst' || kind === 'flash' || kind === 'icefade') {
        ctx.drawImage(A.canvas, -e * V.W, 0); ctx.drawImage(B.canvas, (1 - e) * V.W, 0);
        const flash = Math.pow(Math.sin(p * Math.PI), 1.4);
        const col = kind === 'icefade' ? '185,242,255' : kind === 'flash' ? '255,255,255' : '255,215,90';
        ctx.fillStyle = `rgba(${col},${V.clamp(flash * 0.9)})`; ctx.fillRect(0, 0, V.W, V.H);
        return;
      }
      // Default: Reference-style 8-slat directional wipe following the Pelican's left-to-right ride!
      const N = 8, bh = V.H / N;
      ctx.fillStyle = '#090514'; ctx.fillRect(0, 0, V.W, V.H);
      for (let k = 0; k < N; k++) {
        const ek = V.E.io3(V.clamp(p * 1.4 - k * 0.045)), y = k * bh;
        ctx.save(); ctx.beginPath(); ctx.rect(0, y, V.W, bh); ctx.clip();
        ctx.drawImage(A.canvas, 0, y, V.W, bh, -ek * V.W, y, V.W, bh);
        ctx.drawImage(B.canvas, 0, y, V.W, bh, (1 - ek) * V.W, y, V.W, bh);
        ctx.restore();
      }
    });

    if (mB && mB.act && !mB.quiet && kind !== 'tunnel' && kind !== 'fade') {
      const a = V.E.out2(V.clamp(p / 0.22)) * (1 - V.E.in2(V.clamp((p - 0.78) / 0.22)));
      if (a > 0.02) {
        const cy = V.H / 2;
        V.with2d((ctx) => {
          ctx.globalAlpha = 0.86 * a; ctx.fillStyle = '#100a1c'; ctx.fillRect(0, cy - 76, V.W, 152);
          ctx.globalAlpha = a; ctx.fillStyle = mB.accent || '#f5c842';
          ctx.fillRect(0, cy - 80, V.W, 5); ctx.fillRect(0, cy + 76, V.W, 5);
        });
        V.text(`${mB.act}  ·  ${mB.en || ''}`, V.W / 2, cy - 14, 34, { font: 'Liberation Serif, Georgia, serif', weight: 'bold', color: mB.accent || '#f5c842', align: 'center', alpha: a, track: 0.22 });
        V.text(mB.title || '', V.W / 2, cy + 44, 54, { font: 'Noto Sans CJK SC', weight: '900', color: '#fff8e6', align: 'center', alpha: a, track: 0.08 });
      }
    }
  };

  async function loadScript(src) {
    await new Promise((res) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = res; document.head.appendChild(s); });
  }

  async function setup() {
    pixelDensity(1); createCanvas(V.W, V.H, WEBGL).parent('stage'); noLoop();
    V.TL = await (await fetch('timeline.json')).json();
    randomSeed(1); noiseSeed(1);
    if (V.TL.mode !== "3d") V.initBrushes();
    for (const s of V.TL.scenes) {
      if (s.recipe && !s.custom) V.defineScene(s.id);
      else await loadScript(`/src/scenes/${s.id}.js`);
    }
    for (const s of V.TL.scenes) if (V.scenes[s.id] && V.scenes[s.id].init) await V.scenes[s.id].init(s);
    window.__ready = true;
  }

  function draw() {
    if (V.TL?.mode !== "3d") translate(-width / 2, -height / 2);
    window.__lastError = null;
    try { V.frame(window.__T || 0); } catch (e) { window.__lastError = (e && e.stack) || String(e); console.error('frame error:', window.__lastError); }
  }
  window.setup = setup; window.draw = draw;
  let warmed = false;
  window.renderAt = async (t) => { window.__T = t; if (!warmed) { warmed = true; await redraw(); } await redraw(); };
})();
