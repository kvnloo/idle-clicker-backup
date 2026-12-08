const T0 = performance.now();
import * as G from './src/game.js'; import assert from 'node:assert';
const { Decimal, D, ENERGY: E, DIRT, ORE, SI, COMP, AI, SPACE } = G;
const NS = () => ({ ...G.newState(), noAch: true, cards: {}, allAuto: true }); // allAuto: production math tests skip manual tapping // no starter card: keeps arithmetic tests free of auto-buy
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
assert.ok(!G.canUnlock(U, ORE), 'Ore needs Dirt first'); U.cur[E] = G.unlockCost(U, DIRT).sub(1); assert.equal(G.unlockTab(U, DIRT), null);
U.cur[E] = G.unlockCost(U, DIRT); const up = G.unlockTab(U, DIRT); assert.equal(up.length, 1); assert.equal(up[0].id, G.FIRST_CARD, 'very first card is Prometheus'); eq(U.cur[E], 0);
assert.ok(G.tabUnlocked(U, DIRT)); assert.ok(!G.tabUnlocked(U, ORE)); assert.ok(G.cardLevel(U, G.FIRST_CARD) >= 1);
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
T.units[E][1] = D(24); assert.equal(G.tierLevel(T, E, 1), 0); T.units[E][1] = D(25); assert.equal(G.tierLevel(T, E, 1), 1, 'produced units count');
T.units[E][1] = D(49); assert.equal(G.tierLevel(T, E, 1), 1); T.units[E][1] = D(50); assert.equal(G.tierLevel(T, E, 1), 2); eq(G.nextMilestone(T, E, 1), 100);
T.units[E][1] = D(75); assert.ok(Math.abs(G.tierProgress(T, E, 1) - Math.log2(1.5)) < 1e-9, 'ring fill');
assert.equal(G.speedLevel(T, E, 1), 0, 'tiers no longer give speed'); assert.equal(G.cycleTime(T, E, 1), 3);
T.units[E][1] = D(0);
{ const X = NS(); X.units[E][3] = D(100); G.tick(X, 0); eq(X.xp || 0, 0, 'XP waits to be claimed'); assert.equal(G.pendingXP(X, E, 3), 3); assert.equal(G.claimXP(X, E, 3), 3, 'stacked tiers claim at once'); eq(X.xp, 3); assert.equal(G.readyPulls(X), 1, 'pull waits to be opened'); assert.equal(G.openPulls(X).length, 3, 'each XP level = 3 cards'); eq(X.xp, 1, '3 XP minus 2 for the first pull'); assert.equal(X.pullsTotal, 1); assert.equal(G.pullCost(X), 3); assert.equal(G.pendingXP(X, E, 3), 0);
  assert.ok(X.cards[G.FIRST_CARD] >= 1, 'first pull is the Campfire card'); assert.equal(G.CARD[G.FIRST_CARD].who, 'Prometheus'); assert.equal(G.CARD[G.cardId(E, 1)].who, 'Vitruvius'); assert.equal(new Set(G.CARDS.filter(c => c.rarity === 'common').map(c => c.who)).size, 96, '96 distinct people');
  G.tick(X, 0); assert.equal(G.claimAllXP(X), 0, 'tiers pay once per run');
  { const M = NS(); M.cards = { [G.FIRST_CARD]: 1e6 }; assert.equal(G.cardLevel(M, G.FIRST_CARD), G.MAX_CARD_LEVEL); assert.ok(!G.cardPool(M).common.some(c => c.id === G.FIRST_CARD), 'maxed card leaves the pool'); assert.equal(G.adPack(M).length, 0, 'empty pool: nothing to pull');
    M.units[E][1] = D(1); G.unitVisible(M, E, 2); M.units[E][1] = D(1); assert.ok(G.adPack(M).length >= 1); }
  X.cards = { [G.cardId(E, 3)]: 3 }; assert.equal(G.cardLevel(X, G.cardId(E, 3)), 2); assert.equal(G.speedLevel(X, E, 3), 1); assert.equal(G.cycleTime(X, E, 3), 10);
  assert.equal(G.levelOf(0), 0); assert.equal(G.levelOf(1), 1); assert.equal(G.levelOf(5), 2); assert.equal(G.levelOf(6), 3);
  X.cards['l2'] = 1; eq(G.chainIn(X, 2), 1.6, 'logistics cuts Dirt per Ore');
  X.earned[AI] = D(1e5); const keep = { ...X.cards }; G.prestige(X); assert.deepEqual(X.cards, keep, 'cards survive Singularity');
  const A = { ...G.newState(), noAch: true }; assert.deepEqual(A.cards, {}, 'no starter card'); A.units[E][0] = D(1); A.cur[E] = D(0);
  G.tick(A, 2); eq(A.cur[E], 0, 'no card = no production until tapped'); assert.ok(!G.isAuto(A, E, 0));
  assert.ok(G.startCycle(A, E, 0)); G.tick(A, 5); eq(A.cur[E], 1, 'a tap runs exactly one cycle'); assert.ok(!G.isRunning(A, E, 0));
  A.cards[G.FIRST_CARD] = 1; assert.ok(G.isAuto(A, E, 0)); assert.ok(!G.startCycle(A, E, 0)); G.tick(A, 3); eq(A.cur[E], 4, 'card = runs on its own');
  A.cards[G.FIRST_CARD] = 3; G.tick(A, 1); eq(A.cur[E], 6, 'Lv2 = x2 speed');
  console.log('cards ok'); }
const R1 = NS(); R1.units[E][0] = D(25); R1.cards[G.cardId(E, 0)] = 3; eq(G.energyRate(R1), 50, 'Lv2 card doubles rate');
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
assert.ok(!G.buyEup(F, DIRT), 'cannot afford 5000'); F.cur[DIRT] = D(5000); assert.ok(G.buyEup(F, DIRT)); eq(G.eupCost(F, DIRT), 5e12); eq(G.eupMult(F), 4);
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

// ---- tab powers ----
const { CHIP } = G;
// Dirt: Card pull — 1K x10 per pull, each buy pulls one card; no cost effect
{ const BW = NS(); BW.tabSeen[DIRT] = true; const c0 = G.unitCost(BW, E, 3);
  eq(G.powerCost(BW, 'brick'), 1e3); assert.ok(!G.buyPower(BW, 'brick'), 'needs Dirt');
  BW.cur[DIRT] = D(11e3); assert.ok(G.buyPower(BW, 'brick')); eq(BW.cur[DIRT], 1e4); assert.equal(Object.values(BW.cards).reduce((a, b) => a + b, 0), 1, 'pulled a card');
  eq(G.powerCost(BW, 'brick'), 1e4); assert.ok(G.buyPower(BW, 'brick')); assert.equal(Object.values(BW.cards).reduce((a, b) => a + b, 0), 2); eq(G.unitCost(BW, E, 3), c0, 'no cost effect'); }
const OT = NS(); OT.tabSeen[ORE] = true; assert.ok(!G.buyPower(OT, 'brick'), 'Dirt tab locked'); assert.ok(!G.buyPower(OT, 'bogus'));
// Ore: Steel Drill — costs 60s of Ore income (min 100), warps one tab 30 min (+10/level), 10 min cooldown
const DL = NS(); DL.tabSeen[DIRT] = DL.tabSeen[ORE] = true; DL.cur[E] = D(0); DL.units[DIRT][0] = D(2); DL.units[E][0] = D(1);
eq(G.drillCost(DL), 100, 'L0: 100 Ore'); DL.units[ORE][0] = D(10); eq(G.drillCost(DL), 100, 'income does not change cost'); DL.units[ORE][0] = D(0);
assert.ok(!G.useDrill(DL, DIRT), 'cannot afford'); DL.cur[ORE] = D(150);
assert.ok(G.useDrill(DL, DIRT)); eq(DL.cur[ORE], 50); eq(DL.cur[DIRT], 2 * 1800, '30 min of Dirt'); eq(DL.cur[E], 0, 'other tabs frozen'); assert.equal(DL.clock, 0, 'clock untouched');
assert.equal(G.cooldownLeft(DL, 'drill'), 600); DL.cur[ORE] = D(1e9); assert.ok(!G.useDrill(DL, DIRT), 'cooldown'); G.tick(DL, 600); assert.ok(G.useDrill(DL, E), 'off cooldown; any unlocked tab');
assert.ok(!G.useDrill(DL, SI), 'locked tab'); eq(G.powerCost(DL, 'drill'), 1e4); DL.cur[ORE] = D(1e4); assert.ok(G.buyPower(DL, 'drill')); assert.equal(G.drillSec(DL), 2400, '+10 min per level'); eq(G.drillCost(DL), 1000, 'use cost x10 per level');
// Silicon: Sensors — n-th costs 1K x 100^n, buys cheapest unit <= 10% ⚡ once per second, toggleable
const SN = NS(); SN.tabSeen[DIRT] = SN.tabSeen[ORE] = SN.tabSeen[SI] = true; eq(G.sensorCost(SN), 1e3);
assert.ok(!G.buySensor(SN, E), 'needs Silicon'); SN.cur[SI] = D(1e3 + 1e5); assert.ok(G.buySensor(SN, E)); eq(G.sensorCost(SN), 1e5); assert.ok(!G.buySensor(SN, E), 'owned');
assert.ok(G.buySensor(SN, DIRT)); eq(SN.cur[SI], 0); eq(G.sensorCost(SN), 1e7); assert.ok(!G.buySensor(SN, AI), 'locked tab');
SN.cur[E] = D(100); G.tick(SN, 0.5); assert.equal(SN.bought[E][0], 0, 'not a full second yet'); G.tick(SN, 0.5);
assert.equal(SN.bought[E][0], 1, 'bought 1 Campfire (4 <= 10% of 100)'); assert.equal(SN.bought[DIRT][0], 0, 'Digger (200) over 10% budget'); eq(SN.cur[E], 96);
SN.cur[E] = D(1e4); G.tick(SN, 3); assert.equal(SN.bought[DIRT][0], 3, 'one per second'); assert.ok(SN.cur[E].gte(1e4 * 0.9 ** 6 - 1), 'spends at most 10% per buy');
assert.ok(G.toggleSensor(SN, DIRT)); const nb = SN.bought[DIRT][0]; G.tick(SN, 5); assert.equal(SN.bought[DIRT][0], nb, 'toggled off'); assert.ok(!G.toggleSensor(SN, ORE), 'not owned');
// Chips: Microcontrollers — x10 per level, +2% lucky chance per level (cap 50%), output x(1 + 9p)
const MC = NS(); MC.tabSeen[CHIP] = true; MC.units[E][0] = D(10); const mr = G.energyRate(MC); eq(G.powerCost(MC, 'micro'), 1e3);
MC.cur[CHIP] = D(1e3); assert.ok(G.buyPower(MC, 'micro')); assert.equal(G.luckyChance(MC), 0.02); eq(G.energyRate(MC), mr.mul(1.18), '1 + 9 x 2%');
MC.pw.micro = 25; assert.equal(G.luckyChance(MC), 0.5); eq(G.unitMult(MC, ORE, 4), 5.5, 'cap 50% -> x5.5'); MC.cur[CHIP] = D('1e100'); assert.ok(!G.buyPower(MC, 'micro'), 'capped');
const MT = NS(); MT.units[E][0] = D(1); MT.cur[E] = D(0); MT.pw = { micro: 5 }; G.tick(MT, 10); eq(MT.cur[E], 10 * 1.9, 'tick uses expected value');
// Compute: Data Centers — x10 per level, Power cap and regen +25% per level
const DC = NS(); DC.tabSeen.fill(true); DC.cur[COMP] = D(1e9); const pr = G.powerRate(DC); assert.equal(G.powerCap(DC), 100); eq(G.powerCost(DC, 'dc'), 1e4);
assert.ok(G.buyPower(DC, 'dc')); DC.cur[COMP] = D(1e9); assert.equal(G.powerCap(DC), 125); assert.ok(Math.abs(G.powerRate(DC) - pr * 1.25) < 1e-9); eq(G.powerCost(DC, 'dc'), 1e5);
DC.pw.dc = 4; assert.equal(G.powerCap(DC), 200);
// save/load + Singularity reset
const PS = NS(); PS.pw = { brick: 3, drill: 2, micro: 99, dc: 1, bogus: 4 }; PS.sensor[DIRT] = true; PS.sensorOn[DIRT] = true; PS.sensorOn[ORE] = true; PS.cd = { drill: 123 }; PS.power = 120;
const PL = G.load(JSON.parse(G.serialize(PS)));
assert.deepEqual(PL.pw, { brick: 3, drill: 2, micro: 25, dc: 1 }, 'levels saved, clamped, junk dropped'); assert.ok(PL.sensor[DIRT] && PL.sensorOn[DIRT]); assert.ok(!PL.sensorOn[ORE], 'cannot run an unowned sensor');
assert.equal(G.cooldownLeft(PL, 'drill'), 123); assert.equal(PL.power, 120, 'power over base cap kept with Data Centers');
const OLDS = G.load({ v: 9, cur: [10] }); assert.deepEqual(OLDS.pw, {}); assert.equal(OLDS.sensor.length, G.NT); assert.ok(!OLDS.sensor.some(Boolean), 'pre-powers save loads');
PS.earned[AI] = D(1e5); assert.ok(G.prestige(PS)); assert.deepEqual(PS.pw, {}); assert.ok(!PS.sensor.some(Boolean), 'powers reset on Singularity');
console.log('powers ok');

// ---- achievements ----
const A = G.newState(); G.buy(A, E, 0); G.tick(A, 0); assert.ok(A.ach.campfire); assert.ok(A.toasts.includes('campfire')); eq(G.achMult(A), 1.02);
console.log('achievements ok');

// ---- prestige + Legacy tree ----
const P = NS(); assert.equal(G.prestige(P), false);
P.earned[AI] = D(8e4); P.units[E][0] = D(99); P.ach = { campfire: 1 }; P.tree = { compound: 1 }; eq(G.prestigeGain(P), 9); assert.ok(G.prestige(P));
eq(P.legacy, 9); eq(P.legacyTotal, 9); assert.equal(P.prestiges, 1); eq(P.units[E][0], 0); eq(P.cur[E], 10); assert.ok(P.ach.campfire); assert.equal(P.tree.compound, 1);
P.units[E][0] = D(1); eq(G.energyRate(P), 1.02 ** 9 * 3.25 * 2 * 1.02);
assert.ok(G.buyTree(P, 'head')); eq(P.cur[E], 1000, 'head start: 1000 ⚡'); eq(P.legacy, 7);
P.earned[AI] = D(8e4); G.prestige(P); eq(P.cur[E], 1000, 'head start every run'); eq(P.legacyTotal, 18);
P.legacy = D(6); assert.ok(G.buyTree(P, 'seed')); eq(P.cur[E], 1e4);
const LM = L => { const x = G.newState(); x.legacyTotal = D(L); return G.prestigeMult(x); };
eq(LM(10), 1.02 ** 10 * 3.5); eq(LM(100), 1.02 ** 100 * 26); assert.ok(LM(1e3).gt(LM(100)) && LM(1e3).lt(1e8) && LM(1e6).lt(1e22), 'soft-capped');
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
  for (let i = 1; i < G.SPACE; i++) G.unlockTab(b, i); G.claimAllXP(b); G.openPulls(b);
  for (let i = 1; i < G.NT; i++) while (G.buyEup(b, i));
  G.research(b);
  // prices only change for the unit just bought (milestones/costMult move between ticks), so cache them per step
  const cost = new Map(), price = (i, k) => { const key = i * 16 + k; let c = cost.get(key); if (!c) cost.set(key, c = G.unitCost(b, i, k)); return c; };
  for (let n = 0; n < 300; n++) { let best = null;
    for (let i = 0; i < G.NT; i++) for (let k = 0; k < G.TIERS; k++) if (G.canBuy(b, i, k)) { const c = price(i, k); if (!best || c.lt(best.c)) best = { i, k, c }; }
    if (!best || best.c.gt(b.cur[E])) break; G.buy(b, best.i, best.k, 1); cost.delete(best.i * 16 + best.k); }
}
const B = NS(); let t = 0; const ms = {}; const w0 = Date.now();
while (t < 2 * 3600 && !G.tabUnlocked(B, AI)) {
  botStep(B); G.tick(B, 2); t += 2;
  G.TABS.forEach((tb, i) => { if (G.tabUnlocked(B, i) && ms[tb.cur] == null) ms[tb.cur] = t; });
  G.TABS[E].units.forEach((u, k) => { if (B.units[E][k].gt(0) && ms[u] == null) ms[u] = t; });
  assert.ok(allOk(B), 'never negative/NaN at t=' + t);
}
const mm = x => `${Math.floor(x / 60)}m${String(x % 60).padStart(2, '0')}s`;
console.log('bot timings:', Object.entries(ms).sort((a, b) => a[1] - b[1]).map(([k, v]) => `${k} ${mm(v)}`).join(', '));
assert.ok(!G.tabUnlocked(B, AI), 'one run (no prestige) walls before Intelligence'); assert.ok(G.capped(B), 'run ends at the ⚡ ceiling');
assert.ok(ms.Dirt < ms.Ore && ms.Ore < ms.Silicon, 'tabs in order');
assert.ok(ms.Dirt >= 10 && ms.Ore >= 60, 'not instant');
console.log(`bot walled at ${mm(t)} (${Date.now() - w0}ms wall), ⚡/s ${G.energyRate(B).toExponential(2)}`);

// ---- long play: keep going 1.5 more hours incl. prestige; nothing NaN/negative; values past 1e308 stay finite ----
for (let n = 0; n < 2700; n++) { botStep(B); G.tick(B, 2); if (n % 50 === 0) assert.ok(allOk(B), 'long play ' + n); }
assert.ok(allOk(B) && B.power >= 0 && B.prog.flat().every(p => p >= 0 && p < 1));
const gain = G.prestigeGain(B); console.log('after 1.5 more hours: ⚡/s', G.energyRate(B).toExponential(2), 'research', B.research, 'prestige gain', gain.toString());
assert.ok(gain.gte(1)); assert.ok(G.prestige(B)); assert.ok(allOk(B)); for (let n = 0; n < 300; n++) { botStep(B); G.tick(B, 2); } assert.ok(allOk(B));
const HI = NS(); HI.tabSeen.fill(true); HI.units = HI.units.map(r => r.map(() => D('1e400'))); HI.bought = HI.bought.map(r => r.map(() => 5000)); HI.cur[E] = D('1e300');
for (let n = 0; n < 50; n++) G.tick(HI, 1); assert.ok(allOk(HI) && HI.cur[E].gte('1e200') && HI.units[E][0].gt('1e400'), 'past 1e308, still finite'); G.catchUp(HI, HI.t + 3600e3); assert.ok(allOk(HI));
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
{ const W = G.newState(); W.units[0][1] = G.D(0.6); W.units[0][0] = G.D(0); W.prog[0][1] = 0; G.tick(W, 10); assert.ok(W.units[0][0].eq(0), 'fractional unit produces nothing'); console.log('whole units ok'); }
const wall = (performance.now() - T0) / 1000;
console.log(`ALL TESTS PASSED in ${wall.toFixed(2)}s wall`); assert.ok(wall < 30, 'suite must stay under 30s');
// ---- chain: 2 Dirt per Ore, capped by Dirt held ----
{ const C = { ...G.newState(), noAch: true, allAuto: true }; C.tabSeen[DIRT] = C.tabSeen[ORE] = true; C.units[ORE][0] = D(10);
  C.cur[DIRT] = D(8); G.tick(C, 1); eq(C.cur[ORE], 4, 'ore capped by dirt'); eq(C.cur[DIRT], 0); assert.ok(G.isStarved(C, ORE));
  C.cur[DIRT] = D(100); G.tick(C, 1); eq(C.cur[ORE], 14); eq(C.cur[DIRT], 80); assert.ok(!G.isStarved(C, ORE)); console.log('chain ok'); }

// ---- ⚡ ceiling: square root above the cap; Singularity raises it x1000; ⚡-based Legacy ----
{ const C = NS(); const cap = G.energyCap(C); eq(cap, 1e18);
  C.units[E][0] = cap.mul(100); eq(G.energyRate(C), cap.mul(10), 'sqrt past cap'); assert.ok(G.capped(C));
  C.cur[E] = D(0); C.units[E][0] = cap.mul(100); G.tick(C, 1); eq(C.cur[E], cap.mul(10), 'tick honours cap');
  C.prestiges = 1; eq(G.energyCap(C), 1e21); C.tree = { ceiling: 1 }; eq(G.energyCap(C), 1e27);
  const PG = NS(); PG.earned[E] = D(1e20); eq(G.prestigeGain(PG), 8, '⚡ legacy'); console.log('ceiling ok'); }
