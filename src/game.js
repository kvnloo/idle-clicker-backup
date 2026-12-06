// From Dirt to AI — Swarm Simulator-style incremental with one tab per AI-supply-chain component.
// Each tab has a currency (Dirt, Ore, Silicon, Chips, Compute, Intelligence, then Stars after Space Travel).
//  - Tier 1 of each tab are WORKERS. In the Dirt tab they dig dirt from nothing. In every later tab they
//    CONVERT the previous tab's currency into this one (e.g. Ore Miners turn 5 Dirt into 1 Ore per second).
//  - Tiers 2+ are INFRASTRUCTURE: each builds the tier below every second (Swarm Sim queen/nest chain).
// Every unit also uses 1 acre of Land (Swarm Sim larvae). Numbers mirror Swarm Sim's table:
//  tier1 1/s; tier2 costs 810 currency + 100 tier1, makes 2/s (shows at 10 tier1); tier3 72,900 + 1,000 tier2, 3/s.
// All amounts (currencies, units, land, costs, rates, multipliers, Legacy) are break_infinity Decimals, so numbers
// grow past 1e308 without hitting Infinity. Levels/counters (office, prod levels, research count...) stay plain numbers.
import Decimal from './vendor/break_infinity.esm.js';
export { Decimal };
const ZERO = new Decimal(0), ONE = new Decimal(1);
// Coerce anything (number, numeric string, Decimal, null/undefined/NaN) to a Decimal; junk becomes 0.
export const D = x => {
  if (x instanceof Decimal) return x;
  if (x == null || x === '' || (typeof x === 'number' && !isFinite(x))) return ZERO;
  const v = new Decimal(x);
  return isFinite(v.mantissa) && isFinite(v.exponent) ? v : ZERO;
};
const pw = (b, e) => Decimal.pow(b, e);
const finite = v => v instanceof Decimal && isFinite(v.mantissa) && isFinite(v.exponent);
// floor(a / b) for purchase counts. break_infinity's div is a x (1/b), so 810/810 = 0.9999999999999999 -> nudge up.
const fdiv = (a, b) => { const f = a.div(b).floor(); return b.mul(f.add(1)).lte(a) ? f.add(1) : f; };

export const RATIO = 2; // base input units consumed per output unit by converters
// Logistics upgrades (per converter tab): ratio x0.9 per level, floor 0.5. Paid in that tab's own currency.
export const ratio = (s, i) => Math.max(0.25, Math.max(0.5, RATIO * 0.9 ** ((s.logi && s.logi[i]) || 0)) * 0.9 ** treeLvl(s, 'logi') * (buffLeft(s, 'distill') > 0 ? 0.5 : 1));
export const logiCost = (s, i) => pw(4, (s.logi && s.logi[i]) || 0).mul(100).mul(pw(5, i - 2));
export const logiMaxed = (s, i) => ratio(s, i) <= 0.5;
export function upgradeLogistics(s, i) {
  if (!isConverter(i) || logiMaxed(s, i) || s.cur[i].lt(logiCost(s, i))) return false;
  s.cur[i] = s.cur[i].sub(logiCost(s, i)); (s.logi || (s.logi = Array(NT).fill(0)))[i]++; return true;
}
// Selling: each component has a market price (x4 per tab up the chain). With Sell on, 20% of the
// stock left over after consumers have eaten is sold every second.
export const price = i => pw(4, i - 1).mul(0.5);
export const SELL_RATE = 0.2;
export const toggleSell = (s, i) => { (s.sell || (s.sell = Array(NT).fill(false)))[i] = !s.sell[i]; return s.sell[i]; };
export function sellNow(s, i) { if (i < 1) return ZERO; const v = s.cur[i].mul(price(i)); s.cur[0] = s.cur[0].add(v); s.cur[i] = ZERO; return v; }
// Off-world land: Planets bought with Stars. Each planet adds +100% land income. Cost 1,000 x6 per planet.
export const planetCost = s => pw(6, s.planets || 0).mul(1e3);
export function colonize(s) { const si = TABS.findIndex(t => t.id === 'space'); if (!tabVisible(s, si) || s.cur[si].lt(planetCost(s))) return false; s.cur[si] = s.cur[si].sub(planetCost(s)); s.planets = (s.planets || 0) + 1; return true; }
export const TABS = [
  { id: 'money', cur: 'Money',        units: ['Workers', 'Managers', 'Companies', 'Conglomerates', 'Banks', 'Hedge Funds', 'Stock Exchanges', 'Central Banks', 'Trade Blocs', 'World Bank', 'Global Treasury', 'Galactic Reserve'] },
  { id: 'dirt',  cur: 'Dirt',         units: ['Diggers', 'Dig Crews', 'Excavation Firms', 'Bulldozers', 'Strip Mines', 'Quarries', 'Tunnel Borers', 'Mountain Movers', 'Crust Drills', 'Mantle Taps', 'Planet Shapers', 'Core Extractors'] },
  { id: 'ore',   cur: 'Ore',          units: ['Ore Miners', 'Mine Shafts', 'Mining Towns', 'Smelters', 'Ore Trains', 'Mega Mines', 'Ore Ports', 'Deep Mines', 'Asteroid Tugs', 'Belt Miners', 'Moon Mines', 'Planet Crackers'] },
  { id: 'si',    cur: 'Silicon',      units: ['Refiners', 'Refineries', 'Industrial Parks', 'Crystal Growers', 'Wafer Plants', 'Purity Labs', 'Silicon Valleys', 'Clean Rooms', 'Isotope Sorters', 'Zero-G Refineries', 'Orbital Furnaces', 'Stellar Forges'] },
  { id: 'chip',  cur: 'Chips',        units: ['Fab Techs', 'Chip Fabs', 'Foundry Cities', 'EUV Lines', 'Mega Fabs', 'Fab Clusters', 'Chiplet Hubs', 'Photonics Fabs', 'Atomic Printers', 'Quantum Fabs', 'Orbital Fabs', 'Dyson Fabs'] },
  { id: 'comp',  cur: 'Compute',      units: ['Sysadmins', 'Server Racks', 'Data Centers', 'Hyperscalers', 'Supercomputers', 'Compute Grids', 'Undersea DCs', 'Arctic DCs', 'Orbital DCs', 'Lunar DCs', 'Matrioshka Shells', 'Planet Computers'] },
  { id: 'ai',    cur: 'Intelligence', units: ['Researchers', 'AI Labs', 'Frontier Models', 'Agent Swarms', 'AGI Prototypes', 'AGI', 'ASI Seeds', 'ASI', 'Mind Clusters', 'Hive Minds', 'World Minds', 'Godlike AI'] },
  { id: 'space', cur: 'Stars',        units: ['Astronauts', 'Starships', 'Dyson Swarms', 'Space Stations', 'Colony Ships', 'Star Lifters', 'Wormhole Gates', 'Galactic Hubs', 'Star Clusters', 'Galaxies', 'Superclusters', 'Universes'], needs: 'space' },
];
export const NT = TABS.length, TIERS = 12; // 12 tiers per tab, each builds the one below
export const AI = TABS.findIndex(t => t.id === 'ai');
export const isConverter = i => i >= 2; // Ore and up eat the previous component; Money and Dirt come from nothing
// Money is the base currency (Swarm Sim's meat): EVERY unit is paid in Money + 1 acre (+ tier-below units).
// Money tab = Swarm Sim drone/queen/nest numbers exactly. Each later tab's prices scale by 5x per tab.
export const scale = i => pw(5, i);
export const workerCost = i => scale(i).mul(10);
export const unitCost = (i, k) => (k === 0 ? new Decimal(10) : pw(90, k - 1).mul(810)).mul(scale(i)); // money: 10, 810, 72,900
export const prevCost = k => (k === 0 ? ZERO : pw(10, k + 1));                                         // 0, 100, 1000
export const showAt = k => (k === 1 ? 10 : 5); // next tier appears at this many of the one below
export const baseRate = k => k + 1;            // 1, 2, 3

// AI Research: every purchase rolls a random breakthrough, forever. Cost x3 each time.
// Kinds: boost one unit's output, boost a whole tab, boost land, boost everything; Space Travel can roll once after 3 finds.
const TAB_FLAVOR = ['Automation', 'Excavation', 'Metallurgy', 'Purification', 'Lithography', 'Cooling', 'Alignment', 'Warp'];
export function rollBreakthrough(s, rng = Math.random) {
  const r = rng();
  const visTabs = TABS.map((_, i) => i).filter(i => tabVisible(s, i));
  const pick = arr => arr[Math.floor(rng() * arr.length)];
  if (!s.found.includes('space') && s.research >= 3 && r < 0.25) return { kind: 'space', name: 'Space Travel', desc: 'Unlocks the Stars tab' };
  if (r < 0.55) { const i = pick(visTabs), k = Math.floor(rng() * TIERS), m = pick([2, 2, 3, 5]);
    return { kind: 'unit', i, k, mult: m, name: `${TAB_FLAVOR[i]} breakthrough`, desc: `${TABS[i].units[k]} output x${m}` }; }
  if (r < 0.8) { const i = pick(visTabs), m = pick([1.5, 2, 2]);
    return { kind: 'tab', i, mult: m, name: `${TABS[i].cur} paradigm shift`, desc: `Everything in the ${TABS[i].cur} tab x${m}` }; }
  if (r < 0.92) return { kind: 'land', mult: 2, name: 'Terraforming', desc: 'Land income x2' };
  return { kind: 'all', mult: 1.5, name: 'Scaling law', desc: 'All production x1.5' };
}
export const bonus = s => s.bonus || (s.bonus = { unit: grid(ONE), tab: Array(NT).fill(ONE), land: ONE, all: ONE });
export function applyBreakthrough(s, b) {
  const B = bonus(s);
  if (b.kind === 'space') s.found.push('space');
  if (b.kind === 'unit') B.unit[b.i][b.k] = B.unit[b.i][b.k].mul(b.mult);
  if (b.kind === 'tab') B.tab[b.i] = B.tab[b.i].mul(b.mult);
  if (b.kind === 'land') B.land = B.land.mul(b.mult);
  if (b.kind === 'all') B.all = B.all.mul(b.mult);
  s.research++;
  (s.history || (s.history = [])).unshift(`${b.name}: ${b.desc}`);
  (s.bt || (s.bt = [])).push({ kind: b.kind, i: b.i, k: b.k, mult: b.mult, text: b.desc, n: s.research });
  s.history.length = Math.min(s.history.length, 50);
}

// Prestige ("Singularity"): reset everything except prestige for Legacy points.
// Points = floor(10 x log10(1 + Intelligence earned this run / 10,000)) — logarithmic, so it can't explode.
export const prestigeGain = s => new Decimal(Math.floor(10 * D(s.intelEarned).div(1e4).add(1).log10()));
// All-production multiplier = 1.05^effective Legacy. Effective Legacy is all-time Legacy up to LEGACY_SOFT, then only
// grows logarithmically (S x (1 + ln(L/S))), so the multiplier is ~(L/100)^4.9 past the knee: the first few
// prestiges feel strong (100 Legacy = x131) but 10x more Legacy is "only" ~x80 more production, not x10^20.
export const LEGACY_SOFT = 100;
export const legacyEff = L => (L <= LEGACY_SOFT ? L : LEGACY_SOFT * (1 + Math.log(L / LEGACY_SOFT)));
const legacyEffInv = E => (E <= LEGACY_SOFT ? E : LEGACY_SOFT * Math.exp(E / LEGACY_SOFT - 1));
const legacyTotal = s => D(s.legacyTotal != null ? s.legacyTotal : s.legacy);
export const prestigeMult = s => pw(1.05, legacyEff(Math.max(0, legacyTotal(s).toNumber())));
export function prestige(s) {
  const gain = prestigeGain(s);
  if (gain.lt(1)) return false;
  const fresh = newState();
  fresh.legacy = D(s.legacy).add(gain);            // unspent, for the Legacy tree
  fresh.legacyTotal = legacyTotal(s).add(gain);    // all-time, drives the multiplier
  fresh.prestiges = (s.prestiges || 0) + 1;
  fresh.tree = { ...(s.tree || {}) }; fresh.ach = { ...(s.ach || {}) }; // permanent
  applyHeadStart(fresh);
  Object.keys(s).forEach(k => delete s[k]);
  Object.assign(s, fresh);
  return true;
}
// ---- Legacy tree (permanent, bought with unspent Legacy) -----------------------------------------
const c = v => () => new Decimal(v);
export const TREE = [
  { id: 'head',    name: 'Head Start',         desc: 'Start every run with $50k and 200 Workers',          max: 1,  cost: c(2) },
  { id: 'auto',    name: 'Auto-Balance',       desc: 'Each second, hires at your worst bottleneck using 25% of your Money/s and acres/s income (toggle)',                      max: 1,  cost: c(4) },
  { id: 'autoInf', name: 'Auto-Build',         desc: 'Buys units in every tab (highest tiers first) using 25% of your Money/s and acres/s income (toggle)', max: 1, cost: c(10) },
  { id: 'logi',    name: 'Supply Chains',      desc: 'All conversion ratios x0.9 per level',               max: 5,  cost: l => pw(2, l).mul(3) },
  { id: 'land',    name: 'Land Grants',        desc: '+2 base acres/s per level',                          max: 10, cost: l => new Decimal(1 + l) },
  { id: 'power',   name: 'Grid Capacity',      desc: '+50 max Power per level',                            max: 10, cost: l => pw(2, l).mul(2) },
  { id: 'autoUp',  name: 'Auto-Upgrade',       desc: 'Every 5s, buys all affordable Output + Logistics upgrades in every tab, plus Land Offices/Expansions costing under 10% of your Money (toggle)', max: 1, cost: c(15) },
  { id: 'cheapR',  name: 'Open Research',      desc: 'AI Research costs x0.5',                             max: 1,  cost: c(5) },
  // ---- endless upgrades (Idle Slayer-style: always something to buy) ----
  { id: 'compound', name: 'Compound Interest',  desc: 'All production x2 per level',                        max: Infinity, cost: l => pw(10, l).mul(10) },
  ...TABS.map((t, i) => ({ id: 'm_' + t.id, name: `${t.cur} Mastery`, desc: `Everything in the ${t.cur} tab x3 per level`, max: Infinity, cost: l => pw(6, l).mul(5 * 2 ** i) })),
  { id: 'terra',    name: 'Terraforming Corps', desc: 'Land income x1.5 per level',                         max: Infinity, cost: l => pw(5, l).mul(8) },
  { id: 'eureka',   name: 'Eureka Moments',     desc: 'Every breakthrough multiplier x1.25 per level',      max: Infinity, cost: l => pw(12, l).mul(50) },
  { id: 'grid2',    name: 'Fusion Grid',        desc: 'Power regen x1.5 per level',                         max: Infinity, cost: l => pw(7, l).mul(20) },
  { id: 'offline',  name: 'Night Shift',        desc: '+4h offline progress cap per level (base 8h)',       max: 10,       cost: l => pw(4, l).mul(15) },
  { id: 'fastR',    name: 'Peer Review',        desc: 'AI Research costs x0.7 per level',                   max: 20,       cost: l => pw(5, l).mul(30) },
  { id: 'seed',     name: 'Seed Round',         desc: 'Start each run with x10 more Money per level',       max: Infinity, cost: l => pw(8, l).mul(6) },
];
// production multiplier from the Legacy tree for tab i
export const treeMult = (s, i) => pw(2, treeLvl(s, 'compound')).mul(pw(3, treeLvl(s, 'm_' + TABS[i].id)));
export const eurekaMult = s => pw(1.25, treeLvl(s, 'eureka'));
const isToggle = id => ['auto', 'autoInf', 'autoUp'].includes(id);
// buy the cheapest affordable tree node repeatedly
export function buyAllTree(s) { let n = 0; for (;;) { let best = null;
  for (const t of TREE) if (isToggle(t.id) ? !treeLvl(s, t.id) : treeLvl(s, t.id) < t.max) { const c = treeCost(s, t.id); if (c.lte(D(s.legacy)) && (!best || c.lt(best.c))) best = { id: t.id, c }; }
  if (!best || !buyTree(s, best.id) || ++n > 5000) return n; } }
export const treeLvl = (s, id) => (s.tree && s.tree[id]) || 0;
export const treeCost = (s, id) => TREE.find(t => t.id === id).cost(treeLvl(s, id));
export function buyTree(s, id) {
  const n = TREE.find(t => t.id === id); if (!n || treeLvl(s, id) >= n.max) return false;
  const c = treeCost(s, id); if (D(s.legacy).lt(c)) return false;
  s.legacy = D(s.legacy).sub(c); (s.tree || (s.tree = {}))[id] = treeLvl(s, id) + 1;
  if (id === 'head') applyHeadStart(s);
  return true;
}
// Find the most upstream bottleneck: a tab making less than the next tab's workers want.
export function bottleneck(s) {
  for (let i = 1; i < NT - 1; i++) {
    if (!tabVisible(s, i) || !tabVisible(s, i + 1) || !isConverter(i + 1)) continue;
    const want = workerOut(s, i + 1).mul(ratio(s, i + 1)), make = workerOut(s, i);
    if (want.gt(make.mul(1.0001))) return { i, need: want.sub(make).div(rate(s, i, 0)).ceil() };
  }
  return null;
}
// How many of (i,k) fit in the remaining auto budget (no budget = whatever you can afford).
export function budgetN(s, i, k) {
  const B = s.autoBudget; if (!B) return maxBuy(s, i, k);
  return Decimal.max(0, Decimal.min(fdiv(B.money, unitCost(i, k)), B.land.floor()));
}
const spendBudget = (s, i, k, n) => { if (s.autoBudget) { s.autoBudget.money = s.autoBudget.money.sub(unitCost(i, k).mul(n)); s.autoBudget.land = s.autoBudget.land.sub(n); } };
export function autoBalance(s) {
  const b = bottleneck(s);
  // no bottleneck: grow the furthest tab you have
  let i = b ? b.i : [...Array(NT).keys()].filter(j => tabVisible(s, j) && !TABS[j].needs).pop();
  const afford = budgetN(s, i, 0);
  const n = buy(s, i, 0, b ? Decimal.min(b.need, afford) : afford);
  spendBudget(s, i, 0, n); return n;
}
export const toggleAuto = (s, id) => { (s.autoOff || (s.autoOff = {}))[id] = !s.autoOff[id]; return !s.autoOff[id]; };
export function applyHeadStart(s) { if (treeLvl(s, 'head') && !s.headApplied) { s.cur[0] = s.cur[0].add(pw(10, treeLvl(s, 'seed')).mul(5e4)); s.units[0][0] = s.units[0][0].add(200); s.headApplied = true; } }

// ---- Power & abilities (Swarm Sim energy) ------------------------------------------------------------
// Power comes from Compute you hold: 0.2 x log10(1 + Compute) per second, capped. Power itself is a small number.
export const COMP = TABS.findIndex(t => t.id === 'comp');
export const powerCap = s => 100 + 50 * treeLvl(s, 'power');
export const powerRate = s => (tabVisible(s, COMP) ? 0.2 * s.cur[COMP].add(1).log10() * 1.5 ** treeLvl(s, 'grid2') : 0);
export const ABILITIES = [
  { id: 'overclock', name: 'Overclock',   desc: 'Instantly gain 5 minutes of production (5 min cooldown)', cost: 60, cd: 300 },
  { id: 'fork',      name: 'Fork Models', desc: 'Intelligence output x3 for 2 minutes',    cost: 40, dur: 120, cd: 180 },
  { id: 'distill',   name: 'Distill',     desc: 'All conversion ratios halved for 2 minutes', cost: 30, dur: 120, cd: 180 },
];
export const buffLeft = (s, id) => Math.max(0, ((s.buffs && s.buffs[id]) || 0) - (s.clock || 0));
export const cooldownLeft = (s, id) => Math.max(0, ((s.cd && s.cd[id]) || 0) - (s.clock || 0));
export function useAbility(s, id) {
  const a = ABILITIES.find(x => x.id === id); if (!a || (s.power || 0) < a.cost || cooldownLeft(s, id) > 0) return false;
  s.power -= a.cost; s.abilitiesUsed = (s.abilitiesUsed || 0) + 1;
  if (id === 'overclock') { const c0 = s.clock || 0; for (let n = 0; n < 60; n++) tick(s, 5, true); s.clock = c0; } // 5 minutes, doesn't skip cooldowns
  else (s.buffs || (s.buffs = {}))[id] = (s.clock || 0) + a.dur;
  (s.cd || (s.cd = {}))[id] = (s.clock || 0) + a.cd;
  return true;
}

// ---- Achievements: each = +2% all production, permanent ---------------------------------------------
const tot = s => s.units.flat().reduce((a, b) => a.add(b), ZERO);
export const ACHIEVEMENTS = [
  ['first_worker', '👷 First Hire', 'Hire a Worker', s => s.units[0][0].gte(1)],
  ['manager', '📋 Middle Management', 'Get a Manager', s => s.units[0][1].gte(1)],
  ['company', '🏢 Incorporated', 'Found a Company', s => s.units[0][2].gte(1)],
  ['m1', '💰 Millionaire', 'Hold $1M', s => s.cur[0].gte(1e6)],
  ['b1', '💎 Billionaire', 'Hold $1B', s => s.cur[0].gte(1e9)],
  ['t1', '🏦 Trillionaire', 'Hold $1T', s => s.cur[0].gte(1e12)],
  ['dirt', '🪏 Ground Breaking', 'Dig your first Dirt', s => s.cur[1].gte(1)],
  ['ore', '⛏️ Strike Ore', 'Produce Ore', s => s.cur[2].gte(1)],
  ['si', '🧪 Pure Silicon', 'Produce Silicon', s => s.cur[3].gte(1)],
  ['chip', '🔲 Tape-Out', 'Produce your first Chip', s => s.cur[4].gte(1)],
  ['comp', '🖥️ Online', 'Produce Compute', s => s.cur[5].gte(1)],
  ['intel', '🧠 It Thinks', 'Produce Intelligence', s => s.cur[6].gte(1)],
  ['comp1m', '⚡ Megawatt', 'Hold 1M Compute', s => s.cur[5].gte(1e6)],
  ['research1', '🔬 Eureka', 'Make an AI breakthrough', s => s.research >= 1],
  ['research10', '📚 Research Lab', '10 breakthroughs in one run', s => s.research >= 10],
  ['research25', '🧬 Singularity Near', '25 breakthroughs in one run', s => s.research >= 25],
  ['space', '🚀 Liftoff', 'Discover Space Travel', s => s.found.includes('space')],
  ['planet', '🪐 Colonist', 'Colonize a planet', s => (s.planets || 0) >= 1],
  ['planet5', '🌌 Galactic', 'Colonize 5 planets', s => (s.planets || 0) >= 5],
  ['acres1k', '🗺️ Landlord', 'Hold 1,000 acres', s => s.land.gte(1e3)],
  ['units1m', '🐜 Swarm', 'Own 1M units total', s => tot(s).gte(1e6)],
  ['logi', '🚚 Just In Time', 'Buy a Logistics upgrade', s => (s.logi || []).some(x => x > 0)],
  ['seller', '🛒 Open for Business', 'Turn on Auto-sell', s => (s.sell || []).some(Boolean)],
  ['ability', '🔋 Power User', 'Use an ability', s => (s.abilitiesUsed || 0) >= 1],
  ['ability25', '⚙️ Overclocker', 'Use 25 abilities', s => (s.abilitiesUsed || 0) >= 25],
  ['prestige', '♾️ Singularity', 'Prestige once', s => (s.prestiges || 0) >= 1],
  ['prestige5', '🌀 Eternal Return', 'Prestige 5 times', s => (s.prestiges || 0) >= 5],
  ['tree', '🌳 Roots', 'Buy a Legacy upgrade', s => Object.keys(s.tree || {}).length >= 1],
].map(([id, name, desc, test]) => ({ id, name, desc, test }));
export const achMult = s => new Decimal(1 + 0.02 * Object.keys(s.ach || {}).length);
export function checkAchievements(s) {
  if (s.noAch) return [];
  const fresh = [];
  for (const a of ACHIEVEMENTS) if (!(s.ach && s.ach[a.id]) && a.test(s)) { (s.ach || (s.ach = {}))[a.id] = Date.now(); fresh.push(a); }
  if (fresh.length) (s.toasts || (s.toasts = [])).push(...fresh.map(a => a.id));
  return fresh;
}

const grid = v => Array.from({ length: NT }, () => Array(TIERS).fill(v));

export function newState() {
  const cur = Array(NT).fill(ZERO); cur[0] = new Decimal(35); // Swarm Sim: 35 meat ($35), 10 larvae
  return { cur, land: new Decimal(10), units: grid(ZERO), seen: grid(false), prod: grid(0),
    office: 0, expansion: 0, clickLvl: 0, found: [], research: 0, intelEarned: ZERO, legacy: ZERO, legacyTotal: ZERO, prestiges: 0,
    starved: Array(NT).fill(false), t: Date.now(), rebalanced1: true, rebalanced2: true };
}

// ---- visibility -------------------------------------------------------------------------------
export function tabVisible(s, i) {
  if (i === 0) return true;
  if (TABS[i].needs) return s.found.includes(TABS[i].needs);
  // Next component appears once you could afford a few of its workers.
  if (!s.seen[i][0] && tabVisible(s, i - 1) && (i === 1 ? s.cur[0].gte(workerCost(1).div(2)) : s.cur[i - 1].gte(50))) s.seen[i][0] = true;
  return s.seen[i][0];
}
export function unitVisible(s, i, k) {
  if (!tabVisible(s, i)) return false;
  if (k === 0) return true;
  if (!s.seen[i][k] && unitVisible(s, i, k - 1) && s.units[i][k - 1].gte(showAt(k))) s.seen[i][k] = true;
  return s.seen[i][k];
}

// ---- land -------------------------------------------------------------------------------------
export const landRate = s => new Decimal(1 + s.office + 2 * treeLvl(s, 'land')).mul(pw(1.1, s.expansion)).mul(bonus(s).land).mul(1 + (s.planets || 0)).mul(pw(1.5, treeLvl(s, 'terra')));
export const OFFICE = { base: 300, r: 4 }, EXPANSION = { base: 1e4, r: 2.45 };
export const officeCost = s => pw(OFFICE.r, s.office).mul(OFFICE.base);
export const expansionCost = s => pw(EXPANSION.r, s.expansion).mul(EXPANSION.base).ceil();
// Total price of the next n levels of a geometric cost (base x r^level), rounded up like single purchases.
const geoSum = (g, lvl, n) => (n <= 0 ? ZERO : n === 1 ? pw(g.r, lvl).mul(g.base).ceil() : pw(g.r, lvl).mul(g.base).mul(pw(g.r, n).sub(1)).div(g.r - 1).ceil());
// How many levels `money` buys, starting at level `lvl` (closed form, then nudged to absorb float error).
export function geoAfford(g, lvl, money) {
  money = D(money);
  const first = pw(g.r, lvl).mul(g.base); if (money.lt(first)) return 0;
  let n = Math.max(0, Math.floor(money.mul(g.r - 1).div(first).add(1).log10() / Math.log10(g.r)));
  while (n > 0 && geoSum(g, lvl, n).gt(money)) n--;
  while (geoSum(g, lvl, n + 1).lte(money)) n++;
  return n;
}
export const officeMax = s => geoAfford(OFFICE, s.office, s.cur[0]);
export const expansionMax = s => geoAfford(EXPANSION, s.expansion, s.cur[0]);
const buyGeo = (s, g, key) => { const n = geoAfford(g, s[key], s.cur[0]); if (!n) return 0;
  s.cur[0] = Decimal.max(0, s.cur[0].sub(geoSum(g, s[key], n))); s[key] += n; return n; };
export const buyMaxOffice = s => buyGeo(s, OFFICE, 'office');
export const buyMaxExpansion = s => buyGeo(s, EXPANSION, 'expansion');
// Auto-Upgrade for land: keep buying a level while it costs <= 10% of current Money
export function autoLand(s) { let n = 0;
  while (n < 1000 && officeCost(s).lte(s.cur[0].mul(0.1)) && upgradeOffice(s)) n++;
  while (n < 2000 && expansionCost(s).lte(s.cur[0].mul(0.1)) && upgradeExpansion(s)) n++;
  return n; }
export function buyMaxProd(s, i, k) { let n = 0; while (n < 1000 && upgradeProd(s, i, k)) n++; return n; }

// ---- units ------------------------------------------------------------------------------------
// Which currency pays for unit (i,k): everything is paid in Money.
export const payCur = () => 0;
// Breakdown of every multiplier on unit (i,k), for the UI.
export function rateParts(s, i, k) {
  const B = bonus(s);
  return { base: new Decimal(baseRate(k)), output: pw(2, s.prod[i][k]), unit: B.unit[i][k], tab: B.tab[i], all: B.all, legacy: prestigeMult(s),
    tree: s.research ? treeMult(s, i).mul(eurekaMult(s)) : treeMult(s, i), ach: achMult(s), fork: new Decimal(i === AI && buffLeft(s, 'fork') > 0 ? 3 : 1) };
}
export const breakthroughsFor = (s, i) => (s.bt || []).filter(b => b.i === i || b.kind === 'all');
// Everything except base/output/unit is shared by the whole tab; tick() caches it (it can't change mid-tick).
const tabMult = (s, i) => { const P = rateParts(s, i, 0); return P.tab.mul(P.all).mul(P.tree).mul(P.legacy).mul(P.ach).mul(P.fork); };
let RC = null; // { s, m: [] } while a tick is running
export const rate = (s, i, k) => {
  const m = RC && RC.s === s ? RC.m[i] || (RC.m[i] = tabMult(s, i)) : tabMult(s, i);
  return pw(2, s.prod[i][k]).mul(baseRate(k)).mul(bonus(s).unit[i][k]).mul(m);
};
export const amountOf = (s, i, k) => s.units[i][k];

export function maxBuy(s, i, k) {
  if (!unitVisible(s, i, k)) return ZERO;
  let n = Decimal.min(fdiv(s.cur[payCur(i, k)], unitCost(i, k)), s.land.floor());
  if (k > 0) n = Decimal.min(n, fdiv(s.units[i][k - 1], prevCost(k)));
  return Decimal.max(0, n);
}
// want: a count (number or Decimal); Infinity = buy max.
export function buy(s, i, k, want = 1) {
  const mb = maxBuy(s, i, k);
  const n = want === Infinity ? mb : Decimal.min(D(want).floor(), mb);
  if (n.lte(0)) return ZERO;
  s.cur[payCur(i, k)] = Decimal.max(0, s.cur[payCur(i, k)].sub(unitCost(i, k).mul(n)));
  s.land = Decimal.max(0, s.land.sub(n));
  if (k > 0) s.units[i][k - 1] = Decimal.max(0, s.units[i][k - 1].sub(prevCost(k).mul(n)));
  s.units[i][k] = s.units[i][k].add(n);
  return n;
}

// ---- upgrades --------------------------------------------------------------------------------
// Output x2: paid in the unit itself. Cheaper than Swarm Sim (66 x666/level) so higher levels stay reachable:
// 25 x8 per level, shows at 25 owned.
// AdCap-style spacing: each level's cost multiplier itself grows (exponent is quadratic), so levels get
// rarer as you go: L1 25, L5 ~2.5e10, L10 ~2.5e35, L20 ~2.5e120.
export const prodCost = (s, i, k) => { const l = s.prod[i][k]; return pw(10, l + 0.5 * l * l).mul(25); };
export const prodVisible = (s, i, k) => unitVisible(s, i, k) && (s.prod[i][k] > 0 || s.units[i][k].gte(25));
export const researchCost = s => pw(3, s.research).mul(1e3).mul(treeLvl(s, 'cheapR') ? 0.5 : 1).mul(pw(0.7, treeLvl(s, 'fastR'))); // Intelligence

const payCurr = (s, i, c) => { if (s.cur[i].lt(c)) return false; s.cur[i] = s.cur[i].sub(c); return true; };
const payUnit = (s, i, k, c) => { if (s.units[i][k].lt(c)) return false; s.units[i][k] = s.units[i][k].sub(c); return true; };
export const upgradeOffice = s => payCurr(s, 0, officeCost(s)) && ++s.office > 0;
export const upgradeExpansion = s => payCurr(s, 0, expansionCost(s)) && ++s.expansion > 0;
export const upgradeProd = (s, i, k) => prodVisible(s, i, k) && payUnit(s, i, k, prodCost(s, i, k)) && ++s.prod[i][k] > 0;
// Buy every affordable Output upgrade (cheapest first) — Swarm Sim's "buy all upgrades"
export function buyAllUpgrades(s, only = null) {
  let n = 0, again = true;
  while (again) { again = false; let best = null;
    for (let i = 0; i < NT; i++) { if (only != null && i !== only) continue;
      for (let k = 0; k < TIERS; k++) if (prodVisible(s, i, k) && s.units[i][k].gte(prodCost(s, i, k))) { const c = prodCost(s, i, k).div(Decimal.max(1, s.units[i][k])); if (!best || c.lt(best.c)) best = { i, k, c }; } }
    if (best && upgradeProd(s, best.i, best.k)) { n++; again = n < 500; } }
  // also Logistics on each converter tab
  for (let i = 0; i < NT; i++) { if (only != null && i !== only) continue; let g = 0; while (g++ < 200 && upgradeLogistics(s, i)) n++; }
  return n;
}
export function research(s, rng = Math.random) {
  if (!tabVisible(s, AI) || !payCurr(s, AI, researchCost(s))) return null;
  const b = rollBreakthrough(s, rng);
  applyBreakthrough(s, b);
  return b;
}

// ---- rates shown in the UI -------------------------------------------------------------------
// Desired currency output per second of tab i (before any input shortage).
export const workerOut = (s, i) => s.units[i][0].mul(rate(s, i, 0));
// Net currency change per second, measured over the last tick.
export const curNet = (s, i) => (s.netS ? s.netS[i] : s.net ? s.net[i] : ZERO);
export const unitGain = (s, i, k) => (k + 1 < TIERS && unitVisible(s, i, k + 1) ? s.units[i][k + 1].mul(rate(s, i, k + 1)) : ZERO);

// ---- save / load ------------------------------------------------------------------------------
// No upper cap any more (Decimals don't overflow) — only non-negative, finite clamping.
const fix = v => { const x = D(v); return x.lt(0) ? ZERO : x; };
const fixMult = v => Decimal.max(1, fix(v));
export function sanitize(s) {
  s.cur = s.cur.map(fix); s.land = fix(s.land); s.power = Math.min(Math.max(0, +s.power || 0), powerCap(s));
  s.units = s.units.map(r => r.map(fix));
  if (s.bonus) { s.bonus.unit = s.bonus.unit.map(r => r.map(fixMult)); s.bonus.tab = s.bonus.tab.map(fixMult); for (const k of ['land', 'all']) s.bonus[k] = fixMult(s.bonus[k]); }
  s.legacy = fix(s.legacy); s.intelEarned = fix(s.intelEarned);
  s.legacyTotal = s.legacyTotal != null ? fix(s.legacyTotal) : s.legacy;
  s.netS = null; s.effS = null; s.net = null; s.soldPerSec = null; s.autoBudget = null;
  unstick(s);
}
// Decimals serialize as strings via their toJSON.
export const serialize = s => JSON.stringify(s);
// Parsed save (old numeric saves, or string-Decimal saves) -> playable state.
export function load(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cur)) return newState();
  const s = raw;
  // saves from 3-tier versions
  for (const key of ['units', 'seen', 'prod']) if (s[key]) s[key] = s[key].map(row => { const r = [...row]; while (r.length < TIERS) r.push(key === 'seen' ? false : 0); return r; });
  if (s.bonus && s.bonus.unit) s.bonus.unit = s.bonus.unit.map(row => { const r = [...row]; while (r.length < TIERS) r.push(1); return r; });
  // rebalance 1: Legacy from the old uncapped formula could be ~1e300; squash it and reset the run.
  const L0 = D(s.legacyTotal != null ? s.legacyTotal : s.legacy).toNumber();
  if (!s.rebalanced1 && L0 > 1e4) {
    s.legacyTotal = Math.round(100 * Math.log10(L0)); s.legacy = s.legacyTotal; s.tree = { ...(s.tree || {}) };
    for (const k of Object.keys(s.tree)) if (!['head', 'auto', 'autoInf', 'logi', 'land', 'power', 'cheapR'].includes(k)) delete s.tree[k];
    s.cur = s.cur.map(() => 0); s.cur[0] = 1e4; s.units = s.units.map(r => r.map(() => 0)); s.units[0][0] = 200; s.bonus = null; s.research = 0; s.history = []; s.bt = [];
  }
  s.rebalanced1 = true;
  sanitize(s);
  // rebalance 2: Legacy used to be +10% each (linear). Convert to the 1.05^effective curve keeping the SAME
  // production multiplier the player had, and scale unspent Legacy by the same factor.
  if (!s.rebalanced2) {
    const L = s.legacyTotal.toNumber();
    if (L > 0) {
      const nL = Math.max(1, Math.round(legacyEffInv(Math.log(1 + 0.1 * L) / Math.log(1.05))));
      s.legacy = s.legacy.mul(nL / L).floor(); s.legacyTotal = new Decimal(nL);
    }
    s.rebalanced2 = true;
  }
  return s;
}
// Soft-lock guard: no income source and can't afford a Worker -> restore starting cash.
export function unstick(s) { if (s.units[0].every(v => !v.gt(0)) && !s.cur[0].gte(unitCost(0, 0))) s.cur[0] = new Decimal(35); }

// ---- time -------------------------------------------------------------------------------------
export function tick(s, dt, skipAuto = false) {
  const outer = RC; RC = { s, m: [] };
  try { tickInner(s, dt, skipAuto); } finally { RC = outer; }
}
function tickInner(s, dt, skipAuto) {
  s.clock = (s.clock || 0) + dt;
  s.power = Math.min(powerCap(s), (s.power || 0) + powerRate(s) * dt);
  if (!skipAuto) {
    // Automation runs once per second and spends at most 25% of your per-second INCOME of both
    // Money and acres — whichever is tighter limits it — so it never eats your stockpile.
    const on = id => treeLvl(s, id) && !(s.autoOff && s.autoOff[id]);
    s.upAcc = (s.upAcc || 0) + dt;
    if (s.upAcc >= 5) { s.upAcc = 0; if (on('autoUp')) { buyAllUpgrades(s); autoLand(s); } }
    s.autoAcc = (s.autoAcc || 0) + dt;
    if (s.autoAcc >= 1 && (on('auto') || on('autoInf'))) {
      const secs = Math.floor(s.autoAcc); s.autoAcc -= secs;
      const budget = () => ({ money: workerOut(s, 0).mul(0.25 * secs), land: landRate(s).mul(0.25 * secs) }); // gross income, not net
      if (on('autoInf')) {
        // split the budget evenly across visible tabs; in each, spend it on the HIGHEST affordable tier first
        // (most compounding), then let leftovers flow down to lower tiers
        const tabs = [...Array(NT).keys()].filter(i => tabVisible(s, i)), B = budget(), M = B.money.div(tabs.length), L = B.land.div(tabs.length);
        for (const i of tabs) { s.autoBudget = { money: M, land: L };
          for (let k = TIERS - 1; k >= 0; k--) { if (!unitVisible(s, i, k)) continue;
            spendBudget(s, i, k, buy(s, i, k, budgetN(s, i, k))); } }
      }
      s.autoBudget = budget();
      if (on('auto')) autoBalance(s);
      s.autoBudget = null;
    }
  }
  s.land = s.land.add(landRate(s).mul(dt));
  const before = [...s.cur];
  if (!s.eff) s.eff = Array(NT).fill(1);
  for (let i = 0; i < NT; i++) {
    if (!tabVisible(s, i)) continue;
    // infrastructure builds the tier below (top first so cascades move in one tick)
    for (let k = TIERS - 1; k >= 1; k--) if (unitVisible(s, i, k)) s.units[i][k - 1] = s.units[i][k - 1].add(s.units[i][k].mul(rate(s, i, k)).mul(dt));
    // workers produce the currency
    let out = workerOut(s, i).mul(dt);
    if (isConverter(i)) { // convert previous currency; limited by what's available
      const R = ratio(s, i), need = out.mul(R), have = Decimal.max(0, s.cur[i - 1]);
      s.starved[i] = need.gt(have) && need.gt(0);
      s.eff[i] = need.gt(0) ? Math.min(1, have.div(need).toNumber()) : 1;
      if (s.starved[i]) out = have.div(R);
      s.cur[i - 1] = s.cur[i - 1].sub(out.mul(R));
    }
    s.cur[i] = s.cur[i].add(out);
    if (i === AI) s.intelEarned = s.intelEarned.add(out);
  }
  s.soldPerSec = Array(NT).fill(ZERO);
  if (s.sell) for (let i = 1; i < NT; i++) if (s.sell[i] && s.cur[i].gt(0)) {
    const q = s.cur[i].mul(Math.min(1, SELL_RATE * dt)); s.cur[i] = s.cur[i].sub(q); s.cur[0] = s.cur[0].add(q.mul(price(i))); if (dt > 0) s.soldPerSec[i] = q.div(dt);
  }
  // never let anything go negative (float error at huge magnitudes used to leak negatives down the chain)
  for (let j = 0; j < NT; j++) s.cur[j] = fix(s.cur[j]);
  for (const row of s.units) for (let k = 0; k < row.length; k++) row[k] = fix(row[k]);
  s.land = fix(s.land);
  if (dt > 0) {
    s.net = s.cur.map((v, j) => v.sub(before[j]).div(dt));
    // smoothed rates for display (~2s time constant) so numbers don't flicker
    const a = Math.min(1, dt / 2);
    s.netS = s.net.map((v, j) => (s.netS && finite(s.netS[j]) ? s.netS[j].add(v.sub(s.netS[j]).mul(a)) : v));
    s.effS = s.eff.map((v, j) => (s.effS && isFinite(s.effS[j]) ? s.effS[j] + a * (v - s.effS[j]) : v));
  }
  unstick(s);
  checkAchievements(s);
}
export function catchUp(s, now = Date.now()) {
  let dt = Math.max(0, Math.min((now - s.t) / 1000, (8 + 4 * treeLvl(s, 'offline')) * 3600));
  // 1s steps, but at most ~5,000 ticks so a long absence (8-48h) doesn't freeze page load with Decimal math.
  const max = Math.max(1, dt / 5000);
  while (dt > 0) { const step = Math.min(dt, max); tick(s, step); dt -= step; }
  s.t = now;
}
