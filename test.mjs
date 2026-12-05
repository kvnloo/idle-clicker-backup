import * as G from './src/game.js'; import assert from 'node:assert';
let s = G.newState();
assert.equal(s.cur[0], 35); assert.equal(s.land, 10);
G.dig(s); assert.equal(s.cur[0], 36, 'shift earns $1');
// Workers: $10 + 1 acre, make $1/s (Swarm drone)
assert.equal(G.buy(s, 0, 0), 1); assert.equal(s.cur[0], 26); assert.equal(s.land, 9);
G.tick(s, 10); assert.equal(Math.round(s.cur[0]), 36);
// Managers: $810 + 100 workers, make 2 workers/s, appear at 10 workers (Swarm queen)
s.units[0][0] = 10; assert.ok(G.unitVisible(s, 0, 1)); s.units[0][0] = 100; s.cur[0] = 810;
assert.equal(G.buy(s, 0, 1), 1); assert.equal(s.units[0][0], 0); G.tick(s, 1); assert.equal(s.units[0][0], 2);
// Dirt tab: appears at $25; Diggers $50, make 1 dirt/s from nothing
s = G.newState(); assert.ok(G.tabVisible(s, 1)); s.cur[0] = 50; assert.equal(G.buy(s, 1, 0), 1); G.tick(s, 10); assert.equal(s.cur[1], 10);
// Ore tab appears at 50 dirt; Ore Miners $250, eat 5 dirt per ore
s.cur[1] = 50; assert.ok(G.tabVisible(s, 2)); s.cur[0] = 250; assert.equal(G.buy(s, 2, 0), 1); s.units[1][0] = 0;
s.cur[1] = 100; G.tick(s, 10); assert.equal(s.cur[2], 10); assert.equal(s.cur[1], 80);
s.cur[1] = 10; G.tick(s, 10); assert.equal(s.cur[2], 15); assert.ok(s.starved[2], 'starves when out of dirt');
// Research + space
const r = G.newState(); r.seen.forEach(a => a.fill(true)); r.cur[G.AI] = 1e3;
assert.ok(!G.tabVisible(r, G.NT - 1)); assert.equal(G.research(r, () => 0).id, 'space'); assert.ok(G.tabVisible(r, G.NT - 1));
console.log('unit tests ok');

// Bot: invest money in best-payback money units; feed each component tab only with spare input.
s = G.newState(); let t = 0; const ms = {};
while (t < 4 * 3600 && !s.found.length) {
  G.dig(s);
  for (let i = G.NT - 1; i >= 0; i--) for (let k = G.TIERS - 1; k >= 0; k--) { G.upgradeProd(s, i, k); G.upgradeTwin(s, i, k); }
  if (s.cur[0] > G.officeCost(s) * 3) G.upgradeOffice(s);
  G.buy(s, 0, 2, Math.floor(s.land / 4)); G.buy(s, 0, 1, Math.floor(s.land / 4));
  for (let i = G.NT - 1; i >= 1; i--) {
    if (!G.tabVisible(s, i)) continue;
    G.buy(s, i, 2, Math.floor(s.land / 4)); G.buy(s, i, 1, Math.floor(s.land / 4));
    const budget = s.cur[0] * 0.3, landBudget = Math.floor(s.land / 4);
    // each component tab produces ~1.5x what the next tab eats (top tab: just grow slowly)
    const demand = i + 1 < G.NT && G.tabVisible(s, i + 1) ? Math.max(G.workerOut(s, i + 1) * G.RATIO * 2, G.RATIO * G.rate(s, i + 1, 0) * 3) : Infinity;
    const want = Math.ceil((demand - G.workerOut(s, i)) / G.rate(s, i, 0));
    let n = Math.min(want, landBudget, Math.floor(budget / G.unitCost(i, 0)));
    if (G.isConverter(i)) { const spare = G.curNet(s, i - 1) + s.cur[i - 1] / 60, eat = G.RATIO * G.rate(s, i, 0); n = Math.min(n, Math.floor(spare / eat)); }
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
console.log('end', m(t), 'found', s.found.join(','), 'land', Math.round(s.land), 'office', s.office);
