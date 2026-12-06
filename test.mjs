import * as G from './src/game.js'; import assert from 'node:assert';
const { Decimal, D, ENERGY: E, DIRT, ORE, SI, COMP, AI, SPACE } = G;
const NS = () => ({ ...G.newState(), noAch: true });
// Decimal compare with a relative tolerance (float error from mantissa/exponent math)
const close = (a, b, tol = 1e-9) => { a = D(a); b = D(b); return b.eq(0) ? a.abs().lte(tol) : Math.abs(a.div(b).toNumber() - 1) <= tol; };
const eq = (a, b, msg = '') => assert.ok(close(a, b), `${msg} expected ${D(b)} got ${D(a)}`);
const finite = v => v instanceof Decimal && isFinite(v.mantissa) && isFinite(v.exponent);
const allOk = s => [...s.cur, ...s.earned, ...s.units.flat()].every(v => finite(v) && v.gte(0));

// ---- cost growth + geometric bulk buy ----
let s = NS();
eq(s.cur[E], 10); eq(G.unitCost(s, E, 0), 4);
assert.equal(G.costR(0), 1.07); assert.equal(G.costR(1), 1.08); assert.equal(G.costR(11), 1.15); assert.equal(G.costR(8), 1.15);
assert.equal(G.buy(s, E, 0), 1); eq(s.cur[E], 6); eq(G.unitCost(s, E, 0), 4 * 1.07); assert.equal(s.bought[E][0], 1);
eq(G.costN(s, E, 0, 10), 4 * 1.07 * (1.07 ** 10 - 1) / 0.07, 'geometric sum');
s.cur[E] = G.costN(s, E, 0, 37); assert.equal(G.maxAfford(s, E, 0), 37); assert.equal(G.buy(s, E, 0, Infinity), 37); assert.ok(s.cur[E].lt(1e-6));
s.cur[E] = G.costN(s, E, 0, 10).mul(1.0001); assert.equal(G.buy(s, E, 0, 10), 10); eq(s.units[E][0], 48); assert.equal(G.buy(s, E, 0, 10), 0, 'cannot afford 10 more');
s.cur[E] = D('1e500'); const nBig = G.buy(s, E, 0, Infinity); assert.ok(nBig > 15000, 'buy max at 1e500: ' + nBig);
assert.ok(s.cur[E].gte(0) && s.cur[E].lt(G.unitCost(s, E, 0)), 'leftover < next price');
const cq = NS(); cq.cur[E] = D(1e9); assert.equal(G.buy(cq, E, 0, 25), 25); assert.equal(G.buy(cq, E, 0, '3'), 3); assert.equal(G.buy(cq, E, 0, -5), 0); assert.equal(G.buy(cq, E, 0, NaN), 0);
console.log('cost ok', nBig);

// ---- tabs unlock by ⚡/s; energy tiers unlock via other tabs ----
const U = NS();
assert.ok(G.tabUnlocked(U, E)); assert.ok(!G.tabUnlocked(U, DIRT));
U.units[E][0] = D(G.TAB_AT[DIRT]); assert.ok(G.energyRate(U).gte(G.TAB_AT[DIRT])); assert.ok(G.tabUnlocked(U, DIRT)); assert.ok(!G.tabUnlocked(U, ORE));
U.units[E][0] = D(0); assert.ok(G.tabUnlocked(U, DIRT), 'tab unlocks are sticky');
U.cur[E] = D(1e12); U.units[E][1] = D(1);
assert.ok(G.unitVisible(U, E, 2), 'Coal Plant card shows'); assert.ok(!G.canBuy(U, E, 2), 'but is locked'); assert.equal(G.buy(U, E, 2), 0);
assert.deepEqual(G.unitReq(E, 2), { i: DIRT, k: 0, n: 50 });
U.units[DIRT][0] = D(49); assert.ok(!G.canBuy(U, E, 2)); U.units[DIRT][0] = D(50); assert.ok(G.canBuy(U, E, 2)); assert.equal(G.buy(U, E, 2), 1);
assert.deepEqual(G.unitReq(E, 6), { i: ORE, k: 1, n: 25 }); assert.equal(G.unitReq(E, 7).i, SI); assert.equal(G.unitReq(E, 8).i, COMP); assert.equal(G.unitReq(E, 9).i, AI); assert.equal(G.unitReq(E, 10).i, SPACE);
assert.deepEqual(G.unitReq(DIRT, 8), { tab: AI }); assert.deepEqual(G.unitReq(ORE, 11), { tab: SPACE }); assert.equal(G.unitReq(SPACE, 11), null); assert.deepEqual(G.unitReq(AI, 10), { tab: SPACE }); assert.equal(G.unitReq(AI, 8), null);
U.seen[DIRT][8] = true; assert.ok(!G.canBuy(U, DIRT, 8), 'Crust Drills need Intelligence'); U.tabSeen[AI] = true; assert.ok(G.canBuy(U, DIRT, 8));
const SP = NS(); assert.ok(!G.tabUnlocked(SP, SPACE)); SP.earned[AI] = D(G.SPACE_INTEL); assert.ok(G.tabUnlocked(SP, SPACE), 'space from Intelligence');
const SP2 = NS(); SP2.found.push('space'); assert.ok(G.tabUnlocked(SP2, SPACE), 'space from research');
console.log('unlock ok');

// ---- timed production + speed milestones ----
const T = NS(); T.cur[E] = D(0); T.units[E][0] = D(1);
G.tick(T, 0.5); eq(T.cur[E], 0); assert.ok(Math.abs(T.prog[E][0] - 0.5) < 1e-9, 'half a cycle');
G.tick(T, 0.5); eq(T.cur[E], 1, 'one cycle -> 1 ⚡');
T.units[E][1] = D(2); G.tick(T, 2.9); eq(T.units[E][0], 1, 'Water Wheel not done (3s cycle)'); G.tick(T, 0.1); eq(T.units[E][0], 3, 'wheel builds 1 campfire each');
assert.equal(G.cycleTime(T, E, 1), 3);
T.units[E][1] = D(24); assert.equal(G.speedLevel(T, E, 1), 0); T.units[E][1] = D(25); assert.equal(G.speedLevel(T, E, 1), 1); assert.equal(G.cycleTime(T, E, 1), 1.5);
T.units[E][1] = D(249); assert.equal(G.speedLevel(T, E, 1), 1); T.units[E][1] = D(250); assert.equal(G.speedLevel(T, E, 1), 2);
T.units[E][1] = D(25000); assert.equal(G.speedLevel(T, E, 1), 4); assert.equal(G.nextMilestone(T, E, 1), 250000); assert.equal(G.cycleTime(T, E, 1), 3 / 16);
T.units[E][1] = D(0); T.units[E][0] = D(0); T.units[E][2] = D(0); assert.ok(!G.speedLevel(NS(), E, 0));
T.units[E][1] = D(10); T.prog[E][1] = 0; const c0 = T.units[E][0]; G.tick(T, 3); eq(T.units[E][0].sub(c0), 10, '1 cycle of 10 wheels in 3s (no milestone under 25)');
T.tree = { speed20: 1 }; T.units[E][1] = D(20); assert.equal(G.speedLevel(T, E, 1), 1, 'tree: every 20'); T.units[E][1] = D(200); assert.equal(G.speedLevel(T, E, 1), 2);
const R1 = NS(); R1.units[E][0] = D(25); R1.bought[E][0] = 25; eq(G.energyRate(R1), 50, 'milestone doubles rate');
const big = NS(); big.units[E][0] = D(1e6); big.bought[E][0] = 1; G.tick(big, 1); assert.ok(big.cur[E].gt(10000) && finite(big.cur[E]), 'fast cycles produce many per tick');
console.log('cycles ok');

// ---- resources feed Energy: milestones + Energy upgrades ----
const F = NS(); F.units[E][0] = D(1); eq(G.energyRate(F), 1);
F.earned[DIRT] = D(999); eq(G.energyMult(F), 1); F.earned[DIRT] = D(1e3); eq(G.energyMult(F), 1.5, 'Biofuel'); eq(G.energyRate(F), 1.5);
F.earned[SI] = D(1e6); eq(G.genMult(F, 7), 3, 'Solar x3'); eq(G.unitMult(F, E, 7).div(G.unitMult(F, E, 6)), 3);
const base = G.unitCost(F, E, 0); F.earned[COMP] = D(1e3); eq(G.unitCost(F, E, 0), base.mul(0.9), 'Compute: costs -10%'); eq(G.costMult(F), 0.9);
F.earned[AI] = D(1e3); eq(G.energyMult(F), 1.5 * 1.5 * 10, 'Intelligence ⚡x10 (with Biofuel + PV Cells)');
F.tabSeen[DIRT] = true; eq(G.eupCost(F, DIRT), 5); F.cur[DIRT] = D(5004);
assert.ok(G.buyEup(F, DIRT)); eq(F.cur[DIRT], 4999); eq(G.eupCost(F, DIRT), 5000); eq(G.energyMult(F), 45, 'eup x2');
assert.ok(!G.buyEup(F, DIRT), 'cannot afford 5000'); F.cur[DIRT] = D(5000); assert.ok(G.buyEup(F, DIRT)); eq(G.eupCost(F, DIRT), 5e6); eq(G.eupMult(F), 4);
assert.ok(!G.buyEup(F, ORE), 'locked tab'); assert.ok(!G.buyEup(F, E), 'no energy upgrade on Energy');
console.log('feedback ok');

// ---- research ----
const RS = NS(); RS.tabSeen.fill(true); RS.found = [];
for (let n = 0; n < 30; n++) { RS.cur[AI] = G.researchCost(RS); const b = G.research(RS); assert.ok(b && b.desc, 'roll ' + n); }
assert.equal(RS.research, 30); eq(G.researchCost(RS), 1e3 * 3 ** 30); assert.ok(RS.found.includes('space'), 'space shows up eventually');
const BU = NS(); G.applyBreakthrough(BU, { kind: 'unit', i: DIRT, k: 0, mult: 3, name: 'x', desc: 'x' }); eq(G.unitMult(BU, DIRT, 0), 3); assert.equal(G.breakthroughsFor(BU, DIRT).length, 1);
G.applyBreakthrough(BU, { kind: 'energy', mult: 2, name: 'x', desc: 'x' }); eq(G.energyMult(BU), 2); G.applyBreakthrough(BU, { kind: 'all', mult: 1.5, name: 'x', desc: 'x' }); eq(G.unitMult(BU, ORE, 3), 1.5);
assert.equal(G.research(NS()), null, 'no research before Intelligence');
console.log('research ok');

// ---- abilities + power ----
const W = NS(); W.tabSeen.fill(true); W.cur[COMP] = D(1e9); G.tick(W, 10); assert.ok(Math.abs(W.power - 18) < 1e-6);
W.power = 100; W.units[E][0] = D(10); W.cur[E] = D(0); assert.ok(G.useAbility(W, 'overclock')); eq(W.cur[E], 3000, 'overclock = 5 min'); assert.ok(!G.useAbility(W, 'overclock'), 'cooldown');
W.power = 100; const e0 = G.energyRate(W); assert.ok(G.useAbility(W, 'surge')); eq(G.energyRate(W), e0.mul(5)); G.tick(W, 121); eq(G.energyRate(W), e0);
W.power = 100; W.units[AI][0] = D(1); const f0 = G.ratePerSec(W, AI, 0); G.useAbility(W, 'fork'); eq(G.ratePerSec(W, AI, 0), f0.mul(3));
W.power = 600; for (let n = 0; n < 301; n++) G.tick(W, 1); assert.ok(G.useAbility(W, 'overclock'), 'cooldown over');
console.log('abilities ok');

// ---- achievements ----
const A = G.newState(); G.buy(A, E, 0); G.tick(A, 0); assert.ok(A.ach.campfire); assert.ok(A.toasts.includes('campfire')); eq(G.achMult(A), 1.02);
console.log('achievements ok');

// ---- prestige + Legacy tree ----
const P = NS(); assert.equal(G.prestige(P), false);
P.earned[AI] = D(8e4); P.units[E][0] = D(99); P.ach = { campfire: 1 }; P.tree = { compound: 1 }; eq(G.prestigeGain(P), 9); assert.ok(G.prestige(P));
eq(P.legacy, 9); eq(P.legacyTotal, 9); assert.equal(P.prestiges, 1); eq(P.units[E][0], 0); eq(P.cur[E], 10); assert.ok(P.ach.campfire); assert.equal(P.tree.compound, 1);
P.units[E][0] = D(1); eq(G.energyRate(P), 1.05 ** 9 * 2 * 1.02);
assert.ok(G.buyTree(P, 'head')); eq(P.cur[E], 1000, 'head start: 1000 ⚡'); eq(P.legacy, 7);
P.earned[AI] = D(8e4); G.prestige(P); eq(P.cur[E], 1000, 'head start every run'); eq(P.legacyTotal, 18);
P.legacy = D(6); assert.ok(G.buyTree(P, 'seed')); eq(P.cur[E], 1e4);
const LM = L => { const x = G.newState(); x.legacyTotal = D(L); return G.prestigeMult(x); };
eq(LM(10), 1.05 ** 10); eq(LM(100), 1.05 ** 100); assert.ok(LM(1e3).gt(LM(100)) && LM(1e3).lt(1e8) && LM(1e6).lt(1e22), 'soft-capped');
assert.ok(G.prestigeGain({ earned: [0, 0, 0, 0, 0, 0, D('1e1000')] }).lt(1e5), 'gain is logarithmic');
const TT = G.newState(); TT.legacy = D(1e6); assert.ok(G.buyAllTree(TT) > 20); assert.ok(TT.legacy.gte(0)); assert.ok(G.treeMult(TT, 0).gt(100));
assert.ok(G.TREE.filter(t => t.max === Infinity).length >= 10, 'endless nodes'); assert.ok(G.TREE.some(t => t.id === 'speed20'));
for (const gone of ['auto', 'autoInf', 'autoUp', 'land', 'terra', 'logi', 'm_money']) assert.ok(!G.TREE.some(t => t.id === gone), 'removed ' + gone);
console.log('prestige ok');

// ---- save / load ----
const SV = G.newState(); SV.cur[3] = D('1.2345e500'); SV.units[2][5] = D('1e500'); SV.earned[AI] = D('3e500'); SV.bought[E][0] = 123; SV.eup[DIRT] = 4;
SV.legacy = D(42); SV.legacyTotal = D(77); SV.tabSeen[DIRT] = true; G.applyBreakthrough(SV, { kind: 'energy', mult: 2, name: 'x', desc: 'x' });
const json = G.serialize(SV); assert.ok(json.includes('"1.2345e+500"'), 'Decimals saved as strings');
const LD = G.load(JSON.parse(json));
assert.ok(LD.cur[3] instanceof Decimal); eq(LD.cur[3], '1.2345e500'); eq(LD.units[2][5], '1e500'); eq(LD.earned[AI], '3e500');
assert.equal(LD.bought[E][0], 123); assert.equal(LD.eup[DIRT], 4); eq(LD.legacy, 42); eq(LD.legacyTotal, 77); eq(LD.bonus.energy, 2); assert.ok(LD.tabSeen[DIRT]);
G.tick(LD, 1); assert.ok(allOk(LD)); assert.equal(G.load(JSON.parse(G.serialize(LD))).cur[3].toString(), LD.cur[3].toString(), 'stable across saves');
assert.ok(G.load(null).cur[E].eq(10)); assert.ok(G.load({ junk: 1 }).cur[E].eq(10)); { const J = G.load({ v: 9, cur: 'x', units: 5 }); assert.ok(J.cur[E].gte(G.unitCost(J, E, 0)), 'junk save still playable'); }
const JK = G.load({ v: 9, cur: [-5, null, 'abc'], bought: [[-3, 1.5]], prog: [[7]], legacy: -1 }); assert.ok(allOk(JK)); assert.equal(JK.bought[0][0], 0); assert.equal(JK.bought[0][1], 1); assert.ok(JK.prog[0][0] < 1);
// old Money/Land save: only achievements, legacy, legacyTotal, prestiges, tree carry over
const old = { cur: [500, 3, 0, 0, 0, 0, 0, 0], land: 12.5, units: [[2, 0, 0]], office: 2, legacy: '4', legacyTotal: '10', prestiges: 2,
  ach: { first_worker: 1, dirt: 2, prestige: 3 }, tree: { head: 1, auto: 1, autoInf: 1, m_money: 3, m_dirt: 2, compound: 1, bogus: 9 } };
const OM = G.migrate(JSON.parse(JSON.stringify(old)));
eq(OM.legacy, 4); eq(OM.legacyTotal, 10); assert.equal(OM.prestiges, 2); assert.deepEqual(Object.keys(OM.ach).sort(), ['dirt', 'prestige']);
assert.deepEqual(OM.tree, { head: 1, m_dirt: 2, compound: 1 }); eq(OM.cur[E], 1000, 'head start applied'); assert.equal(OM.land, undefined); eq(OM.units[E][0], 0);
assert.ok(G.migrate(null).cur[E].eq(10));
console.log('save/load ok');

// ---- bot playthrough: greedy cheapest-first buyer, Energy upgrades, research ----
function botStep(b) {
  for (let i = 1; i < G.NT; i++) while (G.buyEup(b, i));
  G.research(b);
  for (let n = 0; n < 300; n++) { let best = null;
    for (let i = 0; i < G.NT; i++) for (let k = 0; k < G.TIERS; k++) if (G.canBuy(b, i, k)) { const c = G.unitCost(b, i, k); if (!best || c.lt(best.c)) best = { i, k, c }; }
    if (!best || best.c.gt(b.cur[E])) break; G.buy(b, best.i, best.k, 1); }
}
const B = NS(); let t = 0; const ms = {}; const w0 = Date.now();
while (t < 4 * 3600 && !G.tabUnlocked(B, AI)) {
  botStep(B); G.tick(B, 2); t += 2;
  G.TABS.forEach((tb, i) => { if (G.tabUnlocked(B, i) && ms[tb.cur] == null) ms[tb.cur] = t; });
  G.TABS[E].units.forEach((u, k) => { if (B.units[E][k].gt(0) && ms[u] == null) ms[u] = t; });
  assert.ok(allOk(B), 'never negative/NaN at t=' + t);
}
const mm = x => `${Math.floor(x / 60)}m${String(x % 60).padStart(2, '0')}s`;
console.log('bot timings:', Object.entries(ms).sort((a, b) => a[1] - b[1]).map(([k, v]) => `${k} ${mm(v)}`).join(', '));
assert.ok(G.tabUnlocked(B, AI), 'bot reaches Intelligence'); assert.ok(t <= 2 * 3600, 'within 2h simulated: ' + mm(t));
assert.ok(ms.Dirt < ms.Ore && ms.Ore < ms.Silicon && ms.Silicon < ms.Chips && ms.Chips < ms.Compute && ms.Compute < ms.Intelligence, 'tabs in order');
assert.ok(ms.Dirt >= 10 && ms.Ore >= 60, 'not instant');
console.log(`bot reached Intelligence at ${mm(t)} (${Date.now() - w0}ms wall), ⚡/s ${G.energyRate(B).toExponential(2)}`);

// ---- long play: keep going 1.5 more hours incl. prestige; nothing NaN/negative; values past 1e308 stay finite ----
for (let n = 0; n < 2700; n++) { botStep(B); G.tick(B, 2); if (n % 50 === 0) assert.ok(allOk(B), 'long play ' + n); }
assert.ok(allOk(B) && B.power >= 0 && B.prog.flat().every(p => p >= 0 && p < 1));
const gain = G.prestigeGain(B); console.log('after 1.5 more hours: ⚡/s', G.energyRate(B).toExponential(2), 'research', B.research, 'prestige gain', gain.toString());
assert.ok(gain.gte(1)); assert.ok(G.prestige(B)); assert.ok(allOk(B)); for (let n = 0; n < 300; n++) { botStep(B); G.tick(B, 2); } assert.ok(allOk(B));
const HI = NS(); HI.tabSeen.fill(true); HI.units = HI.units.map(r => r.map(() => D('1e400'))); HI.bought = HI.bought.map(r => r.map(() => 5000)); HI.cur[E] = D('1e300');
for (let n = 0; n < 50; n++) G.tick(HI, 1); assert.ok(allOk(HI) && HI.cur[E].gt('1e400') && HI.units[E][0].gt('1e400'), 'past 1e308, still finite'); G.catchUp(HI, HI.t + 3600e3); assert.ok(allOk(HI));
console.log('long play ok', HI.cur[E].toString());

// ---- offline catch-up ----
const O = NS(); O.units[E][0] = D(1); O.cur[E] = D(0); O.t = Date.now() - 100e3; G.catchUp(O); assert.ok(close(O.cur[E], 100, 0.02), 'offline 100s: ' + O.cur[E]);
O.t = Date.now() - 48 * 3600e3; const before = O.cur[E]; G.catchUp(O); eq(O.cur[E].sub(before), 8 * 3600, 'capped at 8h');
console.log('offline ok');

// ---- rewarded ads: boost timer + stacking cap, drone, offline x3, research freebie, global rate limit ----
const AB = NS(); AB.units[E][0] = D(10); const r0 = G.energyRate(AB);
assert.ok(G.addAdBoost(AB)); assert.equal(G.adBoostLeft(AB), 4 * 3600); eq(G.energyRate(AB), r0.mul(2), 'boost x2');
AB.units[DIRT][0] = D(1); AB.tabSeen[DIRT] = true; eq(G.unitMult(AB, DIRT, 0), 2, 'boost hits every tab');
assert.ok(G.addAdBoost(AB)); assert.ok(G.addAdBoost(AB)); assert.equal(G.adBoostLeft(AB), 12 * 3600, 'stacks to 12h');
assert.ok(!G.addAdBoost(AB), 'capped at 12h'); assert.equal(G.adBoostLeft(AB), 12 * 3600);
G.tick(AB, 3600); assert.equal(G.adBoostLeft(AB), 11 * 3600); assert.ok(G.addAdBoost(AB)); assert.equal(G.adBoostLeft(AB), 12 * 3600, 'tops up only to 12h');
const AT = NS(); AT.units[E][0] = D(1); AT.cur[E] = D(0); AT.adEnd = 2.5; G.tick(AT, 5); eq(AT.cur[E], 2 * 2 + 3, 'boost ends mid-tick: 2 boosted cycles + 3 normal');
assert.equal(G.adBoostLeft(AT), 0); eq(G.energyRate(AT), 1, 'expired');
const ST = G.load(JSON.parse(G.serialize(AB))); assert.equal(G.adBoostLeft(ST), 12 * 3600, 'boost saved'); eq(G.unitMult(ST, DIRT, 0), 2);
assert.equal(G.adBoostLeft(G.load({ ...JSON.parse(G.serialize(AB)), adEnd: 1e12 })), 12 * 3600, 'tampered save clamped to 12h');
const DR = NS(); DR.units[E][0] = D(1); assert.ok(G.droneReward(DR, 'free')); eq(G.energyRate(DR), 2); G.tick(DR, 61); eq(G.energyRate(DR), 1, 'free drone: 1 min');
G.droneReward(DR, 'ad'); eq(G.energyRate(DR), 5); G.droneReward(DR, 'free'); eq(G.energyRate(DR), 5, 'free does not downgrade'); assert.equal(G.droneLeft(DR), 600);
G.addAdBoost(DR); eq(G.energyRate(DR), 10, 'drone x boost stack'); assert.ok(!G.droneReward(DR, 'bogus'));
// offline: x3 total when watched; offline catch-up uses up the boost
const OF = NS(); OF.units[E][0] = D(1); OF.cur[E] = D(0); OF.t = Date.now() - 100e3; G.catchUp(OF); assert.equal(OF.offline, null, 'under 2 min: no offer');
OF.cur[E] = D(0); OF.t = Date.now() - 600e3; const res = G.catchUp(OF); assert.ok(OF.offline && Math.abs(OF.offline.sec - 600) < 2); eq(res.gain, 600, 'offline gain', 0.01);
const c1 = OF.cur[E]; eq(G.claimOffline(OF, true), res.gain.mul(2)); eq(OF.cur[E], c1.add(res.gain.mul(2)), 'collect x3 = +2x on top'); eq(OF.cur[E], 1800, 'x3 total', 0.01);
eq(G.claimOffline(OF, true), 0, 'cannot claim twice'); assert.ok(!G.serialize({ ...OF, offline: { sec: 1, gain: D(1) } }).includes('"offline"'), 'offer not saved');
const OF2 = NS(); OF2.units[E][0] = D(1); OF2.cur[E] = D(0); OF2.t = Date.now() - 600e3; G.catchUp(OF2); eq(G.claimOffline(OF2, false), 0); eq(OF2.cur[E], 600, 'plain collect', 0.01); assert.equal(OF2.offline, null);
const OB = NS(); OB.units[E][0] = D(1); OB.cur[E] = D(0); OB.adEnd = 1000; OB.t = Date.now() - 3000e3; G.catchUp(OB); eq(OB.cur[E], 1000 * 2 + 2000, 'offline respects remaining boost', 0.01); assert.equal(G.adBoostLeft(OB), 0);
// research freebie: needs Intelligence, once per 30 min (wall clock)
const FR = NS(); const t0 = 1e12; assert.equal(G.freeResearch(FR, t0), null, 'needs Intelligence tab'); FR.tabSeen.fill(true);
assert.ok(G.freeResearch(FR, t0)); assert.equal(FR.research, 1); eq(FR.cur[AI], 0, 'free = no Intelligence spent');
assert.equal(G.freeResearch(FR, t0 + 29 * 60e3), null, 'cooldown'); assert.equal(G.freeResearchLeft(FR, t0 + 29 * 60e3), 60e3);
assert.ok(G.freeResearch(FR, t0 + 30 * 60e3)); assert.equal(FR.research, 2); assert.equal(G.freeResearchLeft(FR, t0 - 1e9), 30 * 60e3, 'clock moved back: capped');
// global rate limit: 1 ad per 60s
const RL = NS(); assert.ok(G.adReady(RL, t0)); assert.ok(G.markAd(RL, t0)); assert.ok(!G.adReady(RL, t0 + 59e3)); assert.ok(!G.markAd(RL, t0 + 59e3));
assert.equal(G.adCooldown(RL, t0 + 30e3), 30e3); assert.ok(G.markAd(RL, t0 + 60e3)); assert.equal(G.adCooldown(RL, t0 - 1e9), 60e3, 'clock moved back: capped');
assert.equal(G.load(JSON.parse(G.serialize(RL))).lastAd, t0 + 60e3, 'rate limit survives reload');
// prestige keeps ad rewards + limits
const PA = NS(); PA.earned[AI] = D(1e5); PA.clock = 50; G.addAdBoost(PA); G.markAd(PA, t0); PA.freeResearchAt = t0; assert.ok(G.prestige(PA));
assert.equal(G.adBoostLeft(PA), 4 * 3600); assert.equal(PA.lastAd, t0); assert.equal(PA.freeResearchAt, t0);
console.log('ads ok');

const { summarize } = await import('./server.mjs');
const L = [
  { ts: '2026-12-05T01:00:00Z', pid: 'a', sid: 's1', type: 'hb', sec: 30 }, { ts: '2026-12-05T01:01:00Z', pid: 'a', sid: 's1', type: 'hb', sec: 30 },
  { ts: '2026-12-06T01:00:00Z', pid: 'a', sid: 's2', type: 'tab', tab: 4 }, { ts: '2026-12-05T01:00:00Z', pid: 'b', sid: 's3', type: 'hb', sec: 30 },
].map(x => JSON.stringify(x));
const S = summarize(L); assert.equal(S.players, 2); assert.equal(S.sessions, 3); assert.equal(S.returned_another_day, 1); assert.equal(S.furthest_tab.Chips, 1); assert.equal(S.avg_minutes_per_player, 0.8);
const AL = [['ad_offer', 'boost'], ['ad_offer', 'boost'], ['ad_start', 'boost'], ['ad_complete', 'boost'], ['ad_start', 'boost'], ['ad_skip', 'boost'],
  ['ad_offer', 'drone'], ['ad_start', 'drone'], ['ad_complete', 'drone'], ['ad_offer', 'offline']]
  .map(([type, pl]) => JSON.stringify({ ts: '2026-12-06T01:00:00Z', pid: 'a', sid: 's1', type, pl }));
const SA = summarize([...L, ...AL]).ads;
assert.deepEqual(SA.boost, { offers: 2, starts: 2, completes: 1, skips: 1, completion_rate: 0.5, est_revenue_usd_at_10_ecpm: 0.01 });
assert.equal(SA.drone.completion_rate, 1); assert.equal(SA.offline.starts, 0); assert.equal(SA.offline.completion_rate, 0);
assert.deepEqual(SA.total, { offers: 4, starts: 3, completes: 2, skips: 1, completion_rate: 0.667, est_revenue_usd_at_10_ecpm: 0.02 });
assert.deepEqual(summarize(L).ads, {}); assert.equal(summarize([JSON.stringify({ ts: '2026-12-06T01:00:00Z', pid: 'z', sid: 'q', type: 'tab', tab: 0 })]).furthest_tab.Energy, 1, 'tab 0 = Energy');
console.log('metrics ok');
console.log('ALL TESTS PASSED');
{ const W = G.newState(); W.units[0][1] = G.D(0.6); W.units[0][0] = G.D(0); W.prog[0][1] = 0; G.tick(W, 10); assert.ok(W.units[0][0].eq(0), 'fractional unit produces nothing'); console.log('whole units ok'); }
