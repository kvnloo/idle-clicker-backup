// From Dirt to AI — single-currency (Energy ⚡) incremental, AdVenture Capitalist pricing + Antimatter-style chains.
//  - Energy is the root tab: 12 generators. Campfires make ⚡; every deeper generator builds the one above it.
//  - Resource tabs (Dirt, Ore, Silicon, Chips, Compute, Intelligence, Space): 12 tiers each, tier 1 makes the
//    tab's resource, deeper tiers build the tier above. EVERY unit costs only ⚡.
//  - Price of the n-th unit = base x r^bought (r = 1.07 for tier 1, +0.01 per tier, cap 1.15). Units built by
//    deeper tiers are free and don't raise the price.
//  - Timed production: each unit type runs a cycle (1s, 3s, 8s, ...). Owning 25/250/2.5K... (bought or produced) halves the cycle.
//  - Other tabs unlock better energy (Coal Plant needs 50 Diggers, ...) and feed back into ⚡ via milestone bonuses
//    and per-tab Energy upgrades paid in that tab's resource.
// All amounts are break_infinity Decimals (no Infinity past 1e308). Counters (bought, levels) are plain numbers.
import Decimal from './vendor/break_infinity.esm.js';
export { Decimal };
const ZERO = new Decimal(0), ONE = new Decimal(1);
// Coerce anything (number, numeric string, Decimal, null/undefined/NaN) to a Decimal; junk becomes 0.
export const D = x => {
  if (x instanceof Decimal) return x;
  if (x == null || x === '' || (typeof x === 'number' && !isFinite(x))) return ZERO;
  let v; try { v = new Decimal(x); } catch { return ZERO; } // unparseable strings
  return isFinite(v.mantissa) && isFinite(v.exponent) ? v : ZERO;
};
const pw = (b, e) => Decimal.pow(b, e);
const finite = v => v instanceof Decimal && isFinite(v.mantissa) && isFinite(v.exponent);
const fix = v => { const x = D(v); return x.lt(0) ? ZERO : x; };
const num = (v, d = 0) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : d);

export const TABS = [
  { id: 'energy', cur: 'Energy', icon: '⚡', units: ['Campfire', 'Water Wheel', 'Coal Plant', 'Gas Turbine', 'Hydro Dam', 'Geothermal', 'Nuclear Reactor', 'Solar Farm', 'Fusion Reactor', 'Antimatter Plant', 'Dyson Swarm', 'Stellar Engine'] },
  { id: 'dirt',  cur: 'Dirt',         icon: '🪏', units: ['Diggers', 'Dig Crews', 'Excavation Firms', 'Bulldozers', 'Strip Mines', 'Quarries', 'Tunnel Borers', 'Mountain Movers', 'Crust Drills', 'Mantle Taps', 'Planet Shapers', 'Core Extractors'] },
  { id: 'ore',   cur: 'Ore',          icon: '⛏️', units: ['Ore Miners', 'Mine Shafts', 'Mining Towns', 'Smelters', 'Ore Trains', 'Mega Mines', 'Ore Ports', 'Deep Mines', 'Asteroid Tugs', 'Belt Miners', 'Moon Mines', 'Planet Crackers'] },
  { id: 'si',    cur: 'Silicon',      icon: '🧪', units: ['Refiners', 'Refineries', 'Industrial Parks', 'Crystal Growers', 'Wafer Plants', 'Purity Labs', 'Silicon Valleys', 'Clean Rooms', 'Isotope Sorters', 'Zero-G Refineries', 'Orbital Furnaces', 'Stellar Forges'] },
  { id: 'chip',  cur: 'Chips',        icon: '🔲', units: ['Fab Techs', 'Chip Fabs', 'Foundry Cities', 'EUV Lines', 'Mega Fabs', 'Fab Clusters', 'Chiplet Hubs', 'Photonics Fabs', 'Atomic Printers', 'Quantum Fabs', 'Orbital Fabs', 'Dyson Fabs'] },
  { id: 'comp',  cur: 'Compute',      icon: '🖥️', units: ['Sysadmins', 'Server Racks', 'Data Centers', 'Hyperscalers', 'Supercomputers', 'Compute Grids', 'Undersea DCs', 'Arctic DCs', 'Orbital DCs', 'Lunar DCs', 'Matrioshka Shells', 'Planet Computers'] },
  { id: 'ai',    cur: 'Intelligence', icon: '🧠', units: ['Researchers', 'AI Labs', 'Frontier Models', 'Agent Swarms', 'AGI Prototypes', 'AGI', 'ASI Seeds', 'ASI', 'Mind Clusters', 'Hive Minds', 'World Minds', 'Godlike AI'] },
  { id: 'space', cur: 'Stars',        icon: '🚀', units: ['Astronauts', 'Starships', 'Dyson Swarms', 'Space Stations', 'Colony Ships', 'Star Lifters', 'Wormhole Gates', 'Galactic Hubs', 'Star Clusters', 'Galaxies', 'Superclusters', 'Universes'] },
];
export const NT = TABS.length, TIERS = 12;
const idx = id => TABS.findIndex(t => t.id === id);
export const ENERGY = 0, DIRT = idx('dirt'), ORE = idx('ore'), SI = idx('si'), CHIP = idx('chip'), COMP = idx('comp'), AI = idx('ai'), SPACE = idx('space');
const grid = v => Array.from({ length: NT }, () => Array(TIERS).fill(v));

// ---- pricing (AdVenture Capitalist) ---------------------------------------------------------------
export const costR = k => Math.min(1.15, 1.07 + 0.01 * k);
export const TAB_BASE = [4, 200, 3e7, 1e15, 1e23, 1e33, 1e44, 1e52]; // tier-1 price per tab
export const TIER_STEP = 12;                                       // each tier costs 12x the one above it
export const baseCost = (s, i, k) => pw(TIER_STEP, k).mul(TAB_BASE[i]).mul(costMult(s)).mul(1-leveled(s,"wheel",.15,.01));
// price of the next unit
export const unitCost = (s, i, k) => baseCost(s, i, k).mul(pw(costR(k), s.bought[i][k]));
// total price of the next n units: first x (r^n - 1)/(r - 1)
export const costN = (s, i, k, n) => { if (n <= 0) return ZERO; const r = costR(k); return unitCost(s, i, k).mul(pw(r, n).sub(1)).div(r - 1); };
// how many units `money` buys (closed form, nudged to absorb float error)
export function maxAfford(s, i, k, money = s.cur[ENERGY]) {
  money = D(money); const first = unitCost(s, i, k), r = costR(k);
  if (money.lt(first)) return 0;
  let n = Math.max(0, Math.floor(money.mul(r - 1).div(first).add(1).log10() / Math.log10(r)));
  while (n > 0 && costN(s, i, k, n).gt(money)) n--;
  while (costN(s, i, k, n + 1).lte(money)) n++;
  return n;
}
// want: count (number) or Infinity for max. Returns how many were bought.
export function buy(s, i, k, want = 1) {
  if (!canBuy(s, i, k)) return 0;
  const mx = maxAfford(s, i, k), n = want === Infinity ? mx : Math.min(Math.floor(+want || 0), mx);
  if (n <= 0) return 0;
  s.cur[ENERGY] = fix(s.cur[ENERGY].sub(costN(s, i, k, n)));
  s.bought[i][k] += n; s.units[i][k] = s.units[i][k].add(n);
  founder(s,i,k);
  return n;
}

// ---- production chain: Dirt -> Ore -> Silicon -> Chips -> Compute -> Intelligence -> Stars ----------
// Making 1 Ore consumes 2 Dirt, 1 Silicon consumes 2 Ore, ... Output is capped by the input you hold.
export const CHAIN_IN = 2;
// Logistics cards cut it: x0.8 per level
export const chainIn = (s, i) => CHAIN_IN * 0.8 ** cardLevel(s, 'l' + i) * (i===CHIP ? .9 ** cardLevel(s,'transistor') : 1);
export const chainSrc = i => (i > DIRT && i < NT ? i - 1 : -1);
export const isStarved = (s, i) => !!(s.starved && s.starved[i]);

// ---- timed production ---------------------------------------------------------------------------------
export const CYCLES = [1, 3, 8, 20, 45, 90, 150, 240, 360, 540, 800, 1200]; // base seconds per cycle
// per cycle every unit makes 1 of its output (resource for tier 1, one unit of the tier above otherwise)
export const perCycle = () => 1;
// Speed milestones: owning 25, 250, 2500, ... (20, 200, ... with the tree node) each halve the cycle.
// Counted on ALL units owned, bought or built by the tier below (AdVenture Ages style); capped.
export const msStep = s => (treeLvl(s, 'speed20') ? 20 : 25);
// ---- unit tiers -> XP (AdVenture Ages style) -----------------------------------------------------------
// Tier t is reached at 25 x 2^(t-1) units OWNED (bought or produced). Reaching tier t the first time in a run
// pays t XP. XP buys card packs; cards give the speed (see CARDS).
export function tierLevel(s, i, k) {
  const u = D(s.units[i][k]), st = msStep(s); if (u.lt(st)) return 0;
  return Math.floor(u.div(st).log10() / Math.log10(2) + 1e-9) + 1;
}
export const nextMilestone = (s, i, k) => pw(2, tierLevel(s, i, k)).mul(msStep(s));
// 0..1 progress from the current tier to the next (log scale between doublings) — drawn as the ring.
export function tierProgress(s, i, k) {
  const u = D(s.units[i][k]), st = msStep(s), t = tierLevel(s, i, k);
  if (t === 0) return Math.min(1, u.div(st).toNumber());
  return Math.min(1, Math.max(0, u.div(st).log10() / Math.log10(2) - (t - 1)));
}
// Every new tier (first time this run) = one random card pull. Capped per settle so a huge jump can't flood.
// Each new tier pays 1 XP; a card is pulled automatically whenever XP covers the next pull's cost.
// Pull cost grows forever with total pulls ever made (PULL_BASE x PULL_GROWTH^pulls), so pulls can't flood.
export const PULLS_PER_STEP = 20, PULL_BASE = 2, PULL_GROWTH = 1.07;
export const pullCost = s => Math.ceil(PULL_BASE * PULL_GROWTH ** (s.pullsTotal || 0));
// XP from tiers waits on the unit until you claim it (tap the orb); stacked tiers claim all at once.
export const pendingXP = (s, i, k) => Math.max(0, tierLevel(s, i, k) - s.tierSeen[i][k]);
export const totalPending = s => { let n = 0; for (let i = 0; i < NT; i++) for (let k = 0; k < TIERS; k++) n += pendingXP(s, i, k); return n; };
export const xpReward = (s,n) => n + Math.floor((n*cardLevel(s,"library") + (s.xpQuarters||0))/4);
export function claimXP(s, i, k, rng = Math.random) {
  const n = pendingXP(s, i, k); if (!n) return 0;
  const quarters = n*cardLevel(s,'library') + (s.xpQuarters||0);
  const gained = xpReward(s,n);
  s.xpQuarters = quarters%4;
  s.xp = (s.xp || 0) + gained; s.tierSeen[i][k] += n; return gained;
}
export function claimAllXP(s, rng = Math.random) { let n = 0; for (let i = 0; i < NT; i++) for (let k = 0; k < TIERS; k++) n += claimXP(s, i, k, rng); return n; }
// Pulls wait until the player opens them (🃏 button glows): returns the cards drawn, for the reveal animation.
export const readyPulls = s => { let x = s.xp || 0, n = 0, p = s.pullsTotal || 0; while (n < PULLS_PER_STEP && x >= Math.ceil(PULL_BASE * PULL_GROWTH ** p)) { x -= Math.ceil(PULL_BASE * PULL_GROWTH ** p); p++; n++; } return poolSize(s) ? n : 0; };
export function openPulls(s, rng = Math.random) {
  const got = [];
  for (let n = 0; n < PULLS_PER_STEP && (s.xp || 0) >= pullCost(s) && poolSize(s) > 0; n++) { s.xp -= pullCost(s); s.pullsTotal = (s.pullsTotal || 0) + 1; got.push(...drawPack(s, rng)); }
  return got;
}

// Legacy accelerates familiar production, including the first cycle. At least
// double speed. The 30s cycle limit starts at 15s on the first return and halves on each return through reset four.
export function speedLevel(s, i, k) {
  const card = Math.max(0, cardLevel(s, cardId(i, k)) - 1);
  if (!s.mastered[i][k]) return card;
  return card + Math.max(1, Math.ceil(Math.log2(CYCLES[k] / 30)) + Math.min(4, s.prestiges));
}
export const isAuto = (s, i, k) => !!s.allAuto || s.mastered[i][k] || cardLevel(s, cardId(i, k)) >= 1;
export const isRunning = (s, i, k) => isAuto(s, i, k) || !!(s.run && s.run[i] && s.run[i][k]);
export function startCycle(s, i, k) {
  if (isAuto(s, i, k) || !D(s.units[i][k]).gte(1)) return false;
  (s.run || (s.run = grid(false)))[i][k] = true; return true;
}
export const cycleTime = (s, i, k) => { return CYCLES[k] / 2 ** speedLevel(s, i, k) / speedFactor(s); };

// ---- unlocks --------------------------------------------------------------------------------------------
// Energy generators beyond the first two need progress in another tab.
const R = (i, k, n) => ({ i, k, n });
export const ENERGY_REQ = [null, null, R(DIRT, 0, 50), R(DIRT, 1, 25), R(DIRT, 2, 10), R(ORE, 0, 50), R(ORE, 1, 25),
  R(SI, 0, 50), R(COMP, 0, 50), R(AI, 0, 50), R(SPACE, 0, 25), R(SPACE, 1, 10)];
// Resource tabs: deep tiers need Intelligence unlocked, the last two need Space.
export function unitReq(i, k) {
  if (i === ENERGY) return ENERGY_REQ[k];
  if (i === SPACE) return null;
  if (SPACEY.test(TABS[i].units[k]) || k >= 10) return { tab: SPACE };
  if (k >= 8 && i < AI) return { tab: AI };
  return null;
}
// Space-flavoured units need Space (not Intelligence), whatever their tier.
const SPACEY = /Orbital|Lunar|Moon|Asteroid|Belt|Zero-G|Dyson|Stellar|Planet|Matrioshka|Galactic/;
// The first locked tab is the only one whose existence/requirement is revealed.
export const nextTab = s => { for (let j = 0; j < NT; j++) if (!tabUnlocked(s, j)) return j; return -1; };
// Is a requirement something the player can already see? Otherwise just show "Locked".
export const reqKnown = (s, r) => !r || (r.tab != null ? (tabUnlocked(s, r.tab) || nextTab(s) === r.tab) : tabUnlocked(s, r.i) && unitVisible(s, r.i, r.k));
export function reqMet(s, r) { if (!r) return true; return r.tab != null ? tabUnlocked(s, r.tab) : s.units[r.i][r.k].gte(r.n); }
export const unitUnlocked = (s, i, k) => s.mastered[i][k] || reqMet(s, unitReq(i, k));
// Resource tabs open in order once Energy production reaches these ⚡/s. Space comes from research or Intelligence.
export const TAB_AT = [0, 20, 3e6, 1e14, 1e22, 1e32, 1e43];
export const SPACE_INTEL = 1e6;
// Unlock packs: pay ⚡ to open the next resource tab; it comes with a free pack of that tab's founder cards.
export const unlockCost = (s, i) => new Decimal(TAB_AT[i]).mul(50).mul(costMult(s));
export const canUnlock = (s, i) => i > ENERGY && i < SPACE && !s.tabSeen[i] && tabUnlocked(s, i - 1) && s.cur[ENERGY].gte(unlockCost(s, i));
export function unlockTab(s, i, rng = Math.random) {
  if (!canUnlock(s, i)) return null;
  s.cur[ENERGY] = fix(s.cur[ENERGY].sub(unlockCost(s, i))); s.tabSeen[i] = true;
  if (s.cards.apollo) {
    const gift = energyRate(s).mul(60*cardLevel(s,'apollo')).floor();
    s.cur[ENERGY] = s.cur[ENERGY].add(gift);
  }
  const id = Object.keys(s.cards).length ? cardId(i,0) : FIRST_CARD;
  return isMaxed(s,id) ? [] : [grantCard(s,id,false)];
}
export function tabUnlocked(s, i) {
  if (i === ENERGY || s.tabSeen[i]) return true;
  let ok;
  if (i === SPACE) ok = s.found.includes('space') || s.earned[AI].gte(SPACE_INTEL);
  else ok = false; // resource tabs open by buying their unlock pack (unlockTab)
  if (ok) s.tabSeen[i] = true;
  return !!ok;
}
// card shown: tier 1 always; tier k once you own some of tier k-1 (sticky)
export function unitVisible(s, i, k) {
  if (!tabUnlocked(s, i)) return false;
  if (k === 0 || s.seen[i][k]) return true;
  if (s.units[i][k - 1].gt(0)) s.seen[i][k] = true;
  return s.seen[i][k];
}
export const canBuy = (s, i, k) => unitVisible(s, i, k) && unitUnlocked(s, i, k);

// ---- feedback into Energy ------------------------------------------------------------------------------
// (a) Milestone bonuses: reached when this run's total output of a tab's resource hits `at`.
const MS = (i, at, name, kind, mult, k) => ({ i, at, name, kind, mult, k });
const G2 = k => TABS[ENERGY].units[k];
export const MILESTONES = [
  MS(DIRT, 1e3, 'Biofuel', 'energy', 1.5), MS(DIRT, 1e6, 'Peat Bricks', 'energy', 2), MS(DIRT, 1e9, 'Coal Seams', 'gen', 5, 2),
  MS(ORE, 1e3, 'Steel Pipes', 'gen', 3, 3), MS(ORE, 1e6, 'Uranium', 'energy', 2), MS(ORE, 1e9, 'Enrichment', 'gen', 5, 6),
  MS(SI, 1e3, 'PV Cells', 'energy', 1.5), MS(SI, 1e6, 'Mono Panels', 'gen', 3, 7), MS(SI, 1e9, 'Thin Film', 'energy', 3),
  MS(CHIP, 1e3, 'Smart Grid', 'energy', 2), MS(CHIP, 1e6, 'Power Electronics', 'gen', 10, 4), MS(CHIP, 1e9, 'Plasma Control', 'gen', 3, 8),
  MS(COMP, 1e3, 'Grid Optimizer', 'cost', 0.9), MS(COMP, 1e6, 'Load Balancer', 'energy', 3), MS(COMP, 1e9, 'Digital Twin', 'cost', 0.9),
  MS(AI, 1e3, 'AI Dispatcher', 'energy', 10), MS(AI, 1e6, 'Antimatter Traps', 'gen', 5, 9), MS(AI, 1e9, 'Self-Designing Grid', 'energy', 10),
  MS(SPACE, 1e3, 'Orbital Mirrors', 'gen', 5, 10), MS(SPACE, 1e6, 'Star Tap', 'energy', 100), MS(SPACE, 1e9, 'Stellar Lever', 'gen', 10, 11),
].map(m => ({ ...m, desc: m.kind === 'energy' ? `⚡ production x${m.mult}` : m.kind === 'cost' ? `All costs -${Math.round(100 * (1 - m.mult))}%` : `${G2(m.k)} output x${m.mult}` }));
export const msReached = (s, m) => s.earned[m.i].gte(m.at);
const msProd = (s, f) => MILESTONES.reduce((a, m) => (f(m) && msReached(s, m) ? a.mul(m.mult) : a), ONE);
export const costMult = s => msProd(s, m => m.kind === 'cost').mul(brickMult(s));
export const genMult = (s, k) => msProd(s, m => m.kind === 'gen' && m.k === k);
// (b) Energy upgrades: the n-th (from 0) costs 5 x 10^(n^3 + 2n) of the tab's own resource, each ⚡ x2.
export const eupCost = (s, i) => { const n = s.eup[i]; return pw(10, n ** 3 + 2 * n).mul(5); }; // 5, 5e3, 5e12, 5e33, 5e72, 5e135 (cubic exponent: outruns the cascade's growth)
export function buyEup(s, i) {
  if (i === ENERGY || !tabUnlocked(s, i) || s.cur[i].lt(eupCost(s, i))) return false;
  s.cur[i] = fix(s.cur[i].sub(eupCost(s, i))); s.eup[i]++; return true;
}
export const eupMult = s => pw(2, s.eup.reduce((a, b) => a + b, 0));
// Everything multiplying ⚡ output of Campfires (the only ⚡ source).
export function energyParts(s) {
  return { milestones: msProd(s, m => m.kind === 'energy'), upgrades: eupMult(s), research: bonus(s).energy,
    surge: new Decimal(buffLeft(s, 'surge') > 0 ? 5 : 1) };
}
export const energyMult = s => { const P = energyParts(s); return P.milestones.mul(P.upgrades).mul(P.research).mul(P.surge); };

// ---- multipliers & rates ----------------------------------------------------------------------------
export const bonus = s => s.bonus || (s.bonus = { unit: grid(ONE), tab: Array(NT).fill(ONE), all: ONE, energy: ONE });
export const treeMult = (s, i) => pw(2, treeLvl(s, 'compound')).mul(pw(3, treeLvl(s, 'm_' + TABS[i].id)));
export const eurekaMult = s => pw(1.25, treeLvl(s, 'eureka'));
export function rateParts(s, i, k) {
  const B = bonus(s);
  return { unit: B.unit[i][k], tab: B.tab[i], all: B.all, legacy: prestigeMult(s), tree: s.research ? treeMult(s, i).mul(eurekaMult(s)) : treeMult(s, i),
    discovery: k===0 ? D(resourceFactor(s,i)) : ONE,
    critical: k===0 ? D(criticalFactor(s,i,0,null)) : ONE,
    ach: achMult(s), ad: adMult(s), lucky: luckyMult(s), fork: new Decimal(i === AI && buffLeft(s, 'fork') > 0 ? 3 : 1),
    gen: i === ENERGY ? genMult(s, k) : ONE, energy: i === ENERGY && k === 0 ? energyMult(s) : ONE };
}
export const unitMult = (s, i, k) => Object.values(rateParts(s, i, k)).reduce((a, b) => a.mul(b), ONE);
// What one unit type produces per second in total (resource for tier 1, units of the tier above otherwise).
export const ratePerSec = (s, i, k, m = unitMult(s, i, k)) =>
  s.units[i][k].floor().mul(perCycle(k)).mul(m).mul(pw(2, speedLevel(s, i, k))).mul(speedFactor(s)).div(CYCLES[k]);
// ⚡ ceiling: above it, ⚡/s is square-rooted ((raw/cap)^0.5). Each Singularity and the Overdrive node raise it.
export const energyCap = s => pw(1e3, (s.prestiges || 0) + 2 * treeLvl(s, "ceiling")).mul(1e18);
export const softcap = (s, raw) => { const c = energyCap(s); return raw.lte(c) ? raw : c.mul(raw.div(c).sqrt()); };
export const rawEnergyRate = s => ratePerSec(s, ENERGY, 0);
export const energyRate = s => softcap(s, rawEnergyRate(s));
export const capped = s => rawEnergyRate(s).gt(energyCap(s));
export const resRate = (s, i) => ratePerSec(s, i, 0);

// ---- AI Research: random breakthroughs paid in Intelligence -------------------------------------------
const TAB_FLAVOR = ['Grid', 'Excavation', 'Metallurgy', 'Purification', 'Lithography', 'Cooling', 'Alignment', 'Warp'];
export function rollBreakthrough(s, rng = Math.random) {
  const r = rng();
  const vis = TABS.map((_, i) => i).filter(i => tabUnlocked(s, i));
  const pick = arr => arr[Math.floor(rng() * arr.length)];
  if (!s.found.includes('space') && s.research >= 3 && r < 0.25) return { kind: 'space', name: 'Space Travel', desc: 'Unlocks the Space tab' };
  if (r < 0.55) { const i = pick(vis), k = Math.floor(rng() * TIERS), m = pick([2, 2, 3, 5]);
    return { kind: 'unit', i, k, mult: m, name: `${TAB_FLAVOR[i]} breakthrough`, desc: `${TABS[i].units[k]} output x${m}` }; }
  if (r < 0.8) { const i = pick(vis), m = pick([1.5, 2, 2]);
    return { kind: 'tab', i, mult: m, name: `${TABS[i].cur} paradigm shift`, desc: `Everything in the ${TABS[i].cur} tab x${m}` }; }
  if (r < 0.92) return { kind: 'energy', mult: 2, name: 'Room-temp superconductor', desc: '⚡ production x2' };
  return { kind: 'all', mult: 1.5, name: 'Scaling law', desc: 'All production x1.5' };
}
export function applyBreakthrough(s, b) {
  const B = bonus(s);
  if (b.kind === 'space' && !s.found.includes('space')) s.found.push('space');
  if (b.kind === 'unit') B.unit[b.i][b.k] = B.unit[b.i][b.k].mul(b.mult);
  if (b.kind === 'tab') B.tab[b.i] = B.tab[b.i].mul(b.mult);
  if (b.kind === 'energy') B.energy = B.energy.mul(b.mult);
  if (b.kind === 'all') B.all = B.all.mul(b.mult);
  s.research++;
  (s.history || (s.history = [])).unshift(`${b.name}: ${b.desc}`);
  (s.bt || (s.bt = [])).push({ kind: b.kind, i: b.i, k: b.k, mult: b.mult, text: b.desc, n: s.research });
  s.history.length = Math.min(s.history.length, 50);
}
export const researchCost = s => pw(3, s.research).mul(1e3).mul(treeLvl(s, 'cheapR') ? 0.5 : 1).mul(pw(0.7, treeLvl(s, 'fastR')));
export function research(s, rng = Math.random) {
  if (!tabUnlocked(s, AI) || s.cur[AI].lt(researchCost(s))) return null;
  s.cur[AI] = fix(s.cur[AI].sub(researchCost(s)));
  const b = rollBreakthrough(s, rng); applyBreakthrough(s, b); return b;
}
export const breakthroughsFor = (s, i) => (s.bt || []).filter(b => b.i === i || b.kind === 'all' || (i === ENERGY && b.kind === 'energy'));

// ---- prestige ("Singularity") -----------------------------------------------------------------------
// Legacy = floor(10 x log10(1 + Intelligence made this run / 10,000)).
// plus floor(log10(1 + ⚡ made this run / 1e12)) so a run that hits the ⚡ ceiling is always worth resetting.
const energyScale = 1e12, intelScale = 1e4, intelWeight = 10;
export const firstLegacy = {
  [ENERGY]: 9 * energyScale,
  [AI]: Math.ceil((10 ** (1 / intelWeight) - 1) * intelScale),
};
export const prestigeGain = s => new Decimal(Math.floor(intelWeight * D(s.earned && s.earned[AI]).div(intelScale).add(1).log10())
  + Math.floor(D(s.earned && s.earned[ENERGY]).div(energyScale).add(1).log10())).mul(1 + leveled(s,'singularity',.5,.05)).floor();
// Multiplier 1.05^effective Legacy; past LEGACY_SOFT it only grows logarithmically (soft cap).
export const LEGACY_SOFT = 100;
export const legacyEff = L => (L <= LEGACY_SOFT ? L : LEGACY_SOFT * (1 + Math.log(L / LEGACY_SOFT)));
// x(1 + 0.25 per effective Legacy) times 1.02^Legacy: 10 Legacy = x4.4, 40 = x24.
export const prestigeMult = s => { const L = legacyEff(Math.max(0, D(s.legacyTotal).toNumber())); return pw(1.02, L).mul(1 + 0.25 * L); };
export function prestige(s) {
  const gain = prestigeGain(s);
  if (gain.lt(1)) return false;
  const fresh = newState();
  fresh.legacy = D(s.legacy).add(gain); fresh.legacyTotal = D(s.legacyTotal).add(gain);
  fresh.prestiges = (s.prestiges || 0) + 1;
  fresh.tree = { ...(s.tree || {}) }; fresh.ach = { ...(s.ach || {}) };
  fresh.dryPacks = s.dryPacks || 0;
  fresh.xpQuarters = s.xpQuarters || 0;
  fresh.discoveries = s.discoveries;
  criticalEvents.delete(s);
  fresh.cards = { ...(s.cards || {}) }; fresh.xp = s.xp || 0; fresh.packs = s.packs || 0; fresh.pullsTotal = s.pullsTotal || 0; // cards & XP are permanent
  // ad rewards were paid for with real attention: they survive a Singularity
  fresh.adEnd = adBoostLeft(s); fresh.droneEnd = droneLeft(s); fresh.droneMult = s.droneMult || 1;
  fresh.lastAd = s.lastAd || 0; fresh.freeResearchAt = s.freeResearchAt || 0;
  // Restore types, never quantities. Do not call buy/unlockTab: those grant rewards.
  for (let i = 0; i < NT; i++) {
    if (!tabUnlocked(s, i)) continue;
    fresh.tabSeen[i] = true;
    fresh.sensor[i] = s.sensor[i];
    fresh.sensorOn[i] = s.sensor[i] && s.sensorOn[i];
    for (let k = 0; k < TIERS; k++) {
      if (!s.mastered[i][k] && !s.bought[i][k]) continue;
      fresh.mastered[i][k] = fresh.seen[i][k] = true;
      fresh.units[i][k] = ONE;
    }
  }
  applyHeadStart(fresh);
  Object.keys(s).forEach(k => delete s[k]);
  Object.assign(s, fresh);
  return true;
}

// ---- Legacy tree -------------------------------------------------------------------------------------
const c = v => () => new Decimal(v);
export const TREE = [
  { id: 'head',     name: 'Head Start',      desc: 'Start every run with 1,000 ⚡',                       max: 1,  cost: c(2) },
  { id: 'speed20',  name: 'Assembly Lines',  desc: 'Unit tiers (XP) start at 20 owned instead of 25',       max: 1,  cost: c(8) },
  { id: 'power',    name: 'Grid Capacity',   desc: '+50 max Power per level',                             max: 10, cost: l => pw(2, l).mul(2) },
  { id: 'cheapR',   name: 'Open Research',   desc: 'AI Research costs x0.5',                              max: 1,  cost: c(5) },
  { id: 'compound', name: 'Compound Interest', desc: 'All production x2 per level',                       max: Infinity, cost: l => pw(10, l).mul(10) },
  ...TABS.map((t, i) => ({ id: 'm_' + t.id, name: `${t.cur} Mastery`, desc: `Everything in the ${t.cur} tab x3 per level`, max: Infinity, cost: l => pw(6, l).mul(5 * 2 ** i) })),
  { id: 'eureka',   name: 'Eureka Moments',  desc: 'Production x1.25 per level once you make a breakthrough', max: Infinity, cost: l => pw(12, l).mul(50) },
  { id: 'grid2',    name: 'Fusion Grid',     desc: 'Power regen x1.5 per level',                          max: Infinity, cost: l => pw(7, l).mul(20) },
  { id: 'offline',  name: 'Night Shift',     desc: '+4h offline progress cap per level (base 8h)',        max: 10,       cost: l => pw(4, l).mul(15) },
  { id: 'fastR',    name: 'Peer Review',     desc: 'AI Research costs x0.7 per level',                    max: 20,       cost: l => pw(5, l).mul(30) },
  { id: 'ceiling',  name: 'Overdrive',       desc: '⚡ ceiling x1,000,000 per level',                      max: Infinity, cost: l => pw(4, l).mul(10) },
  { id: 'seed',     name: 'Seed Round',      desc: 'Start each run with x10 more ⚡ per level',            max: Infinity, cost: l => pw(8, l).mul(6) },
];
export const treeLvl = (s, id) => (s.tree && s.tree[id]) || 0;
export const treeCost = (s, id) => TREE.find(t => t.id === id).cost(treeLvl(s, id));
export function buyTree(s, id) {
  const n = TREE.find(t => t.id === id); if (!n || treeLvl(s, id) >= n.max) return false;
  const cst = treeCost(s, id); if (D(s.legacy).lt(cst)) return false;
  s.legacy = D(s.legacy).sub(cst); (s.tree || (s.tree = {}))[id] = treeLvl(s, id) + 1;
  if (id === 'head' || id === 'seed') { s.headApplied = false; applyHeadStart(s); }
  return true;
}
export function buyAllTree(s) { let n = 0; for (;;) { let best = null;
  for (const t of TREE) if (treeLvl(s, t.id) < t.max) { const cst = treeCost(s, t.id); if (cst.lte(D(s.legacy)) && (!best || cst.lt(best.c))) best = { id: t.id, c: cst }; }
  if (!best || !buyTree(s, best.id) || ++n > 5000) return n; } }
export const startEnergy = s => pw(10, treeLvl(s, 'seed')).mul(treeLvl(s, 'head') ? 1000 : 10);
export function applyHeadStart(s) { if (!s.headApplied) { s.cur[ENERGY] = Decimal.max(s.cur[ENERGY], startEnergy(s)); s.headApplied = true; } }

// ---- Power & abilities ----------------------------------------------------------------------------
// Power regenerates from Compute you hold: 0.2 x log10(1 + Compute) per second, capped.
export const powerCap = s => Math.floor((100 + 50 * treeLvl(s, 'power')) * dcMult(s));
export const powerRate = s => (tabUnlocked(s, COMP) ? 0.2 * s.cur[COMP].add(1).log10() * 1.5 ** treeLvl(s, 'grid2') * dcMult(s) : 0);
export const ABILITIES = [
  { id: 'overclock', name: 'Overclock',   desc: 'Instantly gain 5 minutes of production (5 min cooldown)', cost: 60, cd: 300 },
  { id: 'fork',      name: 'Fork Models', desc: 'Intelligence output x3 for 2 minutes', cost: 40, dur: 120, cd: 180 },
  { id: 'surge',     name: 'Power Surge', desc: '⚡ production x5 for 2 minutes',        cost: 30, dur: 120, cd: 180 },
];
export const buffLeft = (s, id) => Math.max(0, ((s.buffs && s.buffs[id]) || 0) - (s.clock || 0));
export const cooldownLeft = (s, id) => Math.max(0, ((s.cd && s.cd[id]) || 0) - (s.clock || 0));
export function useAbility(s, id) {
  const a = ABILITIES.find(x => x.id === id); if (!a || (s.power || 0) < a.cost || cooldownLeft(s, id) > 0) return false;
  s.power -= a.cost; s.abilitiesUsed = (s.abilitiesUsed || 0) + 1;
  if (id === 'overclock') { const c0 = s.clock || 0; for (let n = 0; n < 60; n++) tick(s, 5,null); s.clock = c0; } // doesn't skip cooldowns
  else (s.buffs || (s.buffs = {}))[id] = (s.clock || 0) + a.dur;
  (s.cd || (s.cd = {}))[id] = (s.clock || 0) + a.cd;
  return true;
}

// ---- achievements: each = +2% all production, permanent -------------------------------------------
const tot = s => s.units.flat().reduce((a, b) => a.add(b), ZERO);
const own = (i, k, n = 1) => s => s.units[i][k].gte(n);
// The meter and the unlock use the same predicate.
const goal = (target, read) => Object.assign(s => D(read(s)).gte(target), { target, read });
export const ACHIEVEMENTS = [
  ['firstSpark','First Spark','Generate 250 Energy to unlock First Spark',goal(250, s => s.earned[ENERGY]),'spark'],
  ['firekeeper', 'Keeper of the Flame', 'Own 10 Campfires to unlock Prometheus', goal(10, s => s.units[0][0])],
  ['campfire', '🔥 First Flame', 'Build a Campfire', own(ENERGY, 0)],
  ['wheel', '🌊 Going With the Flow', 'Build a Water Wheel', own(ENERGY, 1)],
  ['coal', '🏭 Industrial Revolution', 'Build a Coal Plant', own(ENERGY, 2)],
  ['nuclear', '☢️ Split the Atom', 'Build a Nuclear Reactor', own(ENERGY, 6)],
  ['solar', '☀️ Here Comes the Sun', 'Build a Solar Farm', own(ENERGY, 7)],
  ['fusion', '💫 Star in a Jar', 'Build a Fusion Reactor', own(ENERGY, 8)],
  ['antimatter', '🌑 Mirror Matter', 'Build an Antimatter Plant', own(ENERGY, 9)],
  ['dyson', '🌞 Dyson Sphere', 'Build a Dyson Swarm', own(ENERGY, 10)],
  ['stellar', '🌠 Move the Sun', 'Build a Stellar Engine', own(ENERGY, 11)],
  ['e1m', '⚡ Megawatt', 'Hold 1M ⚡', goal(1e6, s => s.cur[ENERGY])],
  ['e1b', '⚡ Gigawatt', 'Hold 1B ⚡', goal(1e9, s => s.cur[ENERGY])],
  ['e1t', '⚡ Terawatt', 'Hold 1T ⚡', goal(1e12, s => s.cur[ENERGY])],
  ['e1qi', '⚡ Kardashev I', 'Hold 1Qi ⚡', goal(1e18, s => s.cur[ENERGY])],
  ['dirt', '🪏 Ground Breaking', 'Dig your first Dirt', s => s.earned[DIRT].gte(1)],
  ['ore', '⛏️ Strike Ore', 'Produce Ore', s => s.earned[ORE].gte(1)],
  ['si', '🧪 Pure Silicon', 'Produce Silicon', s => s.earned[SI].gte(1)],
  ['chip', '🔲 Tape-Out', 'Produce your first Chip', s => s.earned[CHIP].gte(1)],
  ['comp', '🖥️ Online', 'Produce Compute', s => s.earned[COMP].gte(1)],
  ['intel', '🧠 It Thinks', 'Produce Intelligence', s => s.earned[AI].gte(1)],
  ['comp1m', '💾 Big Iron', 'Make 1M Compute in one run', goal(1e6, s => s.earned[COMP])],
  ['speed', '⏩ Tier Up', 'Reach a unit tier (25 owned)', s => s.units.some((r, i) => r.some((_, k) => tierLevel(s, i, k) >= 1))],
  ['speed8', '🏎️ Blur', 'Reach tier 8 on one unit', s => s.units.some((r, i) => r.some((_, k) => tierLevel(s, i, k) >= 8))],
  ['eup', '🔌 Plugged In', 'Buy an Energy upgrade', s => s.eup.some(x => x > 0)],
  ['eup10', '🔋 Overcharged', 'Own 10 Energy upgrades', goal(10, s => s.eup.reduce((a, b) => a + b, 0))],
  ['mile5', '🏁 Milestone Hunter', 'Reach 5 milestone bonuses to unlock Library of Alexandria', goal(5, s => MILESTONES.filter(m => msReached(s, m)).length),'library'],
  ['research1', '🔬 Eureka', 'Make an AI breakthrough', s => s.research >= 1],
  ['research10', '📚 Research Lab', '10 breakthroughs in one run unlock Large Hadron Collider', goal(10, s => s.research),'collider'],
  ['research25', '🧬 Singularity Near', '25 breakthroughs in one run', goal(25, s => s.research)],
  ['space', '🚀 Liftoff', 'Unlock Space to earn Apollo 11', s => tabUnlocked(s, SPACE),'apollo'],
  ['units1m', '🐜 Swarm', 'Own 1M units total to unlock Great Pyramid', goal(1e6, s => tot(s)),'pyramid'],
  ['ability', '🔋 Power User', 'Use an ability', s => (s.abilitiesUsed || 0) >= 1],
  ['ability25', '⚙️ Overclocker', 'Use 25 abilities', goal(25, s => (s.abilitiesUsed || 0))],
  ['prestige', '♾️ Singularity', 'Prestige once', s => (s.prestiges || 0) >= 1],
  ['prestige5', '🌀 Eternal Return', 'Prestige 5 times', goal(5, s => (s.prestiges || 0))],
  ['tree', '🌳 Roots', 'Buy a Legacy upgrade', s => Object.keys(s.tree || {}).length >= 1],
].map(([id, name, desc, test, reward]) => ({ id, name, desc, test, reward }));
export const achMult = s => new Decimal(1 + 0.02 * Object.keys(s.ach || {}).filter(id => ACHIEVEMENTS.some(a => a.id === id)).length);
export function checkAchievements(s) {
  if (s.noAch) return [];
  const fresh = [];
  for (const a of ACHIEVEMENTS) if (!(s.ach && s.ach[a.id]) && a.test(s)) { (s.ach || (s.ach = {}))[a.id] = Date.now(); fresh.push(a); }
  for (const a of ACHIEVEMENTS) {
    if (a.reward && s.ach?.[a.id] && !s.cards[a.reward]) grantCard(s,a.reward);
  }
  if (fresh.length) (s.toasts || (s.toasts = [])).push(...fresh.map(a => a.id));
  return fresh;
}

// ---- state ------------------------------------------------------------------------------------------
export function newState() {
  const cur = Array(NT).fill(ZERO); cur[ENERGY] = new Decimal(10);
  return { v: 9, cur, earned: Array(NT).fill(ZERO), units: grid(ZERO), bought: grid(0), mastered: grid(false), prog: grid(0), seen: grid(false),
    tabSeen: Array(NT).fill(false), eup: Array(NT).fill(0), found: [], research: 0, legacy: ZERO, legacyTotal: ZERO, prestiges: 0,
    power: 0, clock: 0, t: Date.now(), adEnd: 0, droneEnd: 0, droneMult: 1, lastAd: 0, freeResearchAt: 0,
    pw: {}, sensor: Array(NT).fill(false), sensorOn: Array(NT).fill(false), sensorAcc: 0,
    tierSeen: grid(0), xp: 0, packs: 0, cards: {}, autoAcc: 0, run: grid(false) };
}
// Soft-lock guard: nothing making ⚡ and can't afford a Campfire -> top up to one Campfire.
export function unstick(s) {
  if (!s.units.some(r => r.some(v => v.gt(0))) && s.cur[ENERGY].lt(unitCost(s, ENERGY, 0))) s.cur[ENERGY] = unitCost(s, ENERGY, 0);
}

// ---- time -------------------------------------------------------------------------------------------
export function tick(s, dt, rng = Math.random) {
  dt = Math.max(0, +dt || 0);
  // split the step where an ad boost runs out, so a boost never pays for time past its end (offline catch-up too)
  const edge = Math.min(...[adBoostLeft(s), droneLeft(s)].filter(x => x > 1e-3 && x < dt));
  if (edge < dt) { tick(s, edge,rng); tick(s, dt - edge,rng); return; }
  s.power = Math.min(powerCap(s), (s.power || 0) + powerRate(s) * dt);
  for (let i = 0; i < NT; i++) if (tabUnlocked(s, i)) produce(s, i, dt,rng);
  s.clock = (s.clock || 0) + dt; // after production: buffs active at the start of the step apply to all of it
  autoBuy(s, dt);
  settle(s);
}
// One tab's production for dt seconds (no clock, Power or buff bookkeeping).
function produce(s, i, dt, rng) {
  const base = rateParts(s, i, 0), shared = base.tab.mul(base.all).mul(base.legacy).mul(base.tree).mul(base.ach).mul(base.ad).mul(base.lucky).mul(base.fork);
  // top tier first so cascades move in one tick
  for (let k = TIERS - 1; k >= 0; k--) {
    const u = s.units[i][k].floor(); // only whole units work; fractions are a unit still being built
    if (!u.gt(0)) { s.prog[i][k] = 0; continue; }
    // Without mastery or a card: a cycle runs only after you tap it (startCycle), then stops.
    const auto = isAuto(s, i, k);
    if (!auto && !(s.run && s.run[i] && s.run[i][k])) continue;
    let cyc = pw(2, speedLevel(s, i, k)).mul(dt).mul(speedFactor(s)).div(CYCLES[k]).add(s.prog[i][k]);
    if (!auto && cyc.gte(1)) { cyc = ONE; s.run[i][k] = false; }
    let whole;
    if (cyc.lt(1e15)) { const cn = cyc.toNumber(), w = Math.floor(cn); s.prog[i][k] = cn - w; whole = w; }
    else { whole = cyc.floor(); s.prog[i][k] = 0; }
    if (!D(whole).gt(0)) continue;
    let m = shared.mul(bonus(s).unit[i][k]);
    if (i === ENERGY) { m = m.mul(genMult(s, k)); if (k === 0) m = m.mul(energyMult(s)); }
    const crit = k===0 ? criticalFactor(s,i,whole,rng) : 1;
    const hit = rng && whole<=32 && crit>1;
    if (k===0) m=m.mul(base.discovery).mul(crit);
    let out = u.mul(perCycle(k)).mul(m).mul(whole);
    // whole units/resources only: keep the fraction as carry for the next cycle
    if (out.lt(1e15)) { const f = out.toNumber() + ((s.carry && s.carry[i][k]) || 0), w = Math.floor(f + 1e-9); (s.carry || (s.carry = grid(0)))[i][k] = f - w; out = new Decimal(w); } else out = out.floor();
    if (k === 0 && i === ENERGY) { // apply the ceiling to this step's output via the rate ratio
      const raw = rawEnergyRate(s); const f = raw.gt(0) ? softcap(s, raw).div(raw) : ONE;
      const made = out.mul(f); if (hit) criticalEvents.set(s,{i,amount:made}); s.cur[i] = s.cur[i].add(made); s.earned[i] = s.earned[i].add(made); continue;
    }
    if (k === 0) {
      // Chain cost: each unit of this tab's resource is made from CHAIN_IN of the previous tab's resource.
      let made = out; const src = chainSrc(i);
      if (src >= 0) { const ci = chainIn(s, i), can = s.cur[src].div(ci).floor(); (s.starved || (s.starved = {}))[i] = made.gt(can); if (made.gt(can)) made = can; s.cur[src] = fix(s.cur[src].sub(made.mul(ci))); }
      if (hit && made.eq(out) && made.gt(0)) criticalEvents.set(s,{i,amount:made});
      s.cur[i] = s.cur[i].add(made); s.earned[i] = s.earned[i].add(made);
    }
    else s.units[i][k - 1] = s.units[i][k - 1].add(out);
  }
  // Award after the cascade so a new card cannot automate elapsed time retroactively.
  for (let k=0;k<TIERS-1;k++) founder(s,i,k);
}
function settle(s) {
  for (let j = 0; j < NT; j++) { s.cur[j] = fix(s.cur[j]); s.earned[j] = fix(s.earned[j]); }
  for (const row of s.units) for (let k = 0; k < row.length; k++) row[k] = fix(row[k]);
  for (let i = 0; i < NT; i++) tabUnlocked(s, i); // latch tab unlocks
  unstick(s);

  checkAchievements(s);
}
export const offlineHours = s => 8 + 4 * treeLvl(s,'offline') + 2*cardLevel(s,'pyramid');
export function catchUp(s, now = Date.now()) {
  criticalEvents.delete(s);
  let dt = Math.max(0, Math.min((now - (+s.t || now)) / 1000, offlineHours(s) * 3600));
  const max = Math.max(1, dt / 5000); // at most ~5,000 steps so a long absence doesn't freeze page load
  const sec = dt, before = s.earned.slice();
  while (dt > 0) { const step = Math.min(dt, max); tick(s, step,null); dt -= step; }
  s.t = now;
  const gains = s.earned.map((value, i) => fix(value.sub(before[i])));
  s.offline = sec >= OFFLINE_AD_MIN && gains.some(x => x.gt(0)) ? { sec, gains } : null; // welcome-back offer (not saved)
  return { sec, gain: gains[ENERGY] };
}

// ---- rewarded ads: rewards + limits only (the ad SDK adapter is src/ads.js) -------------------------
// Boost timers run on the game clock (s.clock), so offline catch-up uses them up. Rate limits use wall time.
export const AD_GAP_MS = 60e3, AD_BOOST_SEC = 4 * 3600, AD_BOOST_CAP = 12 * 3600, FREE_RESEARCH_MS = 30 * 60e3, OFFLINE_AD_MIN = 120;
export const DRONE = { ad: { mult: 5, sec: 600 }, free: { mult: 2, sec: 60 } };
export const adBoostLeft = s => Math.max(0, (s.adEnd || 0) - (s.clock || 0));
export const droneLeft = s => Math.max(0, (s.droneEnd || 0) - (s.clock || 0));
export const adMult = s => new Decimal((adBoostLeft(s) > 0 ? 2 : 1) * (droneLeft(s) > 0 ? s.droneMult || 1 : 1));
// 📺 Boost: x2 all production for 4h; stacks up to 12h remaining.
export function addAdBoost(s) {
  const left = adBoostLeft(s); if (left >= AD_BOOST_CAP) return false;
  s.adEnd = (s.clock || 0) + Math.min(AD_BOOST_CAP, left + AD_BOOST_SEC); return true;
}
// Drone: kind 'ad' (x5 for 10 min) or 'free' (x2 for 1 min). Overlap keeps the bigger multiplier and the longer time.
export function droneReward(s, kind) {
  const d = DRONE[kind]; if (!d) return false; const left = droneLeft(s);
  s.droneMult = left > 0 ? Math.max(s.droneMult || 1, d.mult) : d.mult; s.droneEnd = (s.clock || 0) + Math.max(left, d.sec); return true;
}
// Global limit: at most one ad per AD_GAP_MS. Clamped so a clock that moved backwards can't lock ads out.
export const adCooldown = (s, now = Date.now()) => Math.max(0, Math.min(AD_GAP_MS, (s.lastAd || 0) + AD_GAP_MS - now));
export const adReady = (s, now = Date.now()) => adCooldown(s, now) === 0;
export function markAd(s, now = Date.now()) { if (!adReady(s, now)) return false; s.lastAd = now; return true; }
// Match gross production once, including resources consumed by downstream units.
export function claimOffline(s, watched) {
  const offer = s.offline;
  s.offline = null;
  if (!offer || !watched) return ZERO;
  offer.gains.forEach((amount, i) => {
    s.cur[i] = s.cur[i].add(amount);
    s.earned[i] = s.earned[i].add(amount);
  });
  return offer.gains[ENERGY];
}
// AI Research card: one free breakthrough per FREE_RESEARCH_MS.
export const freeResearchLeft = (s, now = Date.now()) => Math.max(0, Math.min(FREE_RESEARCH_MS, (s.freeResearchAt || 0) + FREE_RESEARCH_MS - now));
export function freeResearch(s, now = Date.now(), rng = Math.random) {
  if (!tabUnlocked(s, AI) || freeResearchLeft(s, now) > 0) return null;
  s.freeResearchAt = now; const b = rollBreakthrough(s, rng); applyBreakthrough(s, b); return b;
}

// ---- tab powers: each resource tab's own sink besides its Energy upgrade -----------------------------
// Leveled powers cost base x 10^level of the tab's resource. Reset on Singularity like everything bought in a run.
export const POWERS = {
  brick: { tab: DIRT, icon: '🃏', name: 'Card pull',        base: 1e3, max: Infinity, desc: 'Spend Dirt to pull 1 random card (cost x10 per pull)' },
  drill: { tab: ORE,  icon: '🔩', name: 'Steel Drill',      base: 1e4, max: Infinity, desc: '+10 min Steel Drill warp per level' },
  micro: { tab: CHIP, icon: '🎲', name: 'Microcontrollers', base: 1e3, max: 25, desc: '+2% lucky-cycle chance (x10 output) per level, cap 50%' },
  dc:    { tab: COMP, icon: '🏢', name: 'Data Centers',     base: 1e4, max: Infinity, desc: '+25% Power cap and Power regen per level' },
};
export const powerLvl = (s, id) => (s.pw && s.pw[id]) || 0;
export const powerCost = (s, id) => pw(10, powerLvl(s, id)).mul(POWERS[id].base);
export function buyPower(s, id) {
  const p = POWERS[id]; if (!p || !tabUnlocked(s, p.tab) || powerLvl(s, id) >= p.max) return false;
  const c = powerCost(s, id); if (s.cur[p.tab].lt(c)) return false;
  s.cur[p.tab] = fix(s.cur[p.tab].sub(c)); (s.pw || (s.pw = {}))[id] = powerLvl(s, id) + 1;
  if (id === 'brick') pullCard(s);
  return true;
}
// Dirt — Card pull (power id kept as 'brick' for saves): each buy pulls a card. No cost effect any more.
export const brickMult = s => ONE;
// Chips — Microcontrollers: chance p that a cycle pays x10, taken as its expected value 1 + 9p (deterministic)
export const luckyChance = s => Math.min(0.5, 0.02 * powerLvl(s, 'micro'));
export const luckyMult = s => new Decimal(1 + 9 * luckyChance(s));
// Compute — Data Centers
export const dcMult = s => 1 + 0.25 * powerLvl(s, 'dc');
// Ore — Steel Drill: pay a fixed 100 x 10^level Ore (set by drill level, not income) to warp one tab 30 min (+10/level) ahead; 10 min cooldown.
export const DRILL_CD = 600;
export const drillCost = s => pw(10, powerLvl(s, 'drill')).mul(100);
export const drillSec = s => 1800 + 600 * powerLvl(s, 'drill');
export function useDrill(s, i) {
  if (!tabUnlocked(s, ORE) || !tabUnlocked(s, i) || cooldownLeft(s, 'drill') > 0) return false;
  const c = drillCost(s); if (s.cur[ORE].lt(c)) return false;
  s.cur[ORE] = fix(s.cur[ORE].sub(c));
  const sec = drillSec(s); for (let n = 0; n < 60; n++) produce(s, i, sec / 60);
  (s.cd || (s.cd = {})).drill = (s.clock || 0) + DRILL_CD;
  settle(s); return true;
}
// Silicon — Sensors: auto-buyer per tab. The n-th costs 1K x 100^n Silicon. Once per second each active one buys
// the cheapest unit of its tab that costs at most 10% of current ⚡.
export const sensorCount = s => (s.sensor || []).filter(Boolean).length;
export const sensorCost = s => pw(100, sensorCount(s)).mul(1e3);
export function buySensor(s, i) {
  if (!tabUnlocked(s, SI) || !tabUnlocked(s, i) || (s.sensor && s.sensor[i])) return false;
  const c = sensorCost(s); if (s.cur[SI].lt(c)) return false;
  s.cur[SI] = fix(s.cur[SI].sub(c)); s.sensor[i] = true; s.sensorOn[i] = true; return true;
}
export function toggleSensor(s, i) { if (!(s.sensor && s.sensor[i])) return false; s.sensorOn[i] = !s.sensorOn[i]; return true; }
export function autoBuyOnce(s, i) {
  let best = null; const budget = s.cur[ENERGY].mul(0.1);
  for (let k = 0; k < TIERS; k++) if (canBuy(s, i, k)) { const c = unitCost(s, i, k); if (c.lte(budget) && (!best || c.lt(best.c))) best = { k, c }; }
  return best ? buy(s, i, best.k, 1) : 0;
}
function autoBuy(s, dt) {
  if (!s.sensor || !s.sensor.some(Boolean)) { s.sensorAcc = 0; return; }
  s.sensorAcc = (s.sensorAcc || 0) + dt; const n = Math.min(60, Math.floor(s.sensorAcc)); s.sensorAcc -= Math.floor(s.sensorAcc);
  for (let r = 0; r < n; r++) for (let i = 0; i < NT; i++) if (s.sensor[i] && s.sensorOn[i] && tabUnlocked(s, i)) autoBuyOnce(s, i);
}

// ---- save / load ------------------------------------------------------------------------------------
export const serialize = s => JSON.stringify(s, (k, v) => (k === 'toasts' || k === 'offline' || k === 'pulls' ? undefined : v)); // Decimals -> strings
const fixMult = v => Decimal.max(1, fix(v));
const rows = (a, f, d) => Array.from({ length: NT }, (_, i) => Array.from({ length: TIERS }, (_, k) => f(a && a[i] ? a[i][k] : d)));
// Keep only what the current version knows; everything else falls back to a fresh state.
export function load(raw) {
  const s = newState();
  if (!raw || typeof raw !== 'object' || raw.v !== 9) return s;
  const arr = (a, f) => Array.from({ length: NT }, (_, i) => f(Array.isArray(a) ? a[i] : undefined));
  s.cur = arr(raw.cur, fix); s.earned = arr(raw.earned, fix);
  s.units = rows(raw.units, fix, 0); s.bought = rows(raw.bought, x => Math.floor(num(x)), 0);
  s.prog = rows(raw.prog, x => Math.min(0.999999, num(x)), 0); s.seen = rows(raw.seen, Boolean, false);
  s.tabSeen = arr(raw.tabSeen, Boolean); s.eup = arr(raw.eup, x => Math.floor(num(x)));
  s.found = Array.isArray(raw.found) ? raw.found.filter(x => x === 'space') : [];
  s.research = Math.floor(num(raw.research));
  s.legacy = fix(raw.legacy); s.legacyTotal = Decimal.max(fix(raw.legacyTotal), s.legacy); s.prestiges = Math.floor(num(raw.prestiges));
  if (s.prestiges) s.mastered = rows(raw.mastered, v => v === true, false);
  s.tree = cleanTree(raw.tree); s.ach = cleanAch(raw.ach);
  s.pw = cleanPw(raw.pw); s.sensor = arr(raw.sensor, Boolean); s.sensorOn = arr(raw.sensorOn, Boolean).map((on, i) => on && s.sensor[i]);
  s.sensorAcc = Math.min(1, num(raw.sensorAcc));
  s.tierSeen = rows(raw.tierSeen, x => Math.floor(num(x)), 0); s.xp = num(raw.xp); s.packs = Math.floor(num(raw.packs)); s.pullsTotal = Math.floor(num(raw.pullsTotal)); s.run = rows(raw.run, Boolean, false);
  s.cards = cleanCards(raw.cards);
  s.dryPacks = Math.min(9,Math.floor(num(raw.dryPacks)));
  s.xpQuarters = Math.min(3,Math.floor(num(raw.xpQuarters)));
  s.discoveries = raw.discoveries===true;
  for (let i=0;i<NT;i++) for (let k=0;k<TIERS;k++) founder(s,i,k);
  s.power = Math.min(num(raw.power), powerCap(s)); s.clock = num(raw.clock); s.t = num(raw.t, Date.now());
  s.buffs = raw.buffs && typeof raw.buffs === 'object' ? raw.buffs : {}; s.cd = raw.cd && typeof raw.cd === 'object' ? raw.cd : {};
  s.abilitiesUsed = Math.floor(num(raw.abilitiesUsed)); s.headApplied = !!raw.headApplied;
  s.history = Array.isArray(raw.history) ? raw.history.filter(x => typeof x === 'string').slice(0, 50) : [];
  s.bt = Array.isArray(raw.bt) ? raw.bt : [];
  s.adEnd = Math.min(num(raw.adEnd), s.clock + AD_BOOST_CAP); s.droneEnd = Math.min(num(raw.droneEnd), s.clock + DRONE.ad.sec);
  s.droneMult = [2, 5].includes(raw.droneMult) ? raw.droneMult : 1; s.lastAd = num(raw.lastAd); s.freeResearchAt = num(raw.freeResearchAt);
  if (raw.bonus) s.bonus = { unit: rows(raw.bonus.unit, fixMult, 1), tab: arr(raw.bonus.tab, fixMult), all: fixMult(raw.bonus.all), energy: fixMult(raw.bonus.energy) };
  unstick(s);
  return s;
}
const cleanTree = t => { const o = {}; if (t && typeof t === 'object') for (const n of TREE) { const l = Math.floor(num(t[n.id])); if (l > 0) o[n.id] = Math.min(l, n.max); } return o; };
const cleanCards = c => { const o = {}; if (c && typeof c === 'object') for (const x of CARDS) { const n = Math.floor(num(c[x.id])); if (n > 0) o[x.id] = n; } return o; };
const cleanPw = p => { const o = {}; if (p && typeof p === 'object') for (const [id, P] of Object.entries(POWERS)) { const l = Math.floor(num(p[id])); if (l > 0) o[id] = Math.min(l, P.max); } return o; };
const cleanAch = a => { const o = {}; if (a && typeof a === 'object') for (const x of ACHIEVEMENTS) if (a[x.id]) o[x.id] = a[x.id]; return o; };
// Old (Money/Land) saves: fresh run, keeping only achievements, Legacy, prestige count and the Legacy tree.
export function migrate(old) {
  const s = newState();
  if (!old || typeof old !== 'object') return s;
  s.ach = cleanAch(old.ach); s.tree = cleanTree(old.tree);
  s.legacy = fix(old.legacy); s.legacyTotal = Decimal.max(fix(old.legacyTotal != null ? old.legacyTotal : old.legacy), s.legacy);
  s.prestiges = Math.floor(num(old.prestiges));
  applyHeadStart(s);
  return s;
}

// ---- cards (AdVenture Ages style): XP buys packs, copies level cards up. Cards and XP survive Singularity. ----
// Common "founder" cards: one per unit. Level 1 = that unit auto-buys; each level above 1 = x2 speed.
// Rare "logistics" cards: one per resource tab from Ore on; each level cuts the input it eats x0.8 (2 Dirt per Ore -> 1.6 -> 1.28 ...).
// Card portraits: original painted caricatures in src/img/cartoon/<slug>.webp. Historical and mythological figures keep
// their names; living people appear only as parodies (invented name, archetype art). Mapping + reasoning: PORTRAITS.md.
// slug: [name, epithet, flavor text]
export const PORTRAIT = {
  prometheus: ['Prometheus', '', 'Stole fire from the gods. The campfire is a tribute act.'],
  vitruvius: ['Vitruvius', '', 'Firmness, commodity, delight. Also: really good plumbing.'],
  thomas_edison: ['Thomas Edison', '', '1% inspiration, 99% patent filings.'],
  nikola_tesla: ['Nikola Tesla', '', 'Dreamed of free wireless power. Got a car brand named after him instead.'],
  herbert_hoover: ['Herbert Hoover', '', 'Mining engineer turned president. The dam outlasted the reviews.'],
  piero_ginori_conti: ['Piero Ginori Conti', '', 'Lit five light bulbs with a volcano in 1904. Show-off.'],
  bill_grates: ['Bill Grates', 'Patch-Tuesday Philanthropist', 'Have you tried turning the power grid off and on again?'],
  edmond_becquerel: ['Edmond Becquerel', '', 'Found the photovoltaic effect at 19. Solar panels took a while to catch up.'],
  lyman_spitzer: ['Lyman Spitzer', '', 'Proposed space telescopes in 1946. Everyone else needed 44 more years.'],
  paul_dirac: ['Paul Dirac', '', 'Said fewer words than equations. One of the equations predicted antimatter.'],
  freeman_dyson: ['Freeman Dyson', '', 'Why light one planet when you can wrap a whole star?'],
  nikolai_kardashev: ['Nikolai Kardashev', '', 'Ranks civilizations by power bill. We\'re not even Type I yet.'],
  gaia: ['Gaia', '', 'The original landowner. Still hasn\'t been paid rent.'],
  imhotep: ['Imhotep', '', 'First architect with a name. First pyramid with steps.'],
  warren_buffet_table: ['Warren Buffett', 'The Oracle of Omaha', 'Patient capital. Lasting value.'],
  benjamin_holt: ['Benjamin Holt', '', 'Saw tractors sinking in mud. Gave them caterpillar tracks.'],
  daniel_c_jackling: ['Daniel C. Jackling', '', 'Looked at a low-grade mountain and decided to just dig up all of it.'],
  michelangelo: ['Michelangelo', '', 'Every block of marble has a statue in it. And a quarry bill.'],
  marc_isambard_brunel: ['Marc Isambard Brunel', '', 'Learned tunnelling from a shipworm. Seriously.'],
  gutzon_borglum: ['Gutzon Borglum', '', 'Carved four faces into a mountain. Ran out of mountain for the bodies.'],
  edwin_drake: ['Edwin Drake', '', 'Drilled the first commercial oil well. Died broke. Classic.'],
  walter_munk: ['Walter Munk', '', 'The Einstein of the oceans. Knew every wave on a first-name basis.'],
  carl_sagan: ['Carl Sagan', '', 'Billions and billions of building materials.'],
  jules_verne: ['Jules Verne', '', 'Wrote the roadmap in 1865. Engineers have been shipping it ever since.'],
  hephaestus: ['Hephaestus', '', 'God of the forge. Hammers first, asks Zeus later.'],
  georgius_agricola: ['Georgius Agricola', '', 'Wrote the mining manual in 1556. Still has better diagrams than yours.'],
  andrew_carnegie: ['Andrew Carnegie', '', 'Made steel cheap, then gave away libraries to feel better about it.'],
  gina_rhinoheart: ['Gina Rhinoheart', 'Iron-Ore Dowager', 'Inherited a hole in the ground. Made it a much bigger hole.'],
  drew_thicket: ['Drew Thicket', 'Iron-to-Hydrogen Bushwhacker', 'Digs up the outback, then plants a tree on top to apologise.'],
  mork_cutafan: ['Mork Cutafan', 'Diamond-Pit Diplomat', 'Every carat comes with a forty-page sustainability report.'],
  malcom_mclean: ['Malcolm McLean', '', 'Invented the shipping container. Every box you own says thanks.'],
  ivan_glassberg: ['Ivan Glassberg', 'Commodity Kingpin', 'Buys low, sells everything.'],
  konstantin_tsiolkovsky: ['Konstantin Tsiolkovsky', '', 'Earth is the cradle of humanity. Nobody stays in the cradle forever.'],
  peter_diamond_hands: ['Peter Diamond-Hands', 'Abundance Evangelist', 'The asteroid belt is just a very spread-out quarry.'],
  neil_armstrong: ['Neil Armstrong', '', 'One small step, one giant sack of moon rocks.'],
  geoff_bayzos: ['Geoff Bayzos', 'Prime Overlord of Two-Day Shipping', 'Your rocket has shipped. Estimated arrival: orbit.'],
  jons_jacob_berzelius: ['Jöns Jacob Berzelius', '', 'Isolated silicon in 1824, then gave chemistry its letters.'],
  jan_czochralski: ['Jan Czochralski', '', 'Dipped his pen in molten tin by accident. Invented the crystal pull.'],
  frederick_terman: ['Frederick Terman', '', 'Told his students to start companies nearby. The valley took it literally.'],
  william_shockley: ['William Shockley', '', 'Co-invented the transistor, then drove his whole team out the door.'],
  robert_noyce: ['Robert Noyce', '', 'The Mayor of Silicon Valley. Shirtsleeves before it was cool.'],
  gordon_moore: ['Gordon Moore', '', 'Predicted doubling every two years. The chips took it personally.'],
  steve_jobs: ['Steve Jobs', '', 'One more thing... and it\'s chips.'],
  andy_grove: ['Andy Grove', '', 'Only the paranoid survive. He survived.'],
  fredo_fabin: ['Fredo Fab-in', 'Microchip Maestro', 'Put a whole computer on one chip, then asked for a smaller chip.'],
  gerard_k_o_neill: ['Gerard K. O\'Neill', '', 'Why live on a planet when you can build a nicer one in orbit?'],
  wernher_von_braun: ['Wernher von Braun', '', 'Got humans to the Moon with a slide rule and a very big candle.'],
  fred_hoyle: ['Fred Hoyle', '', 'Named the Big Bang to mock it. The name stuck anyway.'],
  pat_gelbringer: ['Pat Gelbringer', 'Foundry Prophet', 'Five nodes, four years, and a lot of prayer.'],
  maurice_chung: ['Maurice Chung', 'Fab Patriarch', 'Doesn\'t design anyone\'s chips. Makes everyone\'s chips.'],
  andy_checktolsheim: ['Andy Checktolsheim', 'Angel of the Blank Cheque', 'Wrote the check before the company existed.'],
  pieter_wink_ink: ['Pieter Wink-Ink', 'Lithography Lord', 'Sells the only machine that makes the machines. Delivery: 2031.'],
  leesa_soo: ['Leesa Soo', 'Queen of the Comeback', 'Took the underdog\'s chip and made it everyone\'s chip.'],
  kim_jeller: ['Kim Jeller', 'Wandering Chip Architect', 'Designs a legendary CPU, then leaves to design another one somewhere else.'],
  christo_almond: ['Christo Almond', 'Modem Maestro', 'Five bars in the desert. Zero bars in the elevator.'],
  rene_haze: ['René Haze', 'Instruction-Set Landlord', 'Owns no factories. Collects rent from every phone in your pocket.'],
  hawk_tanner: ['Hawk Tanner', 'Acquisition Raptor', 'Buys software companies the way you buy snacks.'],
  jon_qubitskill: ['Jon Qubitskill', 'Quantum Bet-Settler', 'Coined \'quantum supremacy\'. Still waiting on \'quantum adequacy\'.'],
  gwen_shotswell: ['Gwen Shotswell', 'Mission-Control Matriarch', 'The adult in the room. The room is on fire. The room is a rocket.'],
  moneyoshi_sun: ['Moneyoshi Sun', 'Vision Fund Visionary', 'Bet a hundred billion on the future. The future asked for change.'],
  lionus_thorvolts: ['Lionus Thorvolts', 'Kernel Curmudgeon', 'Your patch is wrong. Rewritten, rejected, then merged.'],
  michael_deli: ['Michael Deli', 'Beige-Box Butcher', 'Built to order: one PC, hold the bloatware.'],
  jensen_hwang: ['Jensen Hwang', 'Leather-Jacket Overlord', 'Buy more GPUs, save more money. Don\'t ask how.'],
  andy_jazzy: ['Andy Jazzy', 'Cloud Conductor', 'Rents you a computer by the second, bills you for eternity.'],
  sotya_noodella: ['Sotya Noodella', 'Cloud-First Zen Master', 'Empathy, growth mindset, and a forty-nine percent stake.'],
  larry_yachtison: ['Larry Yachtison', 'Database Sea Captain', 'Owns an island, a yacht, and your licensing audit.'],
  sundar_pitch_ai: ['Sundar Pitch-AI', 'Gentle Search Steward', 'Said \'AI\' 121 times in one keynote. Going for 122.'],
  mork_zuckerbot: ['Mork Zuckerbot', 'Metaverse Lizard-King', 'Moved fast, broke things, now sells the goggles to see them.'],
  barry_pagerank: ['Barry Pagerank', 'Moonshot Recluse', 'Organized the world\'s information, then built a flying car to escape it.'],
  sergio_brine: ['Sergio Brine', 'Rollerblading Moonshot Baron', 'Shows up to board meetings on rollerblades and smart glasses.'],
  geoff_deanly: ['Geoff Deanly', 'The Compiler Who Compiles Himself', 'Compilers don\'t warn him. He warns compilers.'],
  douglas_adams: ['Douglas Adams', '', 'Don\'t panic. And bring a towel to the data center.'],
  alan_turing: ['Alan Turing', '', 'Can a machine think? He bet yes.'],
  fay_fay_lee: ['Fay-Fay Lee', 'Godmother of the Labeled Pixel', 'Labeled fourteen million pictures so your phone knows what a cat is.'],
  ilya_safeskever: ['Ilya Safeskever', 'Feel-the-AGI Mystic', 'Can you feel the AGI? He can. Constantly.'],
  andrey_carpathian: ['Andrey Carpathian', 'Vibe-Coding Sensei', 'Codes by vibe. Vibes compile.'],
  dennis_hasabiscuit: ['Dennis Hasabiscuit', 'Protein-Folding Grandmaster', 'Solved Go, then biology. Next up: lunch.'],
  sam_alt_tab: ['Sam Alt-Tab', 'Hype-Cycle Shepherd', 'AGI is coming next year. It has been next year for a while.'],
  mario_amodelay: ['Mario Amo-Delay', 'Responsible-Scaling Monk', 'Will absolutely build the thing. Carefully. With a policy.'],
  geoff_hint_on: ['Geoff Hint-On', 'Regretful Godfather of AI', 'Spent forty years making it work. Now warns everyone that it works.'],
  yann_leconvnet: ['Yann LeConvnet', 'Contrarian of Convolutions', 'Language models are a dead end. Posted from his phone, via a language model.'],
  moose_solomon: ['Moose Solomon', 'Coming-Wave Surfer', 'Wrote a book warning about the wave, then bought a surfboard.'],
  ray_kurzweird: ['Ray Kurzweird', 'Singularity Timekeeper', 'Takes a hundred supplements a day so he\'s around for the big day.'],
  nik_bossdoom: ['Nik Bossdoom', 'Paperclip Prophet', 'Statistically, you are a simulation reading this card.'],
  yuri_gagarin: ['Yuri Gagarin', '', 'Poyekhali! Let\'s go!'],
  melon_tusk: ['Melon Tusk', 'Chief Meme Officer', 'Full self-driving to Mars. Next year. For sure.'],
  olaf_stapledon: ['Olaf Stapledon', '', 'Imagined the Star Maker in 1937. Sci-fi has been borrowing ever since.'],
  sergei_korolev: ['Sergei Korolev', '', 'The Chief Designer. Name classified, rockets very much not.'],
  bob_zoombrin: ['Bob Zoombrin', 'Mars-Direct Evangelist', 'Packed for Mars in 1990. Still standing by the door.'],
  stephen_hawking: ['Stephen Hawking', '', 'Proved black holes leak. Lost bets on purpose, for the fun of it.'],
  skip_wormthorn: ['Skip Wormthorn', 'Wormhole Consultant to Hollywood', 'Bent spacetime for a movie and picked up a Nobel on the side.'],
  edwin_hubble: ['Edwin Hubble', '', 'Noticed the universe is moving away from us. Took it personally.'],
  charles_messier: ['Charles Messier', '', 'Catalogued 110 things that aren\'t comets. Wanted comets.'],
  vera_rubin: ['Vera Rubin', '', 'Galaxies spin too fast. Something\'s missing. Dark matter, probably.'],
  gerard_de_vaucouleurs: ['Gérard de Vaucouleurs', '', 'Mapped the local supercluster. Your address just got longer.'],
  hugh_everett_iii: ['Hugh Everett III', '', 'In another universe, you already pulled this card.'],
  tom_cookbook: ['Tom Cookbook', 'Supply-Chain Maestro', 'One more thing: it\'s the same thing, in a new colour.'],
};
const LOGI = [
  ['ore_haulage', 'Terrace Hauler', 'A low-slung hopper for the steepest grades in the quarry.'],
  ['silicon_cassette', 'Quartz Cassette', 'Slots keep fragile wafers from touching in transit.'],
  ['chip_carrier', 'Die Carrier', 'A shock-isolated tray carries finished dies to assembly.'],
  ['compute_switch', 'Spine Switch', 'A shorter route between racks frees capacity for the next job.'],
  ['intelligence_relay', 'Inference Relay', 'Routes requests to idle nodes instead of spinning up new ones.'],
  ['orbital_tug', 'Apogee Tug', 'Reusable transfer craft make the last leg to orbit less expensive.'],
];
export const UNIT_PEOPLE = [
  ['prometheus', 'vitruvius', 'thomas_edison', 'nikola_tesla', 'herbert_hoover', 'piero_ginori_conti', 'bill_grates', 'edmond_becquerel', 'lyman_spitzer', 'paul_dirac', 'freeman_dyson', 'nikolai_kardashev'],
  ['gaia', 'imhotep', 'warren_buffet_table', 'benjamin_holt', 'daniel_c_jackling', 'michelangelo', 'marc_isambard_brunel', 'gutzon_borglum', 'edwin_drake', 'walter_munk', 'carl_sagan', 'jules_verne'],
  ['hephaestus', 'georgius_agricola', 'andrew_carnegie', 'gina_rhinoheart', 'drew_thicket', 'mork_cutafan', 'malcom_mclean', 'ivan_glassberg', 'konstantin_tsiolkovsky', 'peter_diamond_hands', 'neil_armstrong', 'geoff_bayzos'],
  ['jons_jacob_berzelius', 'jan_czochralski', 'frederick_terman', 'william_shockley', 'robert_noyce', 'gordon_moore', 'steve_jobs', 'andy_grove', 'fredo_fabin', 'gerard_k_o_neill', 'wernher_von_braun', 'fred_hoyle'],
  ['pat_gelbringer', 'maurice_chung', 'andy_checktolsheim', 'pieter_wink_ink', 'leesa_soo', 'kim_jeller', 'christo_almond', 'rene_haze', 'hawk_tanner', 'jon_qubitskill', 'gwen_shotswell', 'moneyoshi_sun'],
  ['lionus_thorvolts', 'michael_deli', 'jensen_hwang', 'andy_jazzy', 'sotya_noodella', 'larry_yachtison', 'sundar_pitch_ai', 'mork_zuckerbot', 'barry_pagerank', 'sergio_brine', 'geoff_deanly', 'douglas_adams'],
  ['alan_turing', 'fay_fay_lee', 'ilya_safeskever', 'andrey_carpathian', 'dennis_hasabiscuit', 'sam_alt_tab', 'mario_amodelay', 'geoff_hint_on', 'yann_leconvnet', 'moose_solomon', 'ray_kurzweird', 'nik_bossdoom'],
  ['yuri_gagarin', 'melon_tusk', 'olaf_stapledon', 'sergei_korolev', 'bob_zoombrin', 'stephen_hawking', 'skip_wormthorn', 'edwin_hubble', 'charles_messier', 'vera_rubin', 'gerard_de_vaucouleurs', 'hugh_everett_iii'],
];
const STUDIES = new Set(['lyman_spitzer', 'fredo_fabin', 'geoff_bayzos', 'sergei_korolev', 'hugh_everett_iii']);
const person = slug => { const [who, epithet, flavor] = PORTRAIT[slug]; return { who, epithet, flavor, img: STUDIES.has(slug) ? `studies/${slug}.svg` : `cartoon/${slug}.webp` }; };
export const cardId = (i, k) => `c${i}_${k}`;
// The very first pull is always Prometheus · Campfire (he brought fire); after that, random from the pool.
export const FIRST_CARD = 'c0_0';
// Discovery cards affect resource output only. Multiplying every tier would compound
// the same bonus up to twelve times in a single production chain.
const discoveries = [
  ['spark','rare',ENERGY,'First Spark','Critical chance','Energy gets +5% critical chance, then +1 point per level.'],
  ['dynamo','rare',ENERGY,'Dynamo','Energy','2× Energy, then +0.1× per level.'],
  ['forge','rare',ORE,'Blast Furnace','Ore','2× Ore, then +0.1× per level.'],
  ['wafer','rare',CHIP,'Wafer Scale','Chips','2× Chips, then +0.1× per level.'],
  ['wheel','legendary',ENERGY,'The Wheel','Unit costs','Units cost 15% less, then 1 point less per level.'],
  ['electricity','legendary',ENERGY,'Electricity','Critical power','All resources gain 2% critical chance. Critical hits gain +2× per level.'],
  ['transistor','legendary',CHIP,'Transistor','Chip efficiency','Each level cuts Silicon per Chip by 10%.'],
  ['internet','legendary',COMP,'The Internet','Automation','Each automated unit type adds 1% to resource output, plus 0.1 point per level.'],
  ['learning','legendary',AI,'Deep Learning','Intelligence','Each unique card adds 1% Intelligence per level.'],
  ['pyramid','epic',DIRT,'Great Pyramid','Offline time','+2 hours of offline earnings per level.'],
  ['library','epic',DIRT,'Library of Alexandria','Tier XP','+25% tier XP per level. Fractions carry over.'],
  ['apollo','epic',SPACE,'Apollo 11','New frontiers','Gain 60 seconds of Energy per level when opening a resource tab.'],
  ['collider','epic',ORE,'Large Hadron Collider','Extra cards','Each pack has a 5% chance per level to give one extra card.'],
  ['relativity','mythic',ENERGY,'Relativity','All resources','2× resource output, then +0.1× per level.'],
  ['gravity','mythic',ENERGY,'Gravity','Cycle speed','2× cycle speed, then +0.1× per level.'],
  ['evolution','mythic',DIRT,'Evolution','Collection','Every 10 unique cards add 10% resource output, plus 1 point per level.'],
  ['singularity','mythic',AI,'The Singularity','Legacy','Gain 50% more Legacy, then 5 points more per level. Rounded down.'],
  ['simulation','mythic',COMP,'The Simulation','Critical chance','All resources gain 5% critical chance, then +1 point per level.'],
].map(([id,rarity,i,who,subject,desc]) => ({id,rarity,i,who,subject,desc,title:who+' · '+subject,img:'discoveries/'+id+'.svg',flavor:''}));

const sets = [
  {name:'Age of Electricity', ids:['c0_2','c0_3','dynamo'], desc:'+25% Energy'},
  {name:'Silicon Valley', ids:['c3_4','c3_5','wafer'], desc:'+25% Chips'},
];
export const cardSets = s => sets.map(({name,ids,desc}) => ({name,desc:ids.map(id=>CARD[id].who).join(' + ')+' · '+desc,
  owned:ids.filter(id=>s.cards[id]).length,total:ids.length}));
const leveled = (s,id,first,step) => {
  const level = cardLevel(s,id);
  return level ? first + (level-1)*step : 0;
};
export const speedFactor = s => 1 + leveled(s,'gravity',1,.1);
function resourceFactor(s,i) {
  let factor = 1 + leveled(s,'relativity',1,.1);
  const specialist = i===ENERGY ? 'dynamo' : i===ORE ? 'forge' : i===CHIP ? 'wafer' : null;
  if (specialist) factor *= 1 + leveled(s,specialist,1,.1);
  const set = i===ENERGY ? sets[0] : i===CHIP ? sets[1] : null;
  if (set && set.ids.every(id=>s.cards[id])) factor *= 1.25;
  if (s.cards.internet) factor *= 1 + leveled(s,'internet',.01,.001)*Object.keys(s.cards).filter(id=>CARD[id]?.rarity==='common').length;
  if (s.cards.evolution) factor *= 1 + leveled(s,'evolution',.1,.01)*Math.floor(Object.keys(s.cards).length/10);
  if (i===AI && s.cards.learning) factor *= 1 + .01*cardLevel(s,'learning')*Object.keys(s.cards).length;
  return factor;
}
export const critChance = (s,i) => Math.min(.5,(i===ENERGY ? leveled(s,'spark',.05,.01) : 0)
  + (s.cards.electricity ? .02 : 0) + leveled(s,'simulation',.05,.01));
export const critPower = s => 5 + 2*cardLevel(s,'electricity');
const criticalEvents = new WeakMap();
export function takeCritical(s) {
  const hit = criticalEvents.get(s);
  criticalEvents.delete(s);
  return hit || null;
}
// Offline, warp and very fast batches use the mean. Keep live rolls bounded per frame.
function criticalFactor(s,i,count,rng) {
  const p = critChance(s,i), extra = critPower(s)-1;
  if (!p || !rng || count>32) return 1 + p*extra;
  let hits=0;
  for (let n=0;n<count;n++) if (rng()<p) hits++;
  return 1 + hits*extra/count;
}
function grantCard(s,id,record=true) {
  const before = cardLevel(s,id);
  s.cards[id] = (s.cards[id] || 0) + 1;
  const level = cardLevel(s,id), g = {id,up:level>before,level};
  if (record) { (s.pulls ||= []).push(g); if (s.pulls.length>200) s.pulls.shift(); }
  return g;
}
function founder(s,i,k) {
  if (s.units[i][k].lt(10)) return;
  s.discoveries=true;
  const id = cardId(i,k);
  if (!s.cards[id]) grantCard(s,id);
}
const premium = c => c.rarity==='legendary' || c.rarity==='mythic';
export const packsUntilLegendary = s => cardPool(s).rare.some(premium) ? 10-(s.dryPacks||0) : null;
function drawCard(s,rng,seen,modern,guarantee=false) {
  if (modern && !guarantee && !s.cards[FIRST_CARD]) return grantCard(s,FIRST_CARD);
  const {common,rare} = cardPool(s);
  const pool = [...common,...rare];
  const unused = pool.filter(c=>!seen.has(c.id));
  const available = unused.length ? unused : pool;
  if (!available.length) return null;
  const roll = rng();
  const rarity = roll<RARE_CHANCE ? 'rare' : roll<.19 ? 'legendary' : roll<.21 ? 'epic' : roll<.215 ? 'mythic' : 'common';
  let list = available.filter(c=>c.rarity===(guarantee && rarity!=='mythic' ? 'legendary' : rarity));
  if (guarantee && !list.length) list=available.filter(premium);
  if (!list.length) list = available.filter(c=>c.rarity==='common');
  // Exhaust lower grades first. A small early pool must not turn every third card into a Mythic.
  for (const fallback of ['rare','epic','legendary','mythic']) {
    if (list.length) break;
    list = available.filter(c=>c.rarity===fallback);
  }
  if (modern && list[0].rarity==='common') {
    const fresh = list.filter(c=>!s.cards[c.id]);
    if (fresh.length && rng()<NEW_BIAS) list=fresh;
  }
  return grantCard(s,list[Math.floor(rng()*list.length)].id,modern);
}
export function pullCard(s,rng=Math.random) { return drawCard(s,rng,new Set(),true); }
function drawPack(s,rng,modern=true) {
  const seen = new Set(), got = [], remaining = packsUntilLegendary(s);
  const size = PACK_SIZE + (s.cards.collider && rng()<.05*cardLevel(s,'collider') ? 1 : 0);
  for (let n=0;n<size;n++) {
    const g = drawCard(s,rng,seen,modern,n===0 && remaining===1);
    if (!g) break;
    seen.add(g.id); got.push(g);
  }
  if (remaining && got.length) s.dryPacks = got.some(g=>premium(CARD[g.id])) ? 0 : Math.min(9,(s.dryPacks||0)+1);
  return got;
}
export const CARDS = [
  ...discoveries,
  ...TABS.flatMap((t, i) => t.units.map((u, k) => { const p = person(UNIT_PEOPLE[i][k]);
    return { id: cardId(i, k), rarity: 'common', i, k, ...p, title: `${p.who} · ${u}`, desc: `Lv1: ${u} runs on its own. Each level after: x2 speed` }; })),
  ...TABS.map((t, i) => i).filter(i => i > DIRT).map((i, n) => { const [slug, who, flavor] = LOGI[n]; const p = { who, flavor, img: `logistics/${slug}.svg` };
    return { id: 'l' + i, rarity: 'rare', i, ...p, title: `${p.who} · ${TABS[i].cur} Logistics`, desc: `Each level: ${TABS[i].cur} uses x0.8 ${TABS[i - 1].cur}` }; }),
];
export const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));
// copies needed for level L: 1, 3, 6, 10, ... (L-th level costs L more copies)
export const levelOf = n => Math.min(MAX_CARD_LEVEL, Math.floor((Math.sqrt(8 * n + 1) - 1) / 2 + 1e-9));
export const copiesFor = L => L * (L + 1) / 2;
export const cardLevel = (s, id) => levelOf((s.cards && s.cards[id]) || 0);
export const packCost = s => Math.floor(10 * 1.35 ** (s.packs || 0));
export const PACK_SIZE = 3, RARE_CHANCE = 0.15, NEW_BIAS = 0.6;
// 📺 Ad pack: watch a rewarded ad for 3 free pulls (doesn't raise the XP pull cost). Ad rate limit is the global one.
export function adPack(s, rng = Math.random) { return drawPack(s, rng); }
// Cards stop dropping once maxed (Lv MAX_CARD_LEVEL = x2^(MAX-1) speed); the pool shrinks, so pulls always help.
export const MAX_CARD_LEVEL = 20;
export const isMaxed = (s, id) => cardLevel(s, id) >= MAX_CARD_LEVEL;
export const poolSize = s => { const p = cardPool(s); return p.common.length + p.rare.length; };
export function cardPool(s) {
  const common = CARDS.filter(c => c.rarity === 'common' && unitVisible(s, c.i, c.k) && !isMaxed(s, c.id));
  const rare = CARDS.filter(c => c.rarity !== 'common' && (!c.subject || s.discoveries) && tabUnlocked(s, c.i) && !isMaxed(s, c.id));
  return { common, rare };
}
export function openPack(s, rng = Math.random) {
  const c = packCost(s); if ((s.xp || 0) < c) return null;
  if (!poolSize(s)) return null;
  s.xp -= c; s.packs = (s.packs || 0) + 1;
  return drawPack(s, rng, false);
}
// Level-1 common cards auto-buy their unit: once a second, as many as 10% of current ⚡ affords.
function cardAuto(s, dt) {
  s.autoAcc = (s.autoAcc || 0) + dt; const n = Math.min(60, Math.floor(s.autoAcc)); s.autoAcc -= n;
  if (!n) return;
  for (const id in s.cards) { const c = CARD[id]; if (!c || c.rarity !== 'common' || cardLevel(s, id) < 1 || !canBuy(s, c.i, c.k)) continue;
    for (let r = 0; r < n; r++) { const m = maxAfford(s, c.i, c.k, s.cur[ENERGY].mul(0.1)); if (m > 0) buy(s, c.i, c.k, m); else break; } }
}
