import * as G from './src/game.js'; import assert from 'node:assert';
let s = G.newState();
assert.equal(s.cur[0], 35); assert.equal(s.land, 10);
// Workers: $10 + 1 acre, make $1/s (Swarm drone)
assert.equal(G.buy(s, 0, 0), 1); assert.equal(s.cur[0], 25); assert.equal(s.land, 9);
G.tick(s, 10); assert.equal(Math.round(s.cur[0]), 35);
// Managers: $810 + 100 workers, make 2 workers/s, appear at 10 workers (Swarm queen)
s.units[0][0] = 10; assert.ok(G.unitVisible(s, 0, 1)); s.units[0][0] = 100; s.cur[0] = 810;
assert.equal(G.buy(s, 0, 1), 1); assert.equal(s.units[0][0], 0); G.tick(s, 1); assert.equal(s.units[0][0], 2);
// Dirt tab: appears at $25; Diggers $50, make 1 dirt/s from nothing
s = G.newState(); assert.ok(G.tabVisible(s, 1)); s.cur[0] = 50; assert.equal(G.buy(s, 1, 0), 1); G.tick(s, 10); assert.equal(s.cur[1], 10);
// Ore tab appears at 50 dirt; Ore Miners $250, eat 5 dirt per ore
s.cur[1] = 50; assert.ok(G.tabVisible(s, 2)); s.cur[0] = 250; assert.equal(G.buy(s, 2, 0), 1); s.units[1][0] = 0;
s.cur[1] = 100; G.tick(s, 10); assert.equal(s.cur[2], 10); assert.equal(s.cur[1], 80);
s.cur[1] = 10; G.tick(s, 10); assert.equal(s.cur[2], 15); assert.ok(s.starved[2], 'starves when out of dirt');
// Infinite research: 30 rolls all apply, cost x3 each, never errors
const r = G.newState(); r.seen.forEach(a => a.fill(true));
for (let n = 0; n < 30; n++) { r.cur[G.AI] = G.researchCost(r); const b = G.research(r); assert.ok(b && b.desc, 'roll ' + n); }
assert.equal(r.research, 30); assert.equal(r.history.length, 30); assert.equal(G.researchCost(r), 1e3 * 3 ** 30);
assert.ok(r.found.includes('space'), 'space shows up eventually');
const before = G.rate(G.newState(), 0, 0); assert.ok([...Array(G.NT).keys()].some(i => G.rate(r, i, 0) > before), 'breakthroughs boost rates');
// unit/tab/all boosts land exactly
const u = G.newState(); G.applyBreakthrough(u, { kind: 'unit', i: 0, k: 0, mult: 3, name: 'x', desc: 'x' }); assert.equal(G.rate(u, 0, 0), 3);
G.applyBreakthrough(u, { kind: 'all', mult: 1.5, name: 'x', desc: 'x' }); assert.equal(G.rate(u, 0, 0), 4.5);
// Prestige: needs 1,000 intelligence earned; gives sqrt; +10% per point; resets progress
const p = G.newState(); assert.equal(G.prestige(p), false);
p.intelEarned = 8e4; p.units[0][0] = 99; assert.equal(G.prestigeGain(p), 2); assert.ok(G.prestige(p));
assert.equal(p.legacy, 2); assert.equal(p.units[0][0], 0); assert.equal(p.cur[0], 35); assert.ok(Math.abs(G.rate(p, 0, 0) - 1.2) < 1e-9);
// Output upgrade: 25 units, x8
const q = G.newState(); q.units[0][0] = 25; assert.ok(G.upgradeProd(q, 0, 0)); assert.equal(G.prodCost(q, 0, 0), 200); assert.equal(G.rate(q, 0, 0), 2);
// custom quantity
const c = G.newState(); c.cur[0] = 1e6; c.land = 100; assert.equal(G.buy(c, 0, 0, 37), 37); assert.equal(c.units[0][0], 37);
console.log('unit tests ok');

// Bot: invest money in best-payback money units; feed each component tab only with spare input.
s = G.newState(); let t = 0; const ms = {};
while (t < 4 * 3600 && s.research < 10) {
  for (let i = G.NT - 1; i >= 0; i--) for (let k = G.TIERS - 1; k >= 0; k--) G.upgradeProd(s, i, k);
  if (s.cur[0] > G.officeCost(s) * 3) G.upgradeOffice(s);
  G.buy(s, 0, 2, Math.floor(s.land / 4)); G.buy(s, 0, 1, Math.floor(s.land / 4));
  for (let i = G.NT - 1; i >= 1; i--) {
    if (!G.tabVisible(s, i)) continue;
    G.buy(s, i, 2, Math.floor(s.land / 4)); G.buy(s, i, 1, Math.floor(s.land / 4));
    const budget = s.cur[0] * 0.3, landBudget = Math.floor(s.land / 4);
    // each component tab produces ~1.5x what the next tab eats (top tab: just grow slowly)
    const demand = i + 1 < G.NT && G.tabVisible(s, i + 1) ? Math.max(G.workerOut(s, i + 1) * G.ratio(s, i + 1) * 2, G.ratio(s, i + 1) * G.rate(s, i + 1, 0) * 3) : Infinity;
    const want = Math.ceil((demand - G.workerOut(s, i)) / G.rate(s, i, 0));
    let n = Math.min(want, landBudget, Math.floor(budget / G.unitCost(i, 0)));
    if (G.isConverter(i)) { const spare = G.curNet(s, i - 1) + s.cur[i - 1] / 60, eat = G.ratio(s, i) * G.rate(s, i, 0); n = Math.min(n, Math.floor(spare / eat)); }
    if (n > 0) G.buy(s, i, 0, n);
  }
  G.buy(s, 0, 0, Math.floor(s.land / 2));
  G.research(s);
  G.tick(s, 1); t++;
  G.TABS.forEach((tb, i) => { if (G.tabVisible(s, i) && !ms[tb.cur]) ms[tb.cur] = t; tb.units.forEach((u, k) => { if (s.units[i][k] > 0 && !ms[u]) ms[u] = t; }); });
  for (const v of [s.land, ...s.cur, ...s.units.flat()]) assert.ok(v >= -1e-9 && isFinite(v), 'never negative/NaN at t=' + t);
}
const m = x => `${Math.floor(x / 60)}m`;
console.log(Object.entries(ms).map(([k, v]) => `${k} ${m(v)}`).join(', '));
console.log('end', m(t), 'research', s.research, 'prestige gain', G.prestigeGain(s), 'land', Math.round(s.land), 'office', s.office);
const z = G.newState(); G.applyBreakthrough(z, { kind: 'unit', i: 2, k: 0, mult: 3, name: 'a', desc: 'Ore Miners output x3' });
assert.equal(G.rateParts(z, 2, 0).unit, 3); assert.equal(G.breakthroughsFor(z, 2).length, 1); assert.equal(G.breakthroughsFor(z, 1).length, 0);
console.log('bonus display ok');

// Selling: auto-sell 20%/s at price, sell-now
const e = G.newState(); e.cur[1] = 1000; assert.equal(G.price(1), 0.5); assert.equal(G.price(3), 8);
G.toggleSell(e, 1); e.cur[0] = 0; G.tick(e, 1); assert.equal(e.cur[1], 800); assert.equal(e.cur[0], 100);
e.cur[2] = 10; const v = G.sellNow(e, 2); assert.equal(v, 20); assert.equal(e.cur[2], 0);
// Logistics: ratio 2 -> 1.8, converter eats less
const l = G.newState(); l.seen.forEach(a => a.fill(true)); l.cur[2] = 100; assert.ok(G.upgradeLogistics(l, 2)); assert.ok(Math.abs(G.ratio(l, 2) - 1.8) < 1e-9); assert.equal(G.logiCost(l, 2), 400);
l.units[2][0] = 1; l.cur[1] = 100; const o0 = l.cur[2]; G.tick(l, 1); assert.ok(Math.abs(l.cur[1] - 98.2) < 1e-9);
for (let n = 0; n < 50; n++) { l.cur[2] = 1e30; G.upgradeLogistics(l, 2); } assert.equal(G.ratio(l, 2), 0.5);
// Planets: need Stars tab; +100% land each
const pl = G.newState(); const SI = G.NT - 1; pl.cur[SI] = 1e3; assert.equal(G.colonize(pl), false);
pl.found.push('space'); assert.ok(G.colonize(pl)); assert.equal(G.landRate(pl), 2); assert.equal(G.planetCost(pl), 6e3);
console.log('economy ok');
