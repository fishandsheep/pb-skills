/* hud.js — Theme-adaptive stylized act badge (top-left, auto-fades before climax) */
(function () {
  const E = V.E;
  const FONT_ZH = 'Noto Sans CJK SC';
  const FONT_EN = 'Liberation Serif, Georgia, serif';

  V.hud = function (u, meta) {
    if (!meta || meta.hud === false) return;
    const sc = V.scenes[meta.id] || {};
    if (sc.noHud) return;
    if (u < 0.05 || u > meta.dur - 0.1) return;

    const fin = V.prog(u, 0.08, 0.38);
    const fout = 1 - V.prog(u, 3.1, 0.45);
    const a = V.clamp(E.out3(fin) * fout);
    if (a <= 0.01) return;

    const slide = (1 - E.outBack(fin, 1.4)) * -90;
    const acc = meta.accent || '#f5c842';
    const acc2 = meta.accent2 || '#4b1d7a';
    const quiet = !!meta.quiet;

    V.with2d((ctx) => {
      ctx.save();
      ctx.globalAlpha = a * (quiet ? 0.85 : 0.96);
      ctx.translate(48 + slide, 44);
      const w = 540, h = 92, sk = 20;
      ctx.beginPath();
      ctx.moveTo(sk, 0); ctx.lineTo(w + sk, 0); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
      ctx.fillStyle = quiet ? 'rgba(14,16,24,0.84)' : 'rgba(18,12,28,0.88)';
      ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = acc; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sk, 0); ctx.lineTo(sk + 16, 0); ctx.lineTo(16, h); ctx.lineTo(0, h); ctx.closePath();
      ctx.fillStyle = acc; ctx.fill();
      ctx.beginPath(); ctx.moveTo(w + sk - 36, 0); ctx.lineTo(w + sk, 0); ctx.lineTo(w, h); ctx.lineTo(w - 36, h); ctx.closePath();
      ctx.fillStyle = acc2; ctx.globalAlpha = a * 0.45; ctx.fill();
      ctx.restore();
    });

    const x0 = 84 + slide;
    V.text(`${meta.act || ''}  ·  ${meta.en || ''}`, x0, 74, 21, { font: FONT_EN, weight: 'bold', color: acc, alpha: a, track: 0.14 });
    V.text(meta.title || '', x0, 118, 30, { font: FONT_ZH, weight: 'bold', color: '#faf6eb', alpha: a, shadow: { c: 'rgba(0,0,0,0.6)', x: 2, y: 2, b: 4 } });
  };
})();
