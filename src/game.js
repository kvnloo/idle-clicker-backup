// From Dirt to AI — Swarm Simulator-style incremental with one tab per AI-supply-chain component.
// Each tab has a currency (Dirt, Ore, Silicon, Chips, Compute, Intelligence, then Stars after Space Travel).
//  - Tier 1 of each tab are WORKERS. In the Dirt tab they dig dirt from nothing. In every later tab they
//    CONVERT the previous tab's currency into this one (e.g. Ore Miners turn 5 Dirt into 1 Ore per second).
//  - Tiers 2+ are INFRASTRUCTURE: each builds the tier below every second (Swarm Sim queen/nest chain).
// Every unit also uses 1 acre of Land (Swarm Sim larvae). Numbers mirror Swarm Sim's table:
//  tier1 1/s; tier2 costs 810 currency + 100 tier1, makes 2/s (shows at 10 tier1); tier3 72,900 + 1,000 tier2, 3/s.
export const RATIO = 2; // base input units consumed per output unit by converters
// Logistics upgrades (per converter tab): ratio x0.9 per level, floor 0.5. Paid in that tab's own currency.
export const ratio = (s, i) => Math.max(0.25, Math.max(0.5, RATIO * 0.9 ** ((s.logi && s.logi[i]) || 0)) * 0.9 ** treeLvl(s, 'logi') * (buffLeft(s, 'distill') > 0 ? 0.5 : 1));
export const logiCost = (s, i) => 100 * 4 ** ((s.logi && s.logi[i]) || 0) * 5 ** (i - 2);
export const logiMaxed = (s, i) => ratio(s, i) <= 0.5;
export function upgradeLogistics(s, i) {
  if (!isConverter(i) || logiMaxed(s, i) || s.cur[i] < logiCost(s, i)) return false;
  s.cur[i] -= logiCost(s, i); (s.logi || (s.logi = Array(NT).fill(0)))[i]++; return true;
}
// Selling: each component has a market price (x4 per tab up the chain). With Sell on, 20% of the
// stock left over after consumers have eaten is sold every second.
export const price = i => 0.5 * 4 ** (i - 1);
export const SELL_RATE = 0.2;
export const toggleSell = (s, i) => { (s.sell || (s.sell = Array(NT).fill(false)))[i] = !s.sell[i]; return s.sell[i]; };
export function sellNow(s, i) { if (i < 1) return 0; const v = s.cur[i] * price(i); s.cur[0] += v; s.cur[i] = 0; return v; }
// Off-world land: Planets bought with Stars. Each planet adds +100% land income. Cost 1,000 x6 per planet.
export const planetCost = s => 1e3 * 6 ** (s.planets || 0);
export function colonize(s) { const si = TABS.findIndex(t => t.id === 'space'); if (!tabVisible(s, si) || s.cur[si] < planetCost(s)) return false; s.cur[si] -= planetCost(s); s.planets = (s.planets || 0) + 1; return true; }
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
export const scale = i => 5 ** i;
export const workerCost = i => 10 * scale(i);
export const unitCost = (i, k) => (k === 0 ? 10 : 810 * 90 ** (k - 1)) * scale(i);  // money: 10, 810, 72,900
export const prevCost = k => (k === 0 ? 0 : 10 ** (k + 1));                          // 0, 100, 1000
export const showAt = k => (k === 1 ? 10 : 5); // next tier appears at this many of the one below
export const baseRate = k => k + 1;                                                  // 1, 2, 3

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
export const bonus = s => s.bonus || (s.bonus = { unit: grid(1), tab: Array(NT).fill(1), land: 1, all: 1 });
export function applyBreakthrough(s, b) {
  const B = bonus(s);
  if (b.kind === 'space') s.found.push('space');
  if (b.kind === 'unit') B.unit[b.i][b.k] *= b.mult;
  if (b.kind === 'tab') B.tab[b.i] *= b.mult;
  if (b.kind === 'land') B.land *= b.mult;
  if (b.kind === 'all') B.all *= b.mult;
  s.research++;
  (s.history || (s.history = [])).unshift(`${b.name}: ${b.desc}`);
  (s.bt || (s.bt = [])).push({ kind: b.kind, i: b.i, k: b.k, mult: b.mult, text: b.desc, n: s.research });
  s.history.length = Math.min(s.history.length, 50);
}

// Prestige ("Singularity"): reset everything except prestige for Legacy points.
// Points = floor(cbrt(total Intelligence earned this run / 10,000)); each point = +10% to all production, forever.
export const prestigeGain = s => Math.floor(Math.min(Math.cbrt((s.intelEarned || 0) / 1e4), 1e3 * Math.log10(1 + (s.intelEarned || 0) / 1e4)));
export const prestigeMult = s => 1 + 0.1 * (s.legacyTotal ?? s.legacy ?? 0);
export function prestige(s) {
  const gain = prestigeGain(s);
  if (gain < 1) return false;
  const fresh = newState();
  fresh.legacy = (s.legacy || 0) + gain;                         // unspent, for the Legacy tree
  fresh.legacyTotal = (s.legacyTotal ?? s.legacy ?? 0) + gain;   // all-time, drives the multiplier
  fresh.prestiges = (s.prestiges || 0) + 1;
  fresh.tree = { ...(s.tree || {}) }; fresh.ach = { ...(s.ach || {}) }; // permanent
  applyHeadStart(fresh);
  Object.keys(s).forEach(k => delete s[k]);
  Object.assign(s, fresh);
  return true;
}
// ---- Legacy tree (permanent, bought with unspent Legacy) -----------------------------------------
export const TREE = [
  { id: 'head',    name: 'Head Start',         desc: 'Start every run with $50k and 200 Workers',          max: 1,  cost: () => 2 },
  { id: 'auto',    name: 'Auto-Balance',       desc: 'Each second, hires at your worst bottleneck using 25% of your Money/s and acres/s income (toggle)',                      max: 1,  cost: () => 4 },
  { id: 'autoInf', name: 'Auto-Build',         desc: 'Buys units in every tab (lowest tiers first) using 25% of your Money/s and acres/s income (toggle)', max: 1, cost: () => 10 },
  { id: 'logi',    name: 'Supply Chains',      desc: 'All conversion ratios x0.9 per level',               max: 5,  cost: l => 3 * 2 ** l },
  { id: 'land',    name: 'Land Grants',        desc: '+2 base acres/s per level',                          max: 10, cost: l => 1 + l },
  { id: 'power',   name: 'Grid Capacity',      desc: '+50 max Power per level',                            max: 10, cost: l => 2 * 2 ** l },
  { id: 'cheapR',  name: 'Open Research',      desc: 'AI Research costs x0.5',                             max: 1,  cost: () => 5 },
  // ---- endless upgrades (Idle Slayer-style: always something to buy) ----
  { id: 'compound', name: 'Compound Interest',  desc: 'All production x2 per level',                        max: Infinity, cost: l => 10 * 10 ** l },
  ...TABS.map((t, i) => ({ id: 'm_' + t.id, name: `${t.cur} Mastery`, desc: `Everything in the ${t.cur} tab x3 per level`, max: Infinity, cost: l => 5 * 6 ** l * 2 ** i })),
  { id: 'terra',    name: 'Terraforming Corps', desc: 'Land income x1.5 per level',                         max: Infinity, cost: l => 8 * 5 ** l },
  { id: 'eureka',   name: 'Eureka Moments',     desc: 'Every breakthrough multiplier x1.25 per level',      max: Infinity, cost: l => 50 * 12 ** l },
  { id: 'grid2',    name: 'Fusion Grid',        desc: 'Power regen x1.5 per level',                         max: Infinity, cost: l => 20 * 7 ** l },
  { id: 'offline',  name: 'Night Shift',        desc: '+4h offline progress cap per level (base 8h)',       max: 10,       cost: l => 15 * 4 ** l },
  { id: 'fastR',    name: 'Peer Review',        desc: 'AI Research costs x0.7 per level',                   max: 20,       cost: l => 30 * 5 ** l },
  { id: 'seed',     name: 'Seed Round',         desc: 'Start each run with x10 more Money per level',       max: Infinity, cost: l => 6 * 8 ** l },
];
// production multiplier from the Legacy tree for tab i
export const treeMult = (s, i) => 2 ** treeLvl(s, 'compound') * 3 ** treeLvl(s, 'm_' + TABS[i].id);
export const eurekaMult = s => 1.25 ** treeLvl(s, 'eureka');
// buy the cheapest affordable tree node repeatedly
export function buyAllTree(s) { let n = 0; for (;;) { let best = null;
  for (const t of TREE) if (treeLvl(s, t.id) < t.max && !['auto', 'autoInf'].includes(t.id) || (['auto', 'autoInf'].includes(t.id) && !treeLvl(s, t.id))) { const c = treeCost(s, t.id); if (c <= (s.legacy || 0) && (!best || c < best.c)) best = { id: t.id, c }; }
  if (!best || !buyTree(s, best.id) || ++n > 5000) return n; } }
export const treeLvl = (s, id) => (s.tree && s.tree[id]) || 0;
export const treeCost = (s, id) => TREE.find(t => t.id === id).cost(treeLvl(s, id));
export function buyTree(s, id) {
  const n = TREE.find(t => t.id === id); if (!n || treeLvl(s, id) >= n.max) return false;
  const c = treeCost(s, id); if ((s.legacy || 0) < c) return false;
  s.legacy -= c; (s.tree || (s.tree = {}))[id] = treeLvl(s, id) + 1;
  if (id === 'head') applyHeadStart(s);
  return true;
}
// Find the most upstream bottleneck: a tab making less than the next tab's workers want.
export function bottleneck(s) {
  for (let i = 1; i < NT - 1; i++) {
    if (!tabVisible(s, i) || !tabVisible(s, i + 1) || !isConverter(i + 1)) continue;
    const want = workerOut(s, i + 1) * ratio(s, i + 1), make = workerOut(s, i);
    if (want > make * 1.0001) return { i, need: Math.ceil((want - make) / rate(s, i, 0)) };
  }
  return null;
}
// How many of (i,k) fit in the remaining auto budget; spends from it.
export function budgetN(s, i, k) {
  const B = s.autoBudget || { money: Infinity, land: Infinity };
  const n = Math.floor(Math.min(B.money / unitCost(i, k), B.land));
  return Math.max(0, n);
}
const spendBudget = (s, i, k, n) => { if (s.autoBudget) { s.autoBudget.money -= n * unitCost(i, k); s.autoBudget.land -= n; } };
export function autoBalance(s) {
  const b = bottleneck(s);
  // no bottleneck: grow the furthest tab you have
  let i = b ? b.i : [...Array(NT).keys()].filter(j => tabVisible(s, j) && !TABS[j].needs).pop();
  const afford = budgetN(s, i, 0);
  const n = buy(s, i, 0, b ? Math.min(b.need, afford) : afford);
  spendBudget(s, i, 0, n); return n;
}
export const toggleAuto = (s, id) => { (s.autoOff || (s.autoOff = {}))[id] = !s.autoOff[id]; return !s.autoOff[id]; };
export function applyHeadStart(s) { if (treeLvl(s, 'head') && !s.headApplied) { s.cur[0] += 5e4 * 10 ** treeLvl(s, 'seed'); s.units[0][0] += 200; s.headApplied = true; } }

// ---- Power & abilities (Swarm Sim energy) ------------------------------------------------------------
// Power comes from Compute you hold: 0.2 x log10(1 + Compute) per second, capped.
export const COMP = TABS.findIndex(t => t.id === 'comp');
export const powerCap = s => 100 + 50 * treeLvl(s, 'power');
export const powerRate = s => (tabVisible(s, COMP) ? 0.2 * Math.log10(1 + s.cur[COMP]) * 1.5 ** treeLvl(s, 'grid2') : 0);
export const ABILITIES = [
  { id: 'overclock', name: 'Overclock',   desc: 'Instantly gain 15 minutes of production', cost: 60 },
  { id: 'fork',      name: 'Fork Models', desc: 'Intelligence output x3 for 2 minutes',    cost: 40, dur: 120 },
  { id: 'distill',   name: 'Distill',     desc: 'All conversion ratios halved for 2 minutes', cost: 30, dur: 120 },
];
export const buffLeft = (s, id) => Math.max(0, ((s.buffs && s.buffs[id]) || 0) - (s.clock || 0));
export function useAbility(s, id) {
  const a = ABILITIES.find(x => x.id === id); if (!a || (s.power || 0) < a.cost) return false;
  s.power -= a.cost; s.abilitiesUsed = (s.abilitiesUsed || 0) + 1;
  if (id === 'overclock') { for (let n = 0; n < 900; n++) tick(s, 1, true); }
  else (s.buffs || (s.buffs = {}))[id] = (s.clock || 0) + a.dur;
  return true;
}

// ---- Achievements: each = +2% all production, permanent ---------------------------------------------
const tot = s => s.units.flat().reduce((a, b) => a + b, 0);
export const ACHIEVEMENTS = [
  ['first_worker', '👷 First Hire', 'Hire a Worker', s => s.units[0][0] >= 1],
  ['manager', '📋 Middle Management', 'Get a Manager', s => s.units[0][1] >= 1],
  ['company', '🏢 Incorporated', 'Found a Company', s => s.units[0][2] >= 1],
  ['m1', '💰 Millionaire', 'Hold $1M', s => s.cur[0] >= 1e6],
  ['b1', '💎 Billionaire', 'Hold $1B', s => s.cur[0] >= 1e9],
  ['t1', '🏦 Trillionaire', 'Hold $1T', s => s.cur[0] >= 1e12],
  ['dirt', '🪏 Ground Breaking', 'Dig your first Dirt', s => s.cur[1] >= 1],
  ['ore', '⛏️ Strike Ore', 'Produce Ore', s => s.cur[2] >= 1],
  ['si', '🧪 Pure Silicon', 'Produce Silicon', s => s.cur[3] >= 1],
  ['chip', '🔲 Tape-Out', 'Produce your first Chip', s => s.cur[4] >= 1],
  ['comp', '🖥️ Online', 'Produce Compute', s => s.cur[5] >= 1],
  ['intel', '🧠 It Thinks', 'Produce Intelligence', s => s.cur[6] >= 1],
  ['comp1m', '⚡ Megawatt', 'Hold 1M Compute', s => s.cur[5] >= 1e6],
  ['research1', '🔬 Eureka', 'Make an AI breakthrough', s => s.research >= 1],
  ['research10', '📚 Research Lab', '10 breakthroughs in one run', s => s.research >= 10],
  ['research25', '🧬 Singularity Near', '25 breakthroughs in one run', s => s.research >= 25],
  ['space', '🚀 Liftoff', 'Discover Space Travel', s => s.found.includes('space')],
  ['planet', '🪐 Colonist', 'Colonize a planet', s => (s.planets || 0) >= 1],
  ['planet5', '🌌 Galactic', 'Colonize 5 planets', s => (s.planets || 0) >= 5],
  ['acres1k', '🗺️ Landlord', 'Hold 1,000 acres', s => s.land >= 1e3],
  ['units1m', '🐜 Swarm', 'Own 1M units total', s => tot(s) >= 1e6],
  ['logi', '🚚 Just In Time', 'Buy a Logistics upgrade', s => (s.logi || []).some(x => x > 0)],
  ['seller', '🛒 Open for Business', 'Turn on Auto-sell', s => (s.sell || []).some(Boolean)],
  ['ability', '🔋 Power User', 'Use an ability', s => (s.abilitiesUsed || 0) >= 1],
  ['ability25', '⚙️ Overclocker', 'Use 25 abilities', s => (s.abilitiesUsed || 0) >= 25],
  ['prestige', '♾️ Singularity', 'Prestige once', s => (s.prestiges || 0) >= 1],
  ['prestige5', '🌀 Eternal Return', 'Prestige 5 times', s => (s.prestiges || 0) >= 5],
  ['tree', '🌳 Roots', 'Buy a Legacy upgrade', s => Object.keys(s.tree || {}).length >= 1],
].map(([id, name, desc, test]) => ({ id, name, desc, test }));
export const achMult = s => 1 + 0.02 * Object.keys(s.ach || {}).length;
export function checkAchievements(s) {
  if (s.noAch) return [];
  const fresh = [];
  for (const a of ACHIEVEMENTS) if (!(s.ach && s.ach[a.id]) && a.test(s)) { (s.ach || (s.ach = {}))[a.id] = Date.now(); fresh.push(a); }
  if (fresh.length) (s.toasts || (s.toasts = [])).push(...fresh.map(a => a.id));
  return fresh;
}

const grid = v => Array.from({ length: NT }, () => Array(TIERS).fill(v));

export function newState() {
  const cur = Array(NT).fill(0); cur[0] = 35; // Swarm Sim: 35 meat ($35), 10 larvae
  return { cur, land: 10, units: grid(0), seen: grid(false), prod: grid(0),
    office: 0, expansion: 0, clickLvl: 0, found: [], research: 0, intelEarned: 0, legacy: 0, prestiges: 0, starved: Array(NT).fill(false), t: Date.now() };
}

// ---- visibility -------------------------------------------------------------------------------
export function tabVisible(s, i) {
  if (i === 0) return true;
  if (TABS[i].needs) return s.found.includes(TABS[i].needs);
  // Next component appears once you could afford a few of its workers.
  if (!s.seen[i][0] && tabVisible(s, i - 1) && (i === 1 ? s.cur[0] >= workerCost(1) / 2 : s.cur[i - 1] >= 50)) s.seen[i][0] = true;
  return s.seen[i][0];
}
export function unitVisible(s, i, k) {
  if (!tabVisible(s, i)) return false;
  if (k === 0) return true;
  if (!s.seen[i][k] && unitVisible(s, i, k - 1) && s.units[i][k - 1] >= showAt(k)) s.seen[i][k] = true;
  return s.seen[i][k];
}

// ---- land -------------------------------------------------------------------------------------
export const landRate = s => (1 + s.office + 2 * treeLvl(s, 'land')) * 1.1 ** s.expansion * bonus(s).land * (1 + (s.planets || 0)) * 1.5 ** treeLvl(s, 'terra');
export const officeCost = s => 300 * 4 ** s.office;
export const expansionCost = s => Math.ceil(1e4 * 2.45 ** s.expansion);

// ---- units ------------------------------------------------------------------------------------
// Which currency pays for unit (i,k): tier-1 workers of tab i>0 are paid in the previous tab's currency.
export const payCur = () => 0;
// Breakdown of every multiplier on unit (i,k), for the UI.
export function rateParts(s, i, k) {
  const B = bonus(s);
  return { base: baseRate(k), output: 2 ** s.prod[i][k], unit: B.unit[i][k], tab: B.tab[i], all: B.all, legacy: prestigeMult(s), tree: treeMult(s, i) * (s.research ? eurekaMult(s) : 1), ach: achMult(s), fork: i === AI && buffLeft(s, 'fork') > 0 ? 3 : 1 };
}
export const breakthroughsFor = (s, i) => (s.bt || []).filter(b => b.i === i || b.kind === 'all');
export const rate = (s, i, k) => { const B = bonus(s); return baseRate(k) * 2 ** s.prod[i][k] * B.unit[i][k] * B.tab[i] * B.all * eurekaMult(s) ** (s.research ? 1 : 0) * treeMult(s, i) * prestigeMult(s) * achMult(s) * (i === AI && buffLeft(s, 'fork') > 0 ? 3 : 1); };
export const amountOf = (s, i, k) => s.units[i][k];

export function maxBuy(s, i, k) {
  if (!unitVisible(s, i, k)) return 0;
  let n = Math.min(Math.floor(s.cur[payCur(i, k)] / unitCost(i, k)), Math.floor(s.land));
  if (k > 0) n = Math.min(n, Math.floor(s.units[i][k - 1] / prevCost(k)));
  return Math.max(0, n);
}
export function buy(s, i, k, want = 1) {
  const n = Math.min(want, maxBuy(s, i, k));
  if (n <= 0) return 0;
  s.cur[payCur(i, k)] -= n * unitCost(i, k);
  s.land -= n;
  if (k > 0) s.units[i][k - 1] -= n * prevCost(k);
  s.units[i][k] += n;
  return n;
}

// ---- upgrades --------------------------------------------------------------------------------
// Output x2: paid in the unit itself. Cheaper than Swarm Sim (66 x666/level) so higher levels stay reachable:
// 25 x8 per level, shows at 25 owned.
export const prodCost = (s, i, k) => 25 * 8 ** s.prod[i][k];
export const prodVisible = (s, i, k) => unitVisible(s, i, k) && (s.prod[i][k] > 0 || s.units[i][k] >= 25);
export const researchCost = s => 1e3 * 3 ** s.research * (treeLvl(s, 'cheapR') ? 0.5 : 1) * 0.7 ** treeLvl(s, 'fastR'); // Intelligence

const payCurr = (s, i, c) => { if (s.cur[i] < c) return false; s.cur[i] -= c; return true; };
const payUnit = (s, i, k, c) => { if (s.units[i][k] < c) return false; s.units[i][k] -= c; return true; };
export const upgradeOffice = s => payCurr(s, 0, officeCost(s)) && ++s.office > 0;
export const upgradeExpansion = s => payCurr(s, 0, expansionCost(s)) && ++s.expansion > 0;
export const upgradeProd = (s, i, k) => prodVisible(s, i, k) && payUnit(s, i, k, prodCost(s, i, k)) && ++s.prod[i][k] > 0;
// Buy every affordable Output upgrade (cheapest first) — Swarm Sim's "buy all upgrades"
export function buyAllUpgrades(s, only = null) {
  let n = 0, again = true;
  while (again) { again = false; let best = null;
    for (let i = 0; i < NT; i++) { if (only != null && i !== only) continue;
      for (let k = 0; k < TIERS; k++) if (prodVisible(s, i, k) && s.units[i][k] >= prodCost(s, i, k)) { const c = prodCost(s, i, k) / Math.max(1, s.units[i][k]); if (!best || c < best.c) best = { i, k, c }; } }
    if (best && upgradeProd(s, best.i, best.k)) { n++; again = n < 500; } }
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
export const workerOut = (s, i) => s.units[i][0] * rate(s, i, 0);
// Net currency change per second, measured over the last tick.
export const curNet = (s, i) => (s.netS ? s.netS[i] : s.net ? s.net[i] : 0);
export const unitGain = (s, i, k) => (k + 1 < TIERS && unitVisible(s, i, k + 1) ? s.units[i][k + 1] * rate(s, i, k + 1) : 0);

// ---- time -------------------------------------------------------------------------------------
// Numbers are capped at 1e300 (doubles overflow to Infinity at ~1.8e308, which froze the game).
export const CAP = 1e300;
const fix = v => (typeof v === 'number' && isFinite(v) ? Math.min(Math.max(v, 0), CAP) : v === Infinity || v === null ? CAP : 0);
export function sanitize(s) {
  s.cur = s.cur.map(fix); s.land = fix(s.land); s.power = Math.min(fix(s.power), powerCap(s));
  s.units = s.units.map(r => r.map(fix));
  if (s.bonus) { s.bonus.unit = s.bonus.unit.map(r => r.map(v => Math.max(1, fix(v)))); s.bonus.tab = s.bonus.tab.map(v => Math.max(1, fix(v))); for (const k of ['land', 'all']) s.bonus[k] = Math.max(1, fix(s.bonus[k])); }
  for (const k of ['legacy', 'legacyTotal', 'intelEarned']) if (k in s) s[k] = fix(s[k]);
  s.netS = null; s.effS = null; s.net = null;
  unstick(s);
}
// Soft-lock guard: no income source and can't afford a Worker -> restore starting cash.
export function unstick(s) { if (s.units[0].every(v => !(v > 0)) && !(s.cur[0] >= unitCost(0, 0))) s.cur[0] = 35; }
export function tick(s, dt, skipAuto = false) {
  s.clock = (s.clock || 0) + dt;
  s.power = Math.min(powerCap(s), (s.power || 0) + powerRate(s) * dt);
  if (!skipAuto) {
    // Automation runs once per second and spends at most 25% of your per-second INCOME of both
    // Money and acres — whichever is tighter limits it — so it never eats your stockpile.
    const on = id => treeLvl(s, id) && !(s.autoOff && s.autoOff[id]);
    s.autoAcc = (s.autoAcc || 0) + dt;
    if (s.autoAcc >= 1 && (on('auto') || on('autoInf'))) {
      const secs = Math.floor(s.autoAcc); s.autoAcc -= secs;
      s.autoBudget = { money: 0.25 * workerOut(s, 0) * secs, land: 0.25 * landRate(s) * secs }; // gross income, not net
      if (on('autoInf')) {
        // split the budget evenly across visible tabs; in each, buy the lowest two tiers first, then upward
        const tabs = [...Array(NT).keys()].filter(i => tabVisible(s, i)), M = s.autoBudget.money / tabs.length, L = s.autoBudget.land / tabs.length;
        for (const i of tabs) { s.autoBudget.money = M; s.autoBudget.land = L;
          for (let k = 0; k < TIERS; k++) { if (!unitVisible(s, i, k)) break; spendBudget(s, i, k, buy(s, i, k, budgetN(s, i, k) / (k < 2 ? 2 : 4) | 0 || budgetN(s, i, k))); } }
        s.autoBudget = { money: M * tabs.length * 0, land: 0 };
        s.autoBudget = { money: 0.25 * workerOut(s, 0) * secs, land: 0.25 * landRate(s) * secs };
      }
    if (on('auto')) autoBalance(s);
    }
  }
  s.land += landRate(s) * dt;
  const before = [...s.cur];
  for (let i = 0; i < NT; i++) {
    if (!tabVisible(s, i)) continue;
    // infrastructure builds the tier below (top first so cascades move in one tick)
    for (let k = TIERS - 1; k >= 1; k--) if (unitVisible(s, i, k)) s.units[i][k - 1] += s.units[i][k] * rate(s, i, k) * dt;
    // workers produce the currency
    let out = workerOut(s, i) * dt;
    if (isConverter(i)) { // convert previous currency; limited by what's available
      const R = ratio(s, i), need = out * R, have = Math.max(0, s.cur[i - 1]);
      s.starved[i] = need > have && need > 0;
      (s.eff || (s.eff = Array(NT).fill(1)))[i] = need > 0 ? Math.min(1, have / need) : 1;
      if (s.starved[i]) out = have / R;
      s.cur[i - 1] -= out * R;
    }
    s.cur[i] += out;
    if (i === AI) s.intelEarned += out;
  }
  s.soldPerSec = Array(NT).fill(0);
  if (s.sell) for (let i = 1; i < NT; i++) if (s.sell[i] && s.cur[i] > 0) {
    const q = s.cur[i] * Math.min(1, SELL_RATE * dt); s.cur[i] -= q; s.cur[0] += q * price(i); if (dt > 0) s.soldPerSec[i] = q / dt;
  }
  // never let anything go negative (float error at huge magnitudes used to leak negatives down the chain)
  for (let j = 0; j < NT; j++) s.cur[j] = fix(s.cur[j]);
  for (const row of s.units) for (let k = 0; k < row.length; k++) row[k] = fix(row[k]);
  if (s.land < 0) s.land = 0;
  if (dt > 0) {
    s.net = s.cur.map((v, j) => (v - before[j]) / dt);
    // smoothed rates for display (~2s time constant) so numbers don't flicker
    const a = Math.min(1, dt / 2);
    s.netS = s.net.map((v, j) => (s.netS && isFinite(s.netS[j]) ? s.netS[j] + a * (v - s.netS[j]) : v));
    s.effS = (s.eff || []).map((v, j) => (s.effS && isFinite(s.effS[j]) ? s.effS[j] + a * (v - s.effS[j]) : v));
  }
  unstick(s);
  checkAchievements(s);
}
export function catchUp(s, now = Date.now()) {
  let dt = Math.max(0, Math.min((now - s.t) / 1000, (8 + 4 * treeLvl(s, 'offline')) * 3600));
  while (dt > 0) { const step = Math.min(dt, 1); tick(s, step); dt -= step; }
  s.t = now;
}
