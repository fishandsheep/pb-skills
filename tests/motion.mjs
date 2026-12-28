import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const sandbox = vm.createContext({});
sandbox.window = sandbox;
for (const name of ['kit', 'rig', 'pelican']) {
  const file = new URL(`../skills/pb/assets/template/src/${name}.js`, import.meta.url);
  vm.runInContext(readFileSync(file, 'utf8'), sandbox);
}

const { V } = sandbox;
const solve = V.ik;
function sample(t, options = {}) {
  const joints = [];
  const rotations = [];
  const ctx = new Proxy({ globalAlpha: 1, rotate: a => rotations.push(a) }, {
    get: (obj, key) => obj[key] ?? (() => {}),
  });
  V.T = t;
  V.ik = (...args) => {
    const joint = solve(...args);
    assert.ok(Math.hypot(joint.hx - args[2], joint.hy - args[3]) < 1e-6);
    joints.push(joint);
    return joint;
  };
  V.drawPelican(ctx, options);
  return { joints, rotations };
}

const first = sample(0);
for (let i = 0; i <= 120; i++) {
  const t = i / 120;
  const wave = V.G.track(t, [[0, 0], [0.3, 1], [0.7, 1], [1, 0]]);
  const [far, grip, near, hand] = sample(t, { wave }).joints;
  assert.deepEqual([grip.hx, grip.hy], [118, -131]);
  assert.ok(Math.abs(near.hx + far.hx + 36) < 1e-6);
  assert.ok(Math.abs(near.hy + far.hy - 14) < 1e-6);
  assert.ok(Math.abs(Math.hypot(near.hx + 18, near.hy - 7) - 28) < 1e-6);
  if (!wave) assert.deepEqual([hand.hx, hand.hy], [112, -128]);
  if (wave === 1) assert.ok(hand.hy < -290);
}
assert.deepEqual(sample(0), first);
assert.notDeepEqual(sample(0.23).rotations, sample(0.23, { effort: 0 }).rotations);

vm.runInContext(readFileSync(new URL('../skills/pb/assets/template/src/landscape.js', import.meta.url), 'utf8'), sandbox);
function skyline(distance) {
  const buildings = [];
  const ctx = new Proxy({
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect(x, y, width, height) {
      if (width === 94 && Math.abs(x) < 1) buildings.push(height);
    },
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
  V.landscape(ctx, distance, 'dusk');
  return buildings;
}
assert.deepEqual(skyline(-0.1), [130]);
assert.deepEqual(skyline(0.1), [130]);
