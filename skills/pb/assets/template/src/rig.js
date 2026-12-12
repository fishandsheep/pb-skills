/* rig.js — shared 120 BPM beat clock, smooth multi-keyframe animation curves, follow-through physics, and bicycle journey */
(function () {
  const G = (V.G = {});
  G.BPM = 120;
  G.beat = 0.5;
  G.bar = 2.0;
  G.b = (t) => t / G.beat;
  G.pulse = (t, d = 7) => Math.exp(-d * V.fract(G.b(t)));
  G.bob = (t) => -Math.cos(2 * Math.PI * G.b(t));
  G.barIndex = (t) => Math.floor(t / G.bar);
  G.crank = (t, speed = 1) => t * Math.PI * 2 * speed;
  G.wheel = (t, speed = 1) => t * Math.PI * 4.5 * speed;

  /** Smooth multi-keyframe Hermite track: keys = [[t0, v0], [t1, v1], ...] */
  G.track = function (u, keys) {
    if (!keys.length) return 0;
    if (u <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i];
      const [t1, v1] = keys[i + 1];
      if (u <= t1) {
        const p = V.clamp((u - t0) / Math.max(1e-5, t1 - t0));
        // Quintic smootherstep for buttery acceleration & deceleration
        const s = p * p * p * (p * (p * 6 - 15) + 10);
        return v0 + (v1 - v0) * s;
      }
    }
    return keys[keys.length - 1][1];
  };

  /** Smooth fluid Torture Dance wave with phase-delayed follow-through for hips, torso, shoulders & wrists */
  G.dance = (t, phase = 0) => {
    const b = G.b(t) + phase;
    const ph = Math.PI * b;
    // Layered harmonics give organic snappy-yet-fluid hip pop and shoulder roll
    const sway = Math.sin(ph) * 0.82 + Math.sin(ph * 2 - 0.4) * 0.18;
    const hip = Math.sin(ph - 0.25) * 0.9;
    const arm = Math.cos(ph - 0.35) * 0.85 + Math.sin(ph * 2) * 0.15;
    const wrist = Math.cos(ph - 0.72);
    const bounce = 0.5 - 0.5 * Math.cos(ph * 2);
    const tilt = Math.sin(ph * 0.5) * 0.28 + Math.cos(ph) * 0.12;
    return { sway, hip, arm, wrist, bounce, tilt, snap: Math.pow(Math.max(0, Math.abs(Math.cos(ph))), 4) };
  };

  /**
   * Fluid Left -> Stop/Act -> Right riding journey with smooth quintic easing,
   * anticipation lean, and continuous wheel/crank integration (no phase jump!).
   */
  G.journey = function (t, u, dur, stopX, o = {}) {
    const enterDur = o.enterDur ?? 1.35;
    const exitDur = o.exitDur ?? 1.15;
    const startX = o.startX ?? -240;
    const endX = o.endX ?? 2180;
    const exitStart = dur - exitDur;

    const quint = (p) => p * p * p * (p * (p * 6 - 15) + 10);
    const enterP = quint(V.prog(u, 0, enterDur));
    const exitP = o.noExit ? 0 : quint(V.prog(u, exitStart, exitDur));

    let x = stopX;
    let phase = 'act';
    let vel = 0;

    if (u < enterDur) {
      x = V.lerp(startX, stopX, enterP);
      phase = 'enter';
      // Derivative of quintic is smooth bell curve -> zero jerk at stop!
      const p = V.prog(u, 0, enterDur);
      vel = 30 * p * p * (1 - p) * (1 - p) * ((stopX - startX) / enterDur);
    } else if (!o.noExit && u > exitStart) {
      x = V.lerp(stopX, endX, exitP);
      phase = 'exit';
      const p = V.prog(u, exitStart, exitDur);
      vel = 30 * p * p * (1 - p) * (1 - p) * ((endX - stopX) / exitDur);
    }

    const baseVel = (o.actSpeed ?? 0) * 420;
    const effVel = phase === 'act' ? baseVel : Math.max(vel, baseVel * 0.4);
    // Integrate distance-based wheel & crank rotation so wheels NEVER slip against ground!
    const dist = (x - startX) + (o.actSpeed ?? 0) * Math.max(0, u) * 320;
    const wheelRot = dist / 74; // exact circumference rolling!
    const crank = dist / 145;

    return {
      x,
      phase,
      moving: Math.abs(effVel) > 35,
      speed: effVel / 420,
      enterP,
      exitP,
      wheelRot,
      crank,
      // Subtle organic pedal bounce synced to crank angle
      pedalBob: Math.sin(crank * 2) * (Math.abs(effVel) > 35 ? 3.5 : 0.8),
    };
  };
})();
