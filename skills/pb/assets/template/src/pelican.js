/* pelican.js — UNIVERSAL CANONICAL PROTAGONIST RIG:
 * Consistent white Pelican + vintage road bicycle with exact 2-bone IK pedal & handlebar binding, 8 expressive faces,
 * and configurable theme wardrobe via V.setPelicanTheme({...}) so the SAME pelican blends into ANY universe
 * (Palace drama, Wuxia, MMO, Action Adventure, Esports, Anime, Sci-Fi) without ever drifting in anatomy!
 */
(function () {
  const PAL = (V.PELICAN_PAL = {
    // Locked anatomical colors (never drift across scenes!)
    feather: '#fcf9f2',
    featherHi: '#ffffff',
    featherSh: '#d4cfe3',
    featherDeep: '#988eb3',
    beakTop: '#ffa726',
    beakMid: '#ff8f00',
    beakPouch: '#f57c00',
    beakTip: '#ffd566',
    ink: '#150d21',
    eyeIris: '#ffca28',
    tire: '#110f17',
    // Theme-customizable wardrobe & bike finish (configure ONCE per film via V.setPelicanTheme)
    suit: '#4c1a7f',
    suitHi: '#7e38bf',
    suitSh: '#250a42',
    gold: '#f5c842',
    goldHi: '#fff3ad',
    goldSh: '#ad7a14',
    bikeFrame: '#15131d',
    leather: '#8c4820',
    leatherHi: '#bf6e39',
    headwear: 'none', // 'none' | 'bamboo_hat' | 'palace_crown' | 'headband' | 'explorer' | 'ti_crown'
    crest: 'heart',   // 'heart' | 'jade' | 'bagua' | 'aegis' | 'compass' | 'none'
  });

  /** Configure theme wardrobe ONCE per project (in src/theme.js) so outfit stays 100% locked across every scene. */
  V.setPelicanTheme = function (overrides = {}) {
    const allowed = ['suit', 'suitHi', 'suitSh', 'gold', 'goldHi', 'goldSh', 'bikeFrame', 'leather', 'leatherHi', 'headwear', 'crest'];
    for (const k of allowed) if (overrides[k] !== undefined) PAL[k] = overrides[k];
  };

  function drawWheel(ctx, cx, cy, r, rot, opts = {}) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = 10.5; ctx.strokeStyle = PAL.tire; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r - 4.5, 0, Math.PI * 2);
    ctx.lineWidth = 4.2; ctx.strokeStyle = PAL.gold; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r - 9.5, 0, Math.PI * 2);
    ctx.lineWidth = 1.8; ctx.strokeStyle = PAL.goldSh; ctx.stroke();

    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = V.withAlpha(PAL.gold, 0.82); ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (r - 9.5), Math.sin(a) * (r - 9.5)); ctx.stroke();
    }
    if (opts.spinBlur > 0.1) {
      ctx.strokeStyle = V.withAlpha(PAL.goldHi, V.clamp(opts.spinBlur * 0.55));
      ctx.lineWidth = 5;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.arc(0, 0, r - 18 - k * 13, k * 2.1, k * 2.1 + 1.45); ctx.stroke();
      }
    }
    ctx.restore();

    ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = PAL.gold; ctx.fill();
    ctx.lineWidth = 2.6; ctx.strokeStyle = PAL.ink; ctx.stroke();

    // Optional elemental wheel overlays (vines / frost / fire aura)
    if (opts.vines > 0.01) {
      const vp = V.clamp(opts.vines);
      ctx.save(); ctx.rotate(rot * 0.35);
      ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 4.8;
      ctx.beginPath();
      for (let i = 0; i <= 26 * vp; i++) {
        const a = (i / 26) * Math.PI * 2, rr = r - 3 + Math.sin(i * 1.4) * 7;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.stroke();
      ctx.restore();
    }
    if (opts.ice > 0.01) {
      const ip = V.clamp(opts.ice);
      ctx.strokeStyle = `rgba(185,244,255,${ip * 0.92})`; ctx.lineWidth = 6.5 * ip;
      ctx.beginPath(); ctx.arc(0, 0, r + 2, -0.4, Math.PI * 1.65 * ip); ctx.stroke();
    }
    if (opts.auraColor) {
      ctx.strokeStyle = V.withAlpha(opts.auraColor, 0.72); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, r + 6, rot, rot + Math.PI * 1.4); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBike(ctx, o) {
    const rwX = -112, rwY = 0, fwX = 118, fwY = 0, bbX = -18, bbY = 10;
    const stX = -46, stY = -104, htX = 82, htY = -106, hbX = 94, hbY = -74, R = 74;

    drawWheel(ctx, rwX, rwY, R, o.wheelRot, { vines: o.vines * 0.65, ice: o.ice, spinBlur: o.spinBlur, auraColor: o.auraColor });
    drawWheel(ctx, fwX, fwY, R, o.wheelRot, { vines: o.vines, ice: o.ice, spinBlur: o.spinBlur, auraColor: o.auraColor });

    ctx.strokeStyle = '#332c3d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(rwX, rwY - 10); ctx.lineTo(bbX, bbY - 19); ctx.moveTo(rwX, rwY + 10); ctx.lineTo(bbX, bbY + 19); ctx.stroke();

    const tube = (x1, y1, x2, y2, w = 8.5) => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = PAL.bikeFrame; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.9; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    };
    tube(rwX, rwY, bbX, bbY, 6.5); tube(rwX, rwY, stX, stY, 6.5); tube(bbX, bbY, stX, stY, 8.5);
    tube(bbX, bbY, hbX, hbY, 9.0); tube(stX, stY, htX, htY, 8.0); tube(htX, htY, hbX, hbY, 9.5);

    ctx.lineCap = 'round';
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(hbX, hbY); ctx.quadraticCurveTo(100, -30, fwX, fwY); ctx.stroke();
    ctx.strokeStyle = PAL.bikeFrame; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(hbX, hbY); ctx.quadraticCurveTo(100, -30, fwX, fwY); ctx.stroke();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hbX, hbY); ctx.quadraticCurveTo(100, -30, fwX, fwY); ctx.stroke();

    ctx.fillStyle = PAL.gold;
    for (const [jx, jy] of [[stX, stY], [htX, htY], [hbX, hbY], [bbX, bbY]]) {
      ctx.beginPath(); ctx.arc(jx, jy, 6, 0, Math.PI * 2); ctx.fill();
    }

    tube(stX, stY, stX - 7, stY - 28, 6);
    ctx.save(); ctx.translate(stX - 10, stY - 32);
    ctx.fillStyle = PAL.leather; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30, -4); ctx.quadraticCurveTo(-5, -14, 28, -2); ctx.quadraticCurveTo(12, 8, -26, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    tube(htX, htY, htX - 3, htY - 26, 6.5);
    tube(htX - 3, htY - 26, htX + 26, htY - 28, 6.5);
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(htX + 18, htY - 28); ctx.bezierCurveTo(htX + 54, htY - 28, htX + 52, htY + 14, htX + 14, htY + 12); ctx.stroke();
    ctx.strokeStyle = PAL.leatherHi; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(htX + 18, htY - 28); ctx.bezierCurveTo(htX + 54, htY - 28, htX + 52, htY + 14, htX + 14, htY + 12); ctx.stroke();

    // Signature Golden Bicycle Bell
    const bellX = htX + 10, bellY = htY - 37;
    ctx.save(); ctx.translate(bellX, bellY);
    if (o.bellRing > 0.01) ctx.rotate(Math.sin(V.T * 60) * 0.16 * o.bellRing);
    ctx.fillStyle = PAL.gold; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, 10.5, Math.PI, 0); ctx.lineTo(10.5, 4); ctx.lineTo(-10.5, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.goldHi; ctx.beginPath(); ctx.arc(-3, -4, 3.2, 0, Math.PI * 2); ctx.fill();
    if (o.bellRing > 0.01) {
      for (let w = 0; w < 3; w++) {
        const rr = 16 + w * 14 + (1 - o.bellRing) * 28;
        ctx.strokeStyle = `rgba(255,224,90,${o.bellRing * (1 - w * 0.25)})`; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(0, -4, rr, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke();
      }
    }
    ctx.restore();

    ctx.fillStyle = PAL.gold; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bbX, bbY, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.bikeFrame; ctx.beginPath(); ctx.arc(bbX, bbY, 10, 0, Math.PI * 2); ctx.fill();

    const crankLen = 28;
    const p1x = bbX + Math.cos(o.crank) * crankLen, p1y = bbY + Math.sin(o.crank) * crankLen;
    const p2x = bbX - Math.cos(o.crank) * crankLen, p2y = bbY - Math.sin(o.crank) * crankLen;

    ctx.strokeStyle = PAL.goldSh; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bbX, bbY); ctx.lineTo(p2x, p2y); ctx.stroke();
    ctx.fillStyle = PAL.ink; ctx.fillRect(p2x - 11, p2y - 3.5, 22, 7);
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(bbX, bbY); ctx.lineTo(p1x, p1y); ctx.stroke();
    ctx.fillStyle = PAL.ink; ctx.fillRect(p1x - 12, p1y - 4, 24, 8);

    return {
      saddle: [stX - 6, stY - 34], bar: [htX + 30, htY - 22], barFar: [htX + 36, htY - 25],
      bell: [bellX, bellY - 6], pedalNear: [p1x, p1y - 3], pedalFar: [p2x, p2y - 3],
    };
  }

  function drawHeadwear(ctx) {
    const hw = PAL.headwear;
    if (!hw || hw === 'none') return;
    ctx.save();
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3;
    if (hw === 'bamboo_hat') {
      // Classic Wuxia conical bamboo hat (斗笠)
      ctx.fillStyle = '#d9b56c';
      ctx.beginPath(); ctx.moveTo(-64, -84); ctx.lineTo(2, -124); ctx.lineTo(68, -84); ctx.quadraticCurveTo(2, -74, -64, -84); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8c6626'; ctx.lineWidth = 1.8;
      for (const bx of [-34, -12, 14, 38]) { ctx.beginPath(); ctx.moveTo(2, -122); ctx.lineTo(bx, -82); ctx.stroke(); }
    } else if (hw === 'palace_crown') {
      // Qing Palace decorative headdress (小旗头 / 鎏金顶冠)
      ctx.fillStyle = '#1b1426';
      ctx.beginPath(); ctx.roundRect(-34, -112, 62, 24, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(-4, -100, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(-22, -100, 5, 0, Math.PI * 2); ctx.arc(14, -100, 5, 0, Math.PI * 2); ctx.fill();
    } else if (hw === 'headband') {
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(-20, -90, 42, 8); ctx.strokeRect(-20, -90, 42, 8);
      ctx.beginPath(); ctx.moveTo(-20, -88); ctx.lineTo(-48, -98 + Math.sin(V.T * 10) * 6); ctx.lineTo(-42, -84 + Math.sin(V.T * 10) * 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (hw === 'explorer') {
      // Adventure goggles resting on forehead
      ctx.fillStyle = '#6b4226'; ctx.fillRect(-18, -92, 38, 10); ctx.strokeRect(-18, -92, 38, 10);
      ctx.fillStyle = '#66e0ff'; ctx.beginPath(); ctx.arc(8, -87, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (hw === 'ti_crown') {
      // Golden Esports Aegis Crown
      ctx.fillStyle = PAL.gold;
      ctx.beginPath(); ctx.moveTo(-22, -88); ctx.lineTo(-26, -114); ctx.lineTo(-8, -100); ctx.lineTo(2, -120); ctx.lineTo(12, -100); ctx.lineTo(28, -114); ctx.lineTo(22, -88); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPelicanBody(ctx, o, anchors) {
    const pose = o.pose || 'ride';
    const expr = o.expr || 'confident';
    const offBike = !!o.offBike;
    // Sample by phase and film time so seeking never changes the pose.
    const drive = offBike ? 0 : V.clamp(o.effort);
    const stroke = o.crank * 2;
    const breath = Math.sin(V.T * 2.6);
    const wave = pose === 'ride' && !offBike ? V.clamp(o.wave) : 0;
    const hipX = offBike ? 0 : anchors.saddle[0] + 6 + drive * 3 * Math.sin(o.crank);
    const hipY = offBike ? -110 : anchors.saddle[1] - 4 + (o.bob || 0) * 3 - drive * 2.4 * Math.cos(stroke);

    let lean = 0.28, bodySway = 0;
    if (pose === 'pose' || pose === 'jojo') lean = -0.22;
    else if (pose === 'dance1') { lean = -0.18 + (o.danceSway || 0) * 0.28; bodySway = (o.danceSway || 0) * 18; }
    else if (pose === 'dance2') { lean = 0.32; bodySway = (o.danceSway || 0) * 14; }
    else if (pose === 'punch' || pose === 'attack') lean = 0.36;
    else if (pose === 'sad' || pose === 'bow') lean = 0.44;
    else if (pose === 'reach') lean = 0.28;
    else if (pose === 'bell') lean = 0.34;

    const roll = drive * (0.043 * Math.sin(o.crank - 0.4) + 0.018 * Math.sin(stroke - 0.6));
    lean += roll + 0.014 * breath - 0.14 * wave;
    const chestX = hipX + Math.sin(lean) * 74 + bodySway;
    const chestY = hipY - Math.cos(lean) * 74;

    // Exact 2-bone IK legs (reach 196px > max 180px -> feet ALWAYS locked onto pedals!)
    const drawLeg = (tx, ty, far) => {
      const sx = hipX + (far ? 10 : -2), sy = hipY + 4;
      const ik = V.ik(sx, sy, tx, ty, 98, 98, 1);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 14.5;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ik.ex, ik.ey); ctx.lineTo(ik.hx, ik.hy); ctx.stroke();
      ctx.strokeStyle = far ? '#c96c10' : '#f59220'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ik.ex, ik.ey); ctx.lineTo(ik.hx, ik.hy); ctx.stroke();
      ctx.fillStyle = far ? '#c96c10' : '#ff9e1b'; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(ik.hx - 11, ik.hy + 3); ctx.lineTo(ik.hx + 20, ik.hy + 3); ctx.lineTo(ik.hx + 14, ik.hy - 6); ctx.lineTo(ik.hx - 5, ik.hy - 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    };
    if (offBike) {
      drawLeg(hipX + 32 - (o.danceSway || 0) * 12, 66 - Math.max(0, o.danceStep || 0) * 22, true);
      drawLeg(hipX - 28 + (o.danceSway || 0) * 14, 66, false);
    } else {
      drawLeg(anchors.pedalFar[0], anchors.pedalFar[1], true);
    }

    // Tail feathers
    ctx.save(); ctx.translate(hipX - 18, hipY - 6); ctx.rotate(lean * 0.4 - 0.25 + Math.sin(V.T * 9) * 0.06 + drive * 0.12 * Math.sin(stroke - 1.3));
    ctx.fillStyle = PAL.feather; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-58, -24); ctx.lineTo(-42, -6); ctx.lineTo(-66, 4); ctx.lineTo(-40, 14); ctx.lineTo(-54, 25); ctx.lineTo(6, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Allow a little extra reach when the rider leans away from a fixed grip.
    const drawWing = (isFar) => {
      const sx = chestX + (isFar ? 14 : -6), sy = chestY - 6;
      let hx, hy, gripping = false;
      if ((pose === 'ride' || pose === 'bow' || pose === 'sad') && !offBike) {
        hx = isFar ? anchors.barFar[0] : anchors.bar[0]; hy = isFar ? anchors.barFar[1] : anchors.bar[1]; gripping = true;
      } else if (pose === 'bell' && !offBike) {
        hx = isFar ? anchors.barFar[0] : anchors.bell[0]; hy = isFar ? anchors.barFar[1] : anchors.bell[1]; gripping = true;
      } else if (pose === 'pose' || pose === 'jojo') {
        hx = isFar ? (offBike ? chestX + 84 : anchors.barFar[0]) : chestX - 66;
        hy = isFar ? (offBike ? chestY - 68 : anchors.barFar[1]) : chestY - 78;
        gripping = isFar && !offBike;
      } else if (pose === 'dance1' || pose === 'dance2') {
        const aw = o.danceArm || 0;
        if (isFar && !offBike) { hx = anchors.barFar[0]; hy = anchors.barFar[1]; gripping = true; }
        else { hx = isFar ? chestX + 78 + aw * 28 : chestX - 62 + aw * 36; hy = isFar ? chestY - 46 - aw * 48 : chestY - 22 + aw * 44; }
      } else if (pose === 'punch' || pose === 'attack') {
        const ph = Math.sin(V.T * 42 + (isFar ? 0 : Math.PI));
        hx = chestX + 104 + ph * 34; hy = chestY - 10 + (isFar ? -18 : 16) + Math.cos(V.T * 42) * 14;
      } else if (pose === 'reach') {
        hx = isFar ? chestX + 42 : chestX + 112; hy = isFar ? chestY + 28 : chestY - 14;
      } else {
        hx = isFar ? chestX + 40 : chestX - 34; hy = chestY + 46;
      }

      const release = isFar ? 0 : wave;
      if (release) {
        hx = V.lerp(hx, chestX + 142 + 14 * Math.sin(V.T * 13), release);
        hy = V.lerp(hy, chestY - 102, release) - 22 * Math.sin(Math.PI * release);
      }
      const bone = Math.max(88, Math.hypot(hx - sx, hy - sy) * 0.504);
      const ik = V.ik(sx, sy, hx, hy, bone, bone, gripping ? 1 : (isFar ? -1 : 1));
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ik.ex, ik.ey); ctx.stroke();
      ctx.strokeStyle = isFar ? PAL.suitSh : PAL.suit; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ik.ex, ik.ey); ctx.stroke();
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ik.ex, ik.ey); ctx.lineTo(V.lerp(ik.ex, sx, 0.22), V.lerp(ik.ey, sy, 0.22)); ctx.stroke();

      const ang = Math.atan2(ik.hy - ik.ey, ik.hx - ik.ex), len = Math.hypot(ik.hx - ik.ex, ik.hy - ik.ey);
      ctx.translate(ik.ex, ik.ey); ctx.rotate(ang);
      ctx.fillStyle = isFar ? PAL.featherSh : PAL.feather; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-4, -9); ctx.quadraticCurveTo(len * 0.55, -16, len - 4, -8);
      if (gripping) {
        ctx.quadraticCurveTo(len + 11, -10, len + 10, -2);
        ctx.lineTo(len + 10 + 9 * release, -2 - 5 * release);
        ctx.lineTo(len + 10, 2);
        ctx.lineTo(len + 10 + 8 * release, 2 + 5 * release);
        ctx.quadraticCurveTo(len + 9, 10, len, 9);
      }
      else { ctx.lineTo(len + 14, -7); ctx.lineTo(len + 5, -1); ctx.lineTo(len + 17, 4); ctx.lineTo(len + 4, 8); ctx.lineTo(len + 11, 14); }
      ctx.quadraticCurveTo(len * 0.5, 14, -4, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    };
    drawWing(true);

    // Torso + themed outfit
    ctx.save(); ctx.translate(hipX, hipY); ctx.rotate(lean);
    const flutter = Math.sin(V.T * 11) * 7 + drive * 5 * Math.sin(stroke - 2);
    ctx.fillStyle = PAL.suitSh; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-26, -12); ctx.quadraticCurveTo(-58, 12, -78, 32 + flutter); ctx.lineTo(-34, 40 + flutter * 0.5); ctx.lineTo(-6, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.suit; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.ellipse(2, -46, 38, 54, 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.suitHi; ctx.beginPath(); ctx.ellipse(12, -52, 18, 36, 0.08, 0, Math.PI * 2); ctx.fill();

    // Theme chest crest
    if (PAL.crest === 'heart') {
      ctx.fillStyle = PAL.feather; ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(14, -46); ctx.bezierCurveTo(32, -66, 36, -84, 14, -76); ctx.bezierCurveTo(-4, -84, -4, -64, 14, -46); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (PAL.crest !== 'none') {
      ctx.fillStyle = PAL.gold; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(14, -58, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PAL.suitSh; ctx.beginPath(); ctx.arc(14, -58, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(-16, -92); ctx.lineTo(14, -42); ctx.lineTo(28, -86); ctx.stroke();
    ctx.fillStyle = PAL.gold; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-24, -98, 28, 13, 5); ctx.fill(); ctx.stroke();

    // Neck, Head, Beak, Expressions, Theme Headwear
    ctx.save(); ctx.translate(6, -94);
    ctx.rotate((pose === 'sad' || pose === 'bow' ? 0.34 : pose === 'pose' || pose === 'jojo' ? -0.18 : (o.headTilt || 0))
      + o.nod - roll * 0.7 + drive * 0.03 * Math.sin(stroke - 1.1) + Math.sin(V.T * 6) * 0.03);

    ctx.fillStyle = PAL.feather; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-16, 4); ctx.bezierCurveTo(-24, -22, -16, -48, -6, -62); ctx.lineTo(18, -58); ctx.bezierCurveTo(18, -32, 16, -12, 16, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -56); ctx.lineTo(-44, -74); ctx.lineTo(-24, -76); ctx.lineTo(-50, -92); ctx.lineTo(-14, -88); ctx.quadraticCurveTo(14, -96, 26, -74); ctx.quadraticCurveTo(26, -54, 8, -50); ctx.closePath(); ctx.fill(); ctx.stroke();

    const beakOpen = expr === 'shock' ? 0.34 : expr === 'fierce' ? 0.28 : expr === 'dizzy' ? 0.16 : 0;
    if (beakOpen > 0.08) {
      ctx.fillStyle = '#73182f'; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(14, -66); ctx.lineTo(82, -62); ctx.lineTo(74, -46); ctx.lineTo(14, -56); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff6b8b'; ctx.beginPath(); ctx.ellipse(42, -56, 18, 6, 0.12, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save(); ctx.translate(16, -64); ctx.rotate(beakOpen);
    ctx.fillStyle = PAL.beakPouch; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(94, 4); ctx.quadraticCurveTo(72, 42, 24, 34); ctx.quadraticCurveTo(2, 28, -4, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff9800'; ctx.beginPath(); ctx.moveTo(8, 5); ctx.lineTo(78, 8); ctx.quadraticCurveTo(56, 26, 22, 22); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.save(); ctx.translate(16, -68); ctx.rotate(-beakOpen * 0.55);
    ctx.fillStyle = PAL.beakTop; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-2, -10); ctx.quadraticCurveTo(46, -15, 98, -2); ctx.quadraticCurveTo(106, 2, 98, 12); ctx.lineTo(90, 5); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.beakTip; ctx.beginPath(); ctx.moveTo(6, -7); ctx.quadraticCurveTo(48, -11, 92, -1); ctx.lineTo(84, 1); ctx.quadraticCurveTo(46, -5, 6, -3); ctx.closePath(); ctx.fill();
    ctx.restore();

    // 8 vivid expressions
    const ex = 6, ey = -73;
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6;
    if (expr === 'serene') {
      ctx.lineWidth = 3.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ex, ey + 2, 8.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (expr === 'sad') {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(ex - 9, ey + 2); ctx.quadraticCurveTo(ex, ey - 5, ex + 9, ey + 3); ctx.quadraticCurveTo(ex, ey + 8, ex - 9, ey + 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PAL.eyeIris; ctx.beginPath(); ctx.arc(ex + 1, ey + 1, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(ex + 1, ey + 1, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#80e5ff'; ctx.beginPath(); ctx.ellipse(ex + 4, ey + 14, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
    } else if (expr === 'dizzy') {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#6c1fb8'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.3) { const rr = a * 0.62; if (a === 0) ctx.moveTo(ex + Math.cos(a + V.T * 10) * rr, ey + Math.sin(a + V.T * 10) * rr); else ctx.lineTo(ex + Math.cos(a + V.T * 10) * rr, ey + Math.sin(a + V.T * 10) * rr); }
      ctx.stroke();
    } else {
      const h = expr === 'shock' ? 10 : expr === 'smug' ? 4.8 : 7.2;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, ey, 10, h, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(2.4 * V.clamp(o.gaze, -1, 1), 0);
      ctx.fillStyle = expr === 'fierce' ? '#ff3d00' : PAL.eyeIris; ctx.beginPath(); ctx.arc(ex + 2.2, ey, expr === 'shock' ? 3.2 : 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(ex + 2.6, ey, expr === 'shock' ? 1.6 : 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + 0.5, ey - 2, 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (expr === 'smug') { ctx.fillStyle = PAL.featherSh; ctx.fillRect(ex - 11, ey - 9, 22, 7.5); ctx.beginPath(); ctx.moveTo(ex - 11, ey - 1.5); ctx.lineTo(ex + 11, ey - 1.5); ctx.stroke(); }
      if (expr === 'hype') { ctx.fillStyle = '#180a2e'; ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ex - 12, ey - 6); ctx.lineTo(ex + 16, ey - 8); ctx.lineTo(ex + 12, ey + 5); ctx.lineTo(ex - 10, ey + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      if (expr === 'shock') { ctx.fillStyle = '#8ceeff'; ctx.beginPath(); ctx.ellipse(ex - 18, ey - 10, 4, 7, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath();
    if (expr === 'fierce') { ctx.moveTo(ex - 13, ey - 12); ctx.lineTo(ex + 13, ey - 4); }
    else if (expr === 'sad') { ctx.moveTo(ex - 11, ey - 3); ctx.lineTo(ex + 11, ey - 11); }
    else if (expr === 'shock') { ctx.moveTo(ex - 11, ey - 15); ctx.quadraticCurveTo(ex, ey - 20, ex + 11, ey - 13); }
    else if (expr !== 'serene') { ctx.moveTo(ex - 12, ey - 10); ctx.lineTo(ex + 12, ey - 6); }
    ctx.stroke();

    drawHeadwear(ctx);
    ctx.restore();
    ctx.restore();

    if (!offBike) drawLeg(anchors.pedalNear[0], anchors.pedalNear[1], false);
    drawWing(false);
  }

  V.drawPelican = function (ctx, opts = {}) {
    const o = Object.assign({
      x: 960, y: 780, scale: 1, flip: 1, tilt: 0, wheelie: 0,
      crank: V.G.crank(V.T, 1), wheelRot: V.G.wheel(V.T, 1),
      pose: 'ride', expr: 'confident', offBike: false,
      vines: 0, ice: 0, auraColor: null, bellRing: 0, spinBlur: 0,
      bob: V.G.bob(V.T) * 0.5, danceSway: 0, danceArm: 0, danceStep: 0,
      effort: 1, nod: 0, wave: 0, gaze: 0,
      headTilt: 0, alpha: 1, ghost: 0, wet: 0, groundShadow: true,
    }, opts);

    const renderOnce = (dx, dy, a) => {
      ctx.save(); ctx.globalAlpha *= a;
      ctx.translate(o.x + dx, o.y + dy); ctx.scale(o.scale * o.flip, o.scale); ctx.rotate(o.tilt);
      if (o.groundShadow) { ctx.fillStyle = 'rgba(10,5,20,0.34)'; ctx.beginPath(); ctx.ellipse(4, 78, 165, 18, 0, 0, Math.PI * 2); ctx.fill(); }
      if (o.wheelie) { ctx.translate(-112, 0); ctx.rotate(-o.wheelie); ctx.translate(112, 0); }
      let anchors = { saddle: [-52, -138], bar: [112, -128], barFar: [118, -131], bell: [92, -149], pedalNear: [-18, 35], pedalFar: [-18, -21] };
      if (!o.offBike) anchors = drawBike(ctx, o);
      drawPelicanBody(ctx, o, anchors);
      ctx.restore();
    };
    if (o.ghost > 0.01) { renderOnce(-28 * o.ghost, -16 * o.ghost, o.alpha * 0.36); renderOnce(28 * o.ghost, 12 * o.ghost, o.alpha * 0.36); }
    renderOnce(0, 0, o.alpha);
  };

  V.drawBikeOnly = function (ctx, opts = {}) {
    const o = Object.assign({ x: 960, y: 780, scale: 1, flip: 1, tilt: 0, wheelie: 0, crank: 0, wheelRot: 0, vines: 0, ice: 0, bellRing: 0, spinBlur: 0, alpha: 1, groundShadow: true }, opts);
    ctx.save(); ctx.globalAlpha *= o.alpha; ctx.translate(o.x, o.y); ctx.scale(o.scale * o.flip, o.scale); ctx.rotate(o.tilt);
    if (o.groundShadow) { ctx.fillStyle = 'rgba(10,5,20,0.32)'; ctx.beginPath(); ctx.ellipse(4, 78, 165, 18, 0, 0, Math.PI * 2); ctx.fill(); }
    if (o.wheelie) { ctx.translate(-112, 0); ctx.rotate(-o.wheelie); ctx.translate(112, 0); }
    drawBike(ctx, o);
    ctx.restore();
  };
})();
