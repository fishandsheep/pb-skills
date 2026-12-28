import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const sandbox = vm.createContext({});
sandbox.window = sandbox;
for (const name of ['kit', 'rig', 'scene']) {
  const path = new URL('../skills/pb/assets/template/src/' + name + '.js', import.meta.url);
  vm.runInContext(readFileSync(path, 'utf8'), sandbox);
}

const { V } = sandbox;
const meta = {
  dur: 4, seed: 12, stop: 'right', flip: -1,
  recipe: {
    camera: 'push',
    gestures: [{ kind: 'wave', at: 1, dur: 2 }],
    effects: [{ kind: 'sparks', at: 1, dur: 2 }],
  },
};
const calls = [];
V.with2d = draw => draw(new Proxy({}, {
  get: (_, key) => (...args) => calls.push([key, ...args]),
}));
V.drawPelican = (_, rider) => calls.push(['rider', rider]);
V.defineScene('pass', {
  background: () => calls.push(['sky']),
  front: () => calls.push(['front']),
});
function sample(u) {
  calls.length = 0;
  V.scenes.pass.draw(u, u, meta);
  return calls.slice();
}
const middle = sample(2);
const rider = middle.find(([key]) => key === 'rider')[1];
assert.equal(rider.x, 1340);
assert.equal(rider.flip, -1);
assert.equal(rider.wave, 1);
assert.equal(middle.at(-1)[0], 'front');
assert.equal(middle.filter(([key]) => key === 'lineTo').length, 22);
for (const u of [4.3, -.3]) {
  assert.ok(!sample(u).some(([key]) => key === 'lineTo'));
}
assert.deepEqual(sample(2), middle);
