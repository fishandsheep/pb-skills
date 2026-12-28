// Build an isolated render fixture. Pass 2d to exercise the legacy dispatcher.
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = mkdtempSync(join(tmpdir(), 'pb-film-'));
cpSync(new URL('../skills/pb/assets/template/', import.meta.url), root, { recursive: true });
mkdirSync(join(root, 'src/scenes'), { recursive: true });
const mode = process.argv[2] || '3d';
const scenes = ['sunrise', 'alpine', 'dusk'].map((id, i) => {
  writeFileSync(join(root, 'src/scenes', id + '.js'), mode === '3d' ? `
V.scenes.${id} = {
  draw3d(t, u, meta, world) {
    if (meta.mood === 'dusk') {
      world.spectator(t, 1650-world.distance, -195);
      world.spectator(t+.35, 1820-world.distance, -195, '#42bda5', '#efa777');
    }
  },
  shot3d(t, u) {
    return { yaw: [-.6, .92, .2][${i}] + .27*u, eyeY: [-200,-255,-395][${i}] };
  }
};` : `
V.scenes.${id} = {
  draw(t, u, meta) {
    V.with2d(ctx => {
      const distance = 490 * t;
      V.landscape(ctx, distance, meta.id);
      V.drawPelican(ctx, {
        x: 890, y: 760, scale: 1.55, wheelRot: distance / (74 * 1.55),
        crank: distance / 145, expr: ['confident', 'hype', 'serene'][${i}],
        wave: ${i} === 0 ? V.G.track(u, [[0,0],[0.6,1],[1,0.8],[1.48,0]]) : 0,
        nod: V.G.track(u, [[0,0],[0.48,0.14],[0.8,-0.1],[1.3,0]])
      });
    });
  }
};`);
  return { id, mood: id, t0: i * 2, t1: i * 2 + 2, dur: 2, hud: false };
});
writeFileSync(join(root, 'public/timeline.json'), JSON.stringify({
  fps: 24, duration: 6, mode, scenes,
}));
console.log(root);
