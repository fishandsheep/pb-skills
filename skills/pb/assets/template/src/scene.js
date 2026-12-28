// Optional Canvas2D scene wrapper. Each evaluation starts from local time.
(function () {
  const cameras = {
    wide: () => 1,
    push: p => 1 + 0.32 * p,
    pull: p => 1.32 - 0.32 * p,
    follow: () => 1.22,
  };

  const gestures = {
    wave: p => ({ wave: V.G.track(p, [[0, 0], [.3, 1], [.7, 1], [1, 0]]) }),
    nod: p => ({
      gaze: V.G.track(p, [[0, 0], [.2, 1], [.7, 1], [1, 0]]),
      nod: V.G.track(p, [[0, 0], [.25, 0], [.5, .19], [.8, -.05], [1, 0]]),
    }),
    brake: p => ({ tilt: -.09 * Math.sin(Math.PI * p), effort: 0 }),
  };

  function effect(ctx, cue, p, x, seed) {
    ctx.save();
    ctx.translate(cue.x ?? x, cue.y ?? 600);
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = cue.color || '#ffe9a8';
    ctx.lineWidth = 5 * (1 - p);
    ctx.beginPath();
    if (cue.kind === 'ring') {
      ctx.arc(0, 0, 20 + p * 210, 0, 2 * Math.PI);
    } else if (cue.kind === 'sparks') {
      const random = V.rng(seed);
      for (let i = 0; i < 22; i++) {
        const a = random() * Math.PI * 2;
        const r = 40 + (120 + random() * 170) * p;
        const dx = Math.cos(a), dy = Math.sin(a);
        ctx.moveTo(r * dx, r * dy + 96 * p * p);
        ctx.lineTo((r + 24) * dx, (r + 24) * dy + 96 * p * p);
      }
    } else throw Error('Unknown effect ' + cue.kind);
    ctx.stroke();
    ctx.restore();
  }

  V.defineScene = (id, hooks = {}) => {
    V.scenes[id] = {
      init: hooks.init,
      draw(t, u, meta) {
        const r = meta.recipe || {};
        const span = Math.min(meta.dur * .28, 1.3);
        const j = V.G.journey(t, u, meta.dur, meta.stop === 'right' ? 1340 : 580,
          { enterDur: span, exitDur: span, ...r.journey });
        const state = { t, u, meta, j };
        const rider = {
          x: j.x, y: 780 + j.pedalBob, flip: meta.flip ?? 1,
          wheelRot: j.wheelRot, crank: j.crank, effort: V.clamp(Math.abs(j.speed)),
          ...r.rider,
        };
        for (const cue of r.gestures || []) {
          if (u >= cue.at && u < cue.at + cue.dur) {
            Object.assign(rider, gestures[cue.kind]((u - cue.at) / cue.dur));
          }
        }
        hooks.pose?.(rider, state);
        V.with2d(ctx => {
          const camera = r.camera || 'wide';
          const z = cameras[camera](V.G.track(u, [[0, 0], [meta.dur, 1]]));
          const x = camera === 'follow' ? V.clamp(j.x, 0, V.W) : V.W / 2;
          ctx.translate(x, 650);
          ctx.scale(z, z);
          ctx.translate(-x, -650);
          hooks.camera?.(ctx, state);
          if (hooks.background) hooks.background(ctx, state);
          else V.landscape(ctx, 0, r.mood);
          hooks.behind?.(ctx, state);
          V.drawPelican(ctx, rider);
          for (const cue of r.effects || []) {
            if (u >= cue.at && u < cue.at + cue.dur) {
              effect(ctx, cue, (u - cue.at) / cue.dur, rider.x, meta.seed ?? 1);
            }
          }
          hooks.front?.(ctx, state);
        });
      },
    };
  };
})();
