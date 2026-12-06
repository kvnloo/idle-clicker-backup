import * as G from './src/game.js'; import assert from 'node:assert';
const { Decimal, D } = G;
const NS = () => ({ ...G.newState(), noAch: true });
// Decimal compare with a relative tolerance (float error from mantissa/exponent math)
const close = (a, b, tol = 1e-9) => { a = D(a); b = D(b); return b.eq(0) ? a.abs().lte(tol) : Math.abs(a.div(b).toNumber() - 1) <= tol; };
const eq = (a, b, msg = '') => assert.ok(close(a, b), `${msg} expected ${D(b)} got ${D(a)}`);
const finite = v => v instanceof Decimal && isFinite(v.mantissa) && isFinite(v.exponent);
let s = NS();
eq(s.cur[0], 35); eq(s.land, 10);
// Workers: $10 + 1 acre, make $1/s (Swarm drone)
eq(G.buy(s, 0, 0), 1); eq(s.cur[0], 25); eq(s.land, 9);
G.tick(s, 10); eq(s.cur[0].round(), 35);
// Managers: $810 + 100 workers, make 2 workers/s, appear at 10 workers (Swarm queen)
s.units[0][0] = D(10); assert.ok(G.unitVisible(s, 0, 1)); s.units[0][0] = D(100); s.cur[0] = D(810);
eq(G.buy(s, 0, 1), 1); eq(s.units[0][0], 0); G.tick(s, 1); eq(s.units[0][0], 2);
// Dirt tab: appears at $25; Diggers $50, make 1 dirt/s from nothing
s = NS(); assert.ok(G.tabVisible(s, 1)); s.cur[0] = D(50); eq(G.buy(s, 1, 0), 1); G.tick(s, 10); eq(s.cur[1], 10);
// Ore tab appears at 50 dirt; Ore Miners $250, eat 2 dirt per ore
s.cur[1] = D(50); assert.ok(G.tabVisible(s, 2)); s.cur[0] = D(250); eq(G.buy(s, 2, 0), 1); s.units[1][0] = D(0);
s.cur[1] = D(100); G.tick(s, 10); eq(s.cur[2], 10); eq(s.cur[1], 80);
s.cur[1] = D(10); G.tick(s, 10); eq(s.cur[2], 15); assert.ok(s.starved[2], 'starves when out of dirt');
// Infinite research: 30 rolls all apply, cost x3 each, never errors
const r = NS(); r.seen.forEach(a => a.fill(true));
for (let n = 0; n < 30; n++) { r.cur[G.AI] = G.researchCost(r); const b = G.research(r); assert.ok(b && b.desc, 'roll ' + n); }
assert.equal(r.research, 30); assert.equal(r.history.length, 30); eq(G.researchCost(r), 1e3 * 3 ** 30);
assert.ok(r.found.includes('space'), 'space shows up eventually');
const before = G.rate(NS(), 0, 0); assert.ok([...Array(G.NT).keys()].some(i => G.rate(r, i, 0).gt(before)), 'breakthroughs boost rates');
// unit/tab/all boosts land exactly
const u = NS(); G.applyBreakthrough(u, { kind: 'unit', i: 0, k: 0, mult: 3, name: 'x', desc: 'x' }); eq(G.rate(u, 0, 0), 3);
G.applyBreakthrough(u, { kind: 'all', mult: 1.5, name: 'x', desc: 'x' }); eq(G.rate(u, 0, 0), 4.5);
// Prestige: gain = floor(10 log10(1 + intel/1e4)); each all-time point = x1.05 (below the soft knee); resets progress
const p = NS(); assert.equal(G.prestige(p), false);
p.intelEarned = D(8e4); p.units[0][0] = D(99); eq(G.prestigeGain(p), 9); assert.ok(G.prestige(p));
eq(p.legacy, 9); eq(p.units[0][0], 0); eq(p.cur[0], 35); eq(G.rate(p, 0, 0), 1.05 ** 9);
// Output upgrade: 25 units, x8
const q = NS(); q.units[0][0] = D(25); assert.ok(G.upgradeProd(q, 0, 0)); eq(G.prodCost(q, 0, 0), 25 * 10 ** 1.5); eq(G.rate(q, 0, 0), 2);
// custom quantity
const c = NS(); c.cur[0] = D(1e6); c.land = D(100); eq(G.buy(c, 0, 0, 37), 37); eq(c.units[0][0], 37);
console.log('unit tests ok');

// Bot: invest money in best-payback money units; feed each component tab only with spare input.
s = NS(); let t = 0; const ms = {};
while (t < 4 * 3600 && s.research < 10) {
  for (let i = G.NT - 1; i >= 0; i--) for (let k = G.TIERS - 1; k >= 0; k--) G.upgradeProd(s, i, k);
  if (s.cur[0].gt(G.officeCost(s).mul(3))) G.upgradeOffice(s);
  G.buy(s, 0, 2, s.land.div(4).floor()); G.buy(s, 0, 1, s.land.div(4).floor());
  for (let i = G.NT - 1; i >= 1; i--) {
    if (!G.tabVisible(s, i)) continue;
    G.buy(s, i, 2, s.land.div(4).floor()); G.buy(s, i, 1, s.land.div(4).floor());
    const budget = s.cur[0].mul(0.3), landBudget = s.land.div(4).floor();
    // each component tab produces ~1.5x what the next tab eats (top tab: just grow slowly)
    const demand = i + 1 < G.NT && G.tabVisible(s, i + 1) ? Decimal.max(G.workerOut(s, i + 1).mul(G.ratio(s, i + 1) * 2), G.rate(s, i + 1, 0).mul(G.ratio(s, i + 1) * 3)) : null;
    let n = demand ? demand.sub(G.workerOut(s, i)).div(G.rate(s, i, 0)).ceil() : landBudget;
    n = Decimal.min(n, Decimal.min(landBudget, budget.div(G.unitCost(i, 0)).floor()));
    if (G.isConverter(i)) { const spare = G.curNet(s, i - 1).add(s.cur[i - 1].div(60)), eat = G.rate(s, i, 0).mul(G.ratio(s, i)); n = Decimal.min(n, spare.div(eat).floor()); }
    if (n.gt(0)) G.buy(s, i, 0, n);
  }
  G.buy(s, 0, 0, s.land.div(2).floor());
  G.research(s);
  G.tick(s, 1); t++;
  G.TABS.forEach((tb, i) => { if (G.tabVisible(s, i) && !ms[tb.cur]) ms[tb.cur] = t; tb.units.forEach((u, k) => { if (s.units[i][k].gt(0) && !ms[u]) ms[u] = t; }); });
  for (const v of [s.land, ...s.cur, ...s.units.flat()]) assert.ok(finite(v) && v.gte(0), 'never negative/NaN at t=' + t);
}
const m = x => `${Math.floor(x / 60)}m`;
console.log(Object.entries(ms).map(([k, v]) => `${k} ${m(v)}`).join(', '));
console.log('end', m(t), 'research', s.research, 'prestige gain', G.prestigeGain(s).toString(), 'land', s.land.round().toString(), 'office', s.office);
const z = NS(); G.applyBreakthrough(z, { kind: 'unit', i: 2, k: 0, mult: 3, name: 'a', desc: 'Ore Miners output x3' });
eq(G.rateParts(z, 2, 0).unit, 3); assert.equal(G.breakthroughsFor(z, 2).length, 1); assert.equal(G.breakthroughsFor(z, 1).length, 0);
console.log('bonus display ok');

// Selling: auto-sell 20%/s at price, sell-now
const e = NS(); e.cur[1] = D(1000); eq(G.price(1), 0.5); eq(G.price(3), 8);
G.toggleSell(e, 1); e.cur[0] = D(0); G.tick(e, 1); eq(e.cur[1], 800); eq(e.cur[0], 100);
e.cur[2] = D(10); const v = G.sellNow(e, 2); eq(v, 20); eq(e.cur[2], 0);
// Logistics: ratio 2 -> 1.8, converter eats less
const l = NS(); l.seen.forEach(a => a.fill(true)); l.cur[2] = D(100); assert.ok(G.upgradeLogistics(l, 2)); assert.ok(Math.abs(G.ratio(l, 2) - 1.8) < 1e-9); eq(G.logiCost(l, 2), 400);
l.units[2][0] = D(1); l.cur[1] = D(100); G.tick(l, 1); eq(l.cur[1], 98.2);
for (let n = 0; n < 50; n++) { l.cur[2] = D(1e30); G.upgradeLogistics(l, 2); } assert.equal(G.ratio(l, 2), 0.5);
// Planets: need Stars tab; +100% land each
const pl = NS(); const SI = G.NT - 1; pl.cur[SI] = D(1e3); assert.equal(G.colonize(pl), false);
pl.found.push('space'); assert.ok(G.colonize(pl)); eq(G.landRate(pl), 2); eq(G.planetCost(pl), 6e3);
console.log('economy ok');
// Achievements
const A = G.newState(); G.buy(A, 0, 0); A.cur[0] = D(0); G.tick(A, 1); assert.ok(A.ach.first_worker); assert.ok(A.toasts.includes('first_worker'));
eq(G.achMult(A), 1.02);
// Power + abilities
const W = G.newState(); W.seen.forEach(a => a.fill(true)); W.cur[G.COMP] = D(1e9); G.tick(W, 10); assert.ok(Math.abs(W.power - 18) < 1e-6);
W.power = 100; W.units[0][0] = D(10); const m0 = W.cur[0]; assert.ok(G.useAbility(W, 'overclock')); assert.ok(W.cur[0].sub(m0).gte(2900), 'overclock = 5 min');
W.power = 100; const r0 = G.ratio(W, 2); assert.ok(G.useAbility(W, 'distill')); assert.equal(G.ratio(W, 2), r0 / 2); G.tick(W, 121); assert.equal(G.ratio(W, 2), r0);
W.power = 100; const f0 = G.rate(W, G.AI, 0); G.useAbility(W, 'fork'); eq(G.rate(W, G.AI, 0), f0.mul(3));
// Legacy tree survives prestige; headstart applied
const T = G.newState(); T.intelEarned = D(1e4 * 27); assert.ok(G.prestige(T)); eq(T.legacy, 14);
assert.ok(G.buyTree(T, 'head')); eq(T.units[0][0], 200); eq(T.legacy, 12);
T.intelEarned = D(1e4 * 8); G.prestige(T); assert.equal(T.tree.head, 1); eq(T.units[0][0], 200); eq(T.legacyTotal, 23); G.checkAchievements(T); assert.ok(T.ach.prestige);
// Legacy soft curve: strong early (x1.05 per point to 100), polynomial after — never astronomically large
const LM = L => { const x = G.newState(); x.legacyTotal = D(L); return G.prestigeMult(x); };
eq(LM(10), 1.05 ** 10); eq(LM(100), 1.05 ** 100);
assert.ok(LM(1e3).gt(LM(100)) && LM(1e3).lt(1e8) && LM(1e4).lt(1e12) && LM(1e6).lt(1e22), 'soft-capped');
assert.ok(G.prestigeGain({ intelEarned: D('1e1000') }).lt(1e5), 'gain is logarithmic');
console.log('endgame ok');
const { summarize } = await import('./server.mjs');
const L = [
  { ts: '2026-12-05T01:00:00Z', pid: 'a', sid: 's1', type: 'hb', sec: 30 }, { ts: '2026-12-05T01:01:00Z', pid: 'a', sid: 's1', type: 'hb', sec: 30 },
  { ts: '2026-12-06T01:00:00Z', pid: 'a', sid: 's2', type: 'tab', tab: 4 }, { ts: '2026-12-05T01:00:00Z', pid: 'b', sid: 's3', type: 'hb', sec: 30 },
].map(x => JSON.stringify(x));
const S = summarize(L); assert.equal(S.players, 2); assert.equal(S.sessions, 3); assert.equal(S.returned_another_day, 1); assert.equal(S.furthest_tab.Chips, 1); assert.equal(S.avg_minutes_per_player, 0.8);
console.log('metrics ok');
const AU = G.newState(); AU.tree = { auto: 1 }; AU.units[0][0] = D(400); AU.cur[0] = D(1000); AU.land = D(100); G.tick(AU, 1); G.tick(AU, 1);
assert.ok(AU.cur[0].gte(1000), 'auto only spends from income, not stock'); assert.ok(AU.land.gte(100), 'nor land stock'); G.toggleAuto(AU, 'auto'); const w0 = AU.units[0][0]; AU.cur[0] = D(1e6); G.tick(AU, 1); eq(AU.units[0][0], w0, 'toggle off');
console.log('auto ok');
const BB = G.newState(); BB.seen.forEach(a => a.fill(true)); BB.units[3][0] = D(100); BB.units[2][0] = D(10); BB.units[1][0] = D(1e4); BB.cur[0] = D(1e9); BB.land = D(1e6);
assert.equal(G.bottleneck(BB).i, 2, 'ore is the bottleneck for silicon'); G.autoBalance(BB); assert.equal(G.bottleneck(BB)?.i === 2, false, 'auto-balance fixed ore');
console.log('balance ok');

const AB = G.newState(); AB.tree = { autoInf: 1 }; AB.units[0][0] = D(1000); AB.units[0][1] = D(0); AB.seen[0][1] = true; AB.land = D(0); AB.office = 39; AB.cur[0] = D(1e6);
const c0 = AB.units[0][0]; for (let n = 0; n < 10; n++) G.tick(AB, 1); assert.ok(AB.units[0][0].gt(c0.add(10)), 'auto-build buys lowest tier');
console.log('autobuild ok');

const UA = G.newState(); UA.units[0][0] = D(1e4); assert.ok(G.buyAllUpgrades(UA, 0) >= 2); console.log('buyall ok');

const TT = G.newState(); TT.legacy = D(1e6); const nb = G.buyAllTree(TT); assert.ok(nb > 20, 'buys many'); assert.ok(G.treeMult(TT, 0).gt(100)); assert.ok(TT.legacy.gte(0));
assert.ok(G.TREE.filter(t => t.max === Infinity).length >= 10, 'endless nodes'); console.log('tree ok', nb);

const NG = G.newState(); NG.seen.forEach(a => a.fill(true)); NG.cur[1] = D(-1e40); NG.units[2][0] = D(1e140); for (let n = 0; n < 200; n++) G.tick(NG, 0.1);
assert.ok(NG.cur.every(v => v.gte(0)), 'no negative currencies'); console.log('nonneg ok');

// No more 1e300 cap: old null/huge numeric values are sanitized and numbers stay finite
const IF = G.newState(); IF.seen.forEach(a => a.fill(true)); IF.cur = IF.cur.map(() => null); IF.units[0][0] = 1e305; G.sanitize(IF);
for (let n = 0; n < 100; n++) G.tick(IF, 1); assert.ok([...IF.cur, ...IF.units.flat()].every(finite), 'never Infinity/NaN');
assert.ok(IF.cur[0].gt(1e305), 'not clamped at 1e300');
const big = G.newState(); big.intelEarned = D(1e200); assert.ok(G.prestigeGain(big).lt(1e6)); console.log('overflow ok');
// Values grow past 1e400 without becoming Infinity/NaN
const HI = NS(); HI.seen.forEach(a => a.fill(true)); HI.prod[0][0] = 1400; HI.units[0][0] = D(1); HI.units[0][1] = D('1e450');
assert.ok(G.rate(HI, 0, 0).gt('1e400') && finite(G.rate(HI, 0, 0)), 'rate > 1e400');
for (let n = 0; n < 50; n++) G.tick(HI, 1);
assert.ok(HI.cur[0].gt('1e400') && HI.units[0][0].gt('1e450'), 'money and units > 1e400');
assert.ok([HI.land, ...HI.cur, ...HI.units.flat()].every(v => finite(v) && v.gte(0)) && HI.netS.every(finite), 'finite');
assert.ok(finite(HI.netS[0]) && HI.netS[0].gt('1e400'), 'net rate > 1e400 finite');
HI.cur[0] = D('1e5000'); HI.units[0][0] = D('1e5000'); G.tick(HI, 1); assert.ok(HI.cur[0].gt('1e5400') && finite(HI.cur[0]), 'exponents keep growing');
console.log('big numbers ok', HI.cur[0].toString());

const SL = G.newState(); SL.cur[0] = D(0); SL.units[0] = SL.units[0].map(() => D(0)); G.tick(SL, 1); assert.ok(SL.cur[0].gte(10), 'unstuck'); console.log('unstick ok');

// Save -> load roundtrip keeps 1e500-scale values exactly
const SV = G.newState(); SV.cur[3] = D('1.2345e500'); SV.units[2][5] = D('1e500'); SV.land = D('7.5e500'); SV.intelEarned = D('3e500');
SV.legacy = D(42); SV.legacyTotal = D(77); G.applyBreakthrough(SV, { kind: 'all', mult: 1.5, name: 'x', desc: 'x' });
const json = G.serialize(SV); assert.ok(json.includes('"1.2345e+500"'), 'Decimals saved as strings');
const LD = G.load(JSON.parse(json));
assert.ok(LD.cur[3] instanceof Decimal); eq(LD.cur[3], '1.2345e500'); eq(LD.units[2][5], '1e500'); eq(LD.land, '7.5e500'); eq(LD.intelEarned, '3e500');
eq(LD.legacy, 42); eq(LD.legacyTotal, 77); eq(LD.bonus.all, 1.5); eq(LD.cur[0], 35);
G.tick(LD, 1); assert.ok(LD.cur[3].gte('1.2345e500') && finite(LD.cur[3]));
assert.equal(G.load(JSON.parse(G.serialize(LD))).cur[3].toString(), LD.cur[3].toString(), 'stable across saves');
// Old numeric saves migrate: numbers -> Decimal, null -> 0, linear Legacy -> same multiplier on the new curve
const old = { cur: [500, null, 3, 0, 0, 0, 0, 0], land: 12.5, units: Array.from({ length: 8 }, () => [2, 0, 0]), seen: Array.from({ length: 8 }, () => [true, false, false]),
  prod: Array.from({ length: 8 }, () => [1, 0, 0]), office: 2, expansion: 1, found: [], research: 0, intelEarned: null, legacy: 4, legacyTotal: 10, prestiges: 2,
  bonus: { unit: Array.from({ length: 8 }, () => [2, 1, 1]), tab: Array(8).fill(1), land: 1, all: 1 }, starved: Array(8).fill(false), t: Date.now(), rebalanced1: true };
const OM = G.load(JSON.parse(JSON.stringify(old)));
assert.ok([OM.land, OM.intelEarned, OM.legacy, OM.legacyTotal, ...OM.cur, ...OM.units.flat(), ...OM.bonus.unit.flat()].every(x => x instanceof Decimal), 'all Decimal');
eq(OM.cur[1], 0); eq(OM.cur[0], 500); eq(OM.intelEarned, 0); assert.equal(OM.units[0].length, G.TIERS); eq(OM.units[0][11], 0); eq(OM.bonus.unit[0][0], 2);
assert.ok(Math.abs(G.prestigeMult(OM).toNumber() / 2 - 1) < 0.05, 'old x2 legacy multiplier preserved'); assert.ok(OM.legacy.lte(OM.legacyTotal));
G.tick(OM, 1); assert.ok(OM.cur[0].gt(500));
// Runaway Legacy saves (pre-rebalance) still end up playable
const huge = { ...JSON.parse(JSON.stringify(old)), legacy: 1e300, legacyTotal: 1e300, rebalanced1: undefined, tree: { compound: 300, head: 1, m_money: 200 } };
const HU = G.load(huge); const hm = G.prestigeMult(HU);
assert.ok(hm.gt(100) && hm.lt(1e5), 'strong but sane multiplier: ' + hm); assert.equal(HU.tree.compound, undefined); eq(HU.cur[0], 1e4);
assert.ok(HU.legacy.lt(1e4)); for (let n = 0; n < 60; n++) G.tick(HU, 1); assert.ok(HU.cur[0].gt(1e4) && HU.cur[0].lt(1e12), 'playable, not instantly maxed');
assert.ok(G.load(null).cur[0].eq(35)); assert.ok(G.load({ junk: 1 }).cur[0].eq(35));
console.log('save/load ok');

// Land: buy max for Land Office / Expansion buys several geometric levels at once
const LB = NS(); LB.cur[0] = D(300 + 1200 + 4800 + 100);
assert.equal(G.officeMax(LB), 3); assert.equal(G.buyMaxOffice(LB), 3); assert.equal(LB.office, 3); eq(LB.cur[0], 100); assert.equal(G.buyMaxOffice(LB), 0);
LB.cur[0] = D(1e4 + 24500 + 60025 + 5); assert.equal(G.expansionMax(LB), 3); assert.equal(G.buyMaxExpansion(LB), 3); assert.equal(LB.expansion, 3); eq(LB.cur[0], 5);
LB.cur[0] = G.officeCost(LB); assert.equal(G.buyMaxOffice(LB), 1, 'exactly one affordable');
LB.cur[0] = D('1e500'); const nOff = G.buyMaxOffice(LB); assert.ok(nOff > 500, 'many levels: ' + nOff); assert.ok(LB.cur[0].lt(G.officeCost(LB)) && LB.cur[0].gte(0));
assert.ok(finite(G.landRate(LB)) && G.landRate(LB).gt(500));
console.log('land buy-max ok', nOff);

{ const LG = G.load ? G.newState() : G.newState(); LG.seen.forEach(a => a.fill(true)); LG.cur[2] = new (LG.cur[2].constructor)(1e6); const before = G.ratio(LG, 2); G.buyAllUpgrades(LG, 2); assert.ok(G.ratio(LG, 2) < before, 'buy-all buys logistics'); console.log('buyall logistics ok'); }

{ const P = G.newState(); P.seen.forEach(a => a.fill(true)); P.power = 600; assert.ok(G.useAbility(P, 'overclock')); assert.ok(!G.useAbility(P, 'overclock'), 'cooldown'); for (let n = 0; n < 301; n++) G.tick(P, 1); P.power = 600; assert.ok(G.useAbility(P, 'overclock'));
  const U = G.newState(); U.tree = { autoUp: 1 }; U.units[0][0] = U.units[0][0].constructor.fromNumber ? U.units[0][0].add(1e4) : 1e4; for (let n = 0; n < 6; n++) G.tick(U, 1); assert.ok(U.prod[0][0] > 0, 'auto-upgrade'); console.log('cooldown+autoup ok'); }

{ const M = G.newState(); M.units[0][0] = M.units[0][0].add(1e9); assert.ok(G.buyMaxProd(M, 0, 0) >= 3); const L2 = G.newState(); L2.tree = { autoUp: 1 }; L2.cur[0] = L2.cur[0].add(1e9); for (let n = 0; n < 6; n++) G.tick(L2, 1); assert.ok(L2.office > 0, 'auto land'); console.log('maxprod+autoland ok'); }
