import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from './src/game.js';
const D = G.D, E = G.ENERGY;
const afterResets = n => { const s = G.newState(); s.bought[E][3] = s.bought[E][5] = 1;
  for (let r = 0; r < n; r++) { s.earned[G.AI] = D(1e5); s.bought[E][3] = s.bought[E][5] = 1; assert.ok(G.prestige(s)); }
  return s; };

test('the first run keeps its existing cycle times', () => {
  const s = G.newState(); s.units[E][3] = D(5);
  assert.equal(G.speedLevel(s, E, 3), 0); assert.equal(G.cycleTime(s, E, 3), G.CYCLES[3]);
});
test('the first return after a Singularity caps restored cycles at 15s instead of 30s', () => {
  const s = afterResets(1);
  assert.ok(s.mastered[E][5]);
  assert.equal(G.cycleTime(s, E, 5), G.CYCLES[5] / 8, '90s unit runs in 11.25s, not 22.5s');
  assert.equal(G.cycleTime(s, E, 3), G.CYCLES[3] / 2, 'short cycles keep the guaranteed double speed');
});
test('the cap halves on each later return and reaches the existing limit one reset sooner', () => {
  const lv = [1, 2, 3, 4, 5, 8].map(n => G.speedLevel(afterResets(n), E, 5));
  assert.deepEqual(lv, [3, 4, 5, 6, 6, 6]);
});
test('the faster return survives a save and reload', () => {
  const s = afterResets(1), t = G.load(JSON.parse(G.serialize(s)));
  assert.equal(t.prestiges, 1);
  assert.equal(G.speedLevel(t, E, 5), G.speedLevel(s, E, 5));
});
