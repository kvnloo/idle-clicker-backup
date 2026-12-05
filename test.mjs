import * as G from './src/game.js'; import assert from 'node:assert';
let s = G.newState();
assert.equal(s.dirt, 35); assert.equal(s.land, 10);
// Dig uses 1 acre each; stops at 0 acres
for (let i = 0; i < 12; i++) G.dig(s);
assert.equal(s.land, 0); assert.equal(s.dirt, 45);
assert.equal(G.dig(s), false, 'no dig without land');
G.tick(s, 1); assert.equal(s.land, 1, 'land regrows 1/s');
// Miners hidden until Auto Mining
assert.equal(G.maxBuy(s, 1), 0);
assert.ok(G.unlockAutoMining(s)); assert.equal(s.dirt, 20);
assert.equal(G.buy(s, 1), 1); assert.equal(s.land, 0); assert.equal(s.dirt, 10);
G.tick(s, 10); assert.equal(s.dirt, 20, 'miner makes 1 dirt/s'); assert.equal(s.land, 10);
// Smelter appears at 10 miners; costs 810 dirt + 100 miners + 1 acre; makes 2 miners/s
assert.ok(!G.isVisible(s, 2)); s.units[1] = 10; assert.ok(G.isVisible(s, 2));
s.units[1] = 100; s.dirt = 810; assert.equal(G.buy(s, 2), 1); assert.equal(s.units[1], 0); assert.equal(s.dirt, 0);
G.tick(s, 1); assert.equal(s.units[1], 2); 
// Chip Fab: 72,900 dirt + 1,000 smelters, makes 3/s, appears at 5 smelters
assert.equal(G.TIERS[3].dirt, 72900); assert.equal(G.TIERS[3].prev, 1000); assert.equal(G.TIERS[3].rate, 3);
s.units[2] = 5; assert.ok(G.isVisible(s, 3));
// Prod upgrade: 66 of the unit, shows at 67
s.units[1] = 66; assert.ok(!G.prodVisible(s, 1)); s.units[1] = 67; assert.ok(G.upgradeProd(s, 1)); assert.equal(s.units[1], 1); assert.equal(G.rate(s, 1), 2);
// Twin: costs 1 Smelter, doubles Miners per buy
assert.ok(G.upgradeTwin(s, 1)); assert.equal(G.buyYield(s, 1), 2);
// Land Office 300 dirt, x10
s.dirt = 300; assert.ok(G.upgradeOffice(s)); assert.equal(G.landRate(s), 2); assert.equal(G.officeCost(s), 3000);
// Research / space
const r = G.newState(); r.autoMining = true; r.seen.fill(true); r.units[G.MODEL] = 1e3;
const R = G.TIERS.findIndex(t => t.id === 'rocket'); assert.ok(!G.isVisible(r, R));
assert.equal(G.research(r, () => 0).id, 'space'); assert.ok(G.isVisible(r, R));
console.log('unit tests ok');

// Bot playthrough: greedy player, 1 dig per second, checks the game actually progresses.
s = G.newState(); let t = 0; const milestones = {};
const step = () => {
  G.dig(s); G.unlockAutoMining(s);
  for (let k = G.N - 1; k >= 1; k--) { G.upgradeProd(s, k); G.upgradeTwin(s, k); G.buy(s, k, Infinity); }
  if (s.dirt > G.officeCost(s) * 2) G.upgradeOffice(s);
  G.research(s);
  G.tick(s, 1); t++;
  for (let k = 1; k < G.N; k++) if (s.units[k] > 0 && !milestones[G.TIERS[k].name]) milestones[G.TIERS[k].name] = t;
  for (const v of [s.dirt, s.land, ...s.units]) assert.ok(v >= 0 && isFinite(v), 'never negative/NaN');
};
while (t < 6 * 3600 && !milestones['AI Models']) step();
const m = x => `${Math.floor(x / 60)}m${x % 60}s`;
console.log('first purchase times:', Object.fromEntries(Object.entries(milestones).map(([k, v]) => [k, m(v)])));
console.log('at end: dirt', s.dirt.toExponential(2), 'land', s.land.toFixed(0), 'offices', s.office);
