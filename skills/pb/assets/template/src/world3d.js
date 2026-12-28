// World units are pixels at model scale. Road y=0, forward +X, axles along Z.
(function () {
  const ink = '#202338', white = '#fff7de', gold = '#ffb32f', red = '#ef4538';
  function solid(color, x, y, z, draw) {
    push();
    translate(x, y, z);
    ambientMaterial(color);
    draw();
    pop();
  }
  function oval(color, x, y, z, a, b, c, tilt = 0) {
    solid(color, x, y, z, () => {
      rotateZ(tilt);
      ellipsoid(a, b, c, 18, 12);
    });
  }
  function block(color, x, y, z, a, b, c) {
    solid(color, x, y, z, () => box(a, b, c));
  }
  function rod(color, radius, a, b) {
    const [x, y, z] = b.map((n, i) => n - a[i]);
    solid(color, a[0] + x / 2, a[1] + y / 2, a[2] + z / 2, () => {
      rotateZ(Math.atan2(-x, y));
      rotateX(Math.atan2(z, Math.hypot(x, y)));
      cylinder(radius, Math.hypot(x, y, z), 10, 1);
    });
  }
  function ring(color, x, y, z, radius, tube) {
    solid(color, x, y, z, () => torus(radius, tube, 40, 8));
  }
  function bicycle(distance, crank, hip) {
    const rear = [-73,-46,0], front = [73,-46,0], hub = [-8,-51,0];
    const seat = [-34,-136,0], stem = [54,-120,0];
    for (const wheel of [rear, front]) {
      push();
      translate(...wheel);
      rotateZ(distance / 46);
      ring(ink, 0, 0, 0, 42, 4);
      ring('#ffe7b2', 0, 0, 0, 39, 1.4);
      for (let i = 0; i < 8; i++) {
        rotateZ(Math.PI / 8);
        rod('#9db2bf', 0.65, [-39,0,0], [39,0,0]);
      }
      oval(gold, 33, 0, 0, 4, 2, 2);
      pop();
    }
    for (const [a,b] of [[rear,seat],[rear,hub],[seat,hub],[hub,stem],[stem,seat],[stem,front]]) {
      rod(red, 3.4, a, b);
    }
    rod(ink, 3, stem, [62,-151,0]);
    rod(ink, 3, [62,-151,-31], [62,-151,31]);
    oval(ink, ...seat, 22, 6, 12);
    ring(gold, -8,-51,0, 14, 2);
    for (const side of [-1,1]) {
      const x = -8 + side * 20 * Math.cos(crank), y = -51 + side * 20 * Math.sin(crank);
      rod(ink, 2, hub, [x,y,side*13]);
      block(ink,x,y,side*21,22,4,16);
      // Bend the knee forward while keeping both leg segments at 63 units.
      const dx = x - hip[0], dy = y - 7 - hip[1], d = Math.hypot(dx,dy);
      const bend = Math.sqrt(Math.max(0, 63 ** 2 - d ** 2 / 4)) / d;
      const knee = [hip[0]+dx/2+dy*bend, hip[1]+dy/2-dx*bend, side*21];
      rod('#393552', 9, [hip[0],hip[1],side*16], knee);
      oval('#393552', ...knee, 9,9,9);
      rod('#f38235', 5, knee, [x,y-7,side*21]);
      oval(gold, x+4,y-7,side*21, 15,5,8);
    }
  }

  function rider(t, distance, options) {
    const crank = distance / 95;
    const hip = [-30+2*Math.sin(crank), -152+2*Math.sin(2*crank)];
    bicycle(distance, crank, hip);
    const sway = Math.sin(crank-0.4);
    const x = -8 + 4*sway, y = hip[1]-48;
    const coat = options.coat || '#166c81';
    oval(white, -69,hip[1]-12,0, 34,10,17, 0.38);
    oval(coat, -22,hip[1]-26,0, 40,53,35, 0.52);
    oval(white, x,y-28,0, 22,44,21, 0.26);
    for (const side of [-1,1]) {
      const shoulder = [x-6,y+6,side*29];
      const elbow = [x+19,y+42+3*sway,side*42];
      rod(coat, 13, shoulder, elbow);
      oval(coat, ...shoulder, 14,14,14);
      oval(white, ...elbow, 11,11,11);
      rod(white, 10, elbow, [62,-151,side*28]);
      oval(white,62,-151,side*28,12,10,9);
    }
    oval(red,x,y-20,0,28,11,26);
    for (let i=0; i<9; i++) {
      oval(red,x-23-i*10,y-21+Math.sin(7*t-i*.5)*i*.9,-9,12,6,9);
    }
    push();
    translate(x+9,y-68+3*Math.sin(2*crank-.7),0);
    rotateY(options.look ?? .18*Math.sin(t*2));
    rotateZ(options.nod ?? .055*Math.sin(crank-.9));
    oval(white,0,0,0,36,34,32);
    oval(white,-29,-22,0,24,6,9,.45);
    oval('#ff8733',53,15,0,48,17,19,-.12);
    oval(gold,60,3,0,54,9,21);
    oval('#e45426',109,6,0,6,7,7);
    for (const side of [-1,1]) {
      const blink = 1 - .94*Math.pow(Math.max(0,Math.cos(t*2.7-3)),110);
      oval(ink,15,-9,side*28,7,10*blink,5);
      oval('#ffffff',18,-12,side*32,2,2*blink,1.6);
    }
    pop();
  }

  function landscape(distance, mood) {
    const city = mood === 'dusk', snow = mood === 'alpine';
    block(snow ? '#dae8ef' : city ? '#595478' : '#99c87a',0,12,0,9000,20,8000);
    block('#596278',0,5,0,9000,10,310);
    for (const side of [-1,1]) {
      block('#fef3c2',0,-.4,side*142,9000,1,5);
    }
    for (let i=-18; i<=18; i++) {
      block('#ffc857',i*160-distance%160,-.5,99,83,1,5);
    }
    for (let i=Math.floor(distance/300)-12; i<=Math.floor(distance/300)+12; i++) {
      const x = i*300-distance;
      const h = 510+210*Math.sin(i*7);
      if (city) {
        block(i%2 ? '#534b87' : '#353965',x,-h/2,-880,275,h,360);
        for (let j=40; j<h; j+=75) block('#ffbd76',x,-j,-698,205,20,5);
      } else {
        solid(snow ? '#779dc1' : '#729b8c',x*2,-h/2,-1550,() => {
          rotateX(Math.PI);
          cone(680,h,7,1);
        });
        solid(white,x*2,-h*.86,-1550,() => {
          rotateX(Math.PI);
          cone(194,h*.28,7,1);
        });
      }
      if (city) {
        rod(ink,5,[x,0,-240],[x,-245,-240]);
        oval('#ffe395',x,-250,-240,19,26,19);
      } else {
        const size = 1+.34*Math.sin(i*14);
        rod('#704339',12,[x,0,-345],[x,-110,-345]);
        for (let j=0; j<3; j++) {
          solid(j===2 && snow ? white : ['#165661','#22796d','#53a882'][j],
            x,-(90+j*54)*size,-345,() => {
              rotateX(Math.PI);
              cone((90-j*15)*size,152*size,8,1);
            });
        }
      }
    }
    for (const [x,r] of [[0,105],[-73,51],[73,51]]) {
      oval('#40475b',x,-1,0,r,1,r*.31);
    }
  }

  // A roadside spectator faces +Z. Arm segments rotate about shoulder and elbow.
  function spectator(t, x, z, coat = '#ff733e', skin = '#b76a49') {
    push();
    translate(x,0,z);
    const bounce = 3*Math.sin(5*t);
    for (const side of [-1,1]) {
      const knee = [side*15,-49,5+bounce];
      const foot = [side*18,-7,0];
      rod(ink,11,[side*12,-95+bounce,0],knee);
      rod(ink,10,knee,foot);
      oval(white,side*18,-7,5,12,7,18);
      const shoulder = [side*23,-143+bounce,0];
      const elbow = side > 0 ? [48,-169+bounce,6] : [-36,-112+bounce,10];
      const swing = .58*Math.sin(8*t);
      const hand = side > 0
        ? [48+34*Math.sin(swing),elbow[1]-34*Math.cos(swing),6]
        : [-26,-86+bounce,24];
      rod(coat,10,shoulder,elbow);
      rod(skin,7,elbow,hand);
      oval(skin,...hand,9,11,8);
    }
    translate(0,bounce,0);
    oval(coat,0,-122,0,32,45,23);
    oval(skin,0,-181,0,26,30,25);
    oval(ink,0,-198,-3,28,18,27);
    for (const side of [-1,1]) oval(ink,side*10,-182,23,3,5,3);
    oval('#8b3536',0,-170,23,6,2,2);
    pop();
  }

  V.world3d = function (t, meta, scene) {
    const u = t-meta.t0;
    const options = scene?.shot3d?.(t,u,meta) || {};
    const distance = options.distance ?? t*300;
    const yaw = options.yaw ?? .55*Math.sin(.9*t);
    const range = options.range ?? 535;
    const mood = meta.mood || 'sunrise';
    background(mood === 'dusk' ? '#bf77a0' : mood === 'alpine' ? '#91cbef' : '#ffcb93');
    perspective(.82, V.W/V.H, 4, 9000);
    camera(range*Math.sin(yaw), options.eyeY ?? -225, range*Math.cos(yaw), 0,-148,0, 0,1,0);
    noStroke();
    ambientLight(148,151,171);
    directionalLight(215,190,158,-.6,.85,-.5);
    directionalLight(68,77,99,.4,.2,.8);
    if (!options.customWorld) landscape(distance,mood);
    if (!options.customRider) rider(t,distance,options);
    if (scene?.draw3d) {
      push();
      scene.draw3d(t,u,meta,{ distance, oval, block, rod, ring, spectator });
      pop();
    }
  };
})();
