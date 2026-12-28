// Exercise the actual dispatcher without a GPU. Only 3D drawing calls are stubbed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const calls = [];
const context = vm.createContext({ location: { search: '' }, V: { W: 1920, H: 1080, scenes: {} } });
context.window = context;
const api = 'push pop translate rotateX rotateY rotateZ ambientMaterial cylinder torus box cone ellipsoid background camera perspective noStroke ambientLight directionalLight';
for (const name of api.split(' ')) {
  context[name] = (...args) => {
    assert.ok(args.every(value => typeof value === 'string' || Number.isFinite(value)), name);
    calls.push([name, ...args]);
  };
}
for (const name of ['world3d', 'main']) {
  const src = new URL('../skills/pb/assets/template/src/' + name + '.js', import.meta.url);
  vm.runInContext(readFileSync(src, 'utf8'), context);
}

const { V } = context;
V.TL = { mode: '3d', scenes: [
  { id: 'pass', t0: 0, t1: 2, mood: 'alpine' },
  { id: 'city', t0: 2, t1: 4, mood: 'dusk' },
] };
V.scenes.pass = { shot3d: () => ({ yaw: 0 }) };
V.scenes.city = {
  shot3d: () => ({ yaw: 1 }),
  draw3d: (t, u, meta, world) => world.spectator(t, 0, -200),
};
function frame(t) {
  calls.length = 0;
  V.frame(t);
  for (const shape of ['ellipsoid', 'torus', 'box', 'cylinder', 'perspective']) {
    assert.ok(calls.some(([name]) => name === shape));
  }
  assert.equal(calls.filter(([name]) => name === 'push').length,
    calls.filter(([name]) => name === 'pop').length);
  return calls.slice();
}
const first = frame(1.99);
assert.equal(first.find(([name]) => name === 'camera')[1], 0);
const next = frame(2);
assert.ok(next.find(([name]) => name === 'camera')[1] > 400);
assert.ok(next.some(([name, color]) => name === 'ambientMaterial' && color === '#b76a49'));
assert.deepEqual(frame(1.99), first);
