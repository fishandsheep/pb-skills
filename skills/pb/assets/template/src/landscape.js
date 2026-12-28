// Continuous lateral tracking shot. Distance is in screen pixels at road level.
(function () {
  const palettes = {
    sunrise: ['#685793', '#ffca91', '#fff4b8', '#bb7180', '#78436a', '#36294e'],
    alpine: ['#286697', '#abe9df', '#fffcec', '#699dae', '#346682', '#16364f'],
    dusk: ['#191949', '#db658a', '#ffbd80', '#794276', '#442e64', '#171937'],
  };

  V.landscape = function (ctx, distance, mood = 'sunrise') {
    const [sky, horizon, sun, far, near, ink] = palettes[mood];
    const gradient = ctx.createLinearGradient(0, 0, 0, 720);
    gradient.addColorStop(0, sky);
    gradient.addColorStop(1, horizon);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, V.W, V.H);
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(1490 - distance * 0.025, 300, 135, 0, Math.PI * 2);
    ctx.fill();
    for (const [speed, color, base] of [[0.08, far, 520], [0.22, near, 650]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-10, 900);
      const offset = distance * speed;
      for (let i = Math.floor(offset / 60); i <= Math.ceil((offset + V.W) / 60); i++) {
        const y = base + 107 * Math.sin(i * 0.38 + base) + 43 * Math.cos(i * 1.3);
        ctx.lineTo(i * 60 - offset, y);
      }
      ctx.lineTo(V.W, 900);
      ctx.fill();
    }
    ctx.fillStyle = ink;
    if (mood === 'dusk') {
      const offset = distance * 0.45;
      for (let i = Math.floor(offset / 100); i * 100 < offset + V.W; i++) {
        const x = i * 100 - offset;
        const h = 130 + 105 * Math.sin(i * 7);
        ctx.fillRect(x, 770 - h, 94, h);
        ctx.fillStyle = sun;
        for (let j = 20; j < h; j += 32) ctx.fillRect(x + 12, 770 - j, 32, 6);
        ctx.fillStyle = ink;
      }
    }
    ctx.fillRect(0, 765, V.W, 315);
    ctx.fillStyle = near;
    ctx.fillRect(0, 795, V.W, 150);
    ctx.fillStyle = horizon;
    for (let x = -distance % 240 - 240; x < V.W; x += 240) ctx.fillRect(x, 917, 126, 7);
  };
})();
