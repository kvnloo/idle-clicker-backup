// From Dirt to AI — mechanics modeled on Swarm Simulator's published unit/upgrade table
// (github.com/swarmsim/swarm, spreadsheetpreload/v0.2.js). Our own code; only the numbers/design are mirrored.
//   meat -> Dirt, larvae -> Land (acres), drone -> Miner, queen -> Smelter, nest -> Chip Fab, ...
// Swarm Sim: drone 10 meat+1 larva, 1 meat/s | queen 810 meat+100 drones+1 larva, 2 drones/s (shows at 10 drones)
//            nest 72,900 meat+1,000 queens, 3 queens/s (shows at 5 queens) | greater queen 6.561M meat+10,000 nests, 4/s
// So tier k costs 10 / 810x90^(k-2) dirt + 10^k of tier k-1 + 1 acre, and makes (k) of tier k-1 per second.
const T = (id, name, verb, k, extra = {}) => ({
  id, name, verb, k,
  dirt: k === 1 ? 10 : 810 * 90 ** (k - 2), // 10, 810, 72,900, 6,561,000 ...
  prev: k > 1 ? 10 ** k : 0,
  rate: k,
  show: k === 1 ? 0 : k === 2 ? 10 : 5, // how many of the tier below before this one appears
  ...extra,
});
export const TIERS = [
  { id: 'dirt', name: 'Dirt' },
  T('miner',  'Miners',       'dig Dirt',          1, { unlock: { name: 'Auto Mining', cost: 25 } }),
  T('smelt',  'Smelters',     'build Miners',      2),
  T('fab',    'Chip Fabs',    'build Smelters',    3),
  T('server', 'Servers',      'build Chip Fabs',   4),
  T('dc',     'Data Centers', 'build Servers',     5),
  T('model',  'AI Models',    'build Data Centers',6),
  T('rocket', 'Rockets',      'train AI Models',   7, { needs: 'space' }),
  T('colony', 'Colonies',     'launch Rockets',    8, { needs: 'space' }),
  T('dyson',  'Dyson Swarms', 'found Colonies',    9, { needs: 'space' }),
];
export const N = TIERS.length;
export const MODEL = TIERS.findIndex(t => t.id === 'model');

export const BREAKTHROUGHS = [
  { id: 'space',   name: 'Space Travel',      desc: 'Unlocks Rockets, Colonies and Dyson Swarms' },
  { id: 'fusion',  name: 'Fusion Power',      desc: 'All production x2', mult: 2 },
  { id: 'nano',    name: 'Nanobots',          desc: 'Digging by hand x100', click: 100 },
  { id: 'agi',     name: 'Self-Improving AI', desc: 'All production x3', mult: 3 },
  { id: 'quantum', name: 'Quantum Chips',     desc: 'All production x2', mult: 2 },
  { id: 'robots',  name: 'Robot Miners',      desc: 'Miners x10', minerMult: 10 },
];
const bt = id => BREAKTHROUGHS.find(b => b.id === id);
const fromFound = (s, key) => s.found.reduce((m, id) => m * (bt(id)[key] || 1), 1);

export function newState() {
  return {
    dirt: 35, land: 10, // Swarm Sim starts with 35 meat, 10 larvae
    units: Array(N).fill(0), seen: Array(N).fill(false), autoMining: false,
    prod: Array(N).fill(0), twin: Array(N).fill(0),
    office: 0, expansion: 0, clickLvl: 0, found: [], t: Date.now(),
  };
}
// units[0] is unused; dirt lives in s.dirt so every count is explicit.
export const amount = (s, k) => (k === 0 ? s.dirt : s.units[k]);
const add = (s, k, n) => { if (k === 0) s.dirt += n; else s.units[k] += n; };

// ---- visibility -------------------------------------------------------------
export function isVisible(s, k) {
  if (k === 0) return true;
  const t = TIERS[k];
  if (t.needs) return s.found.includes(t.needs);
  if (k === 1) return s.autoMining;
  if (!s.seen[k] && isVisible(s, k - 1) && s.units[k - 1] >= t.show) s.seen[k] = true; // stays visible once seen
  return s.seen[k];
}

// ---- land (larvae) ------------------------------------------------------------
// Land Office = Swarm Sim "hatchery": +1 acre/s each, costs 300 dirt x10 per level.
// Expansion = Swarm Sim "expansion": x1.1 land production, 10 x2.45 per level (paid in dirt here; no territory yet).
export const landRate = s => (1 + s.office) * 1.1 ** s.expansion;
export const officeCost = s => 300 * 10 ** s.office;
export const expansionCost = s => Math.ceil(1e4 * 2.45 ** s.expansion);

// ---- digging by hand: uses 1 acre per dig -------------------------------------
export const clickYield = s => 2 ** s.clickLvl * fromFound(s, 'click');
export const clickCost = s => 20 * 6 ** s.clickLvl;
export function dig(s) {
  if (s.land < 1) return false;
  s.land -= 1;
  s.dirt += clickYield(s);
  return true;
}

// ---- units ----------------------------------------------------------------------
export const buyYield = (s, k) => 2 ** s.twin[k];
export const rate = (s, k) => TIERS[k].rate * 2 ** s.prod[k] * fromFound(s, 'mult') * (k === 1 ? fromFound(s, 'minerMult') : 1);
export const gainPerSec = (s, k) => (k + 1 < N && isVisible(s, k + 1) ? s.units[k + 1] * rate(s, k + 1) : 0);

export function maxBuy(s, k) {
  if (k === 0 || !isVisible(s, k)) return 0;
  const t = TIERS[k];
  let n = Math.min(Math.floor(s.dirt / t.dirt), Math.floor(s.land));
  if (k > 1) n = Math.min(n, Math.floor(s.units[k - 1] / t.prev));
  return Math.max(0, n);
}
export function buy(s, k, want = 1) {
  const n = Math.min(want, maxBuy(s, k));
  if (n <= 0) return 0;
  const t = TIERS[k];
  s.dirt -= n * t.dirt;
  s.land -= n;
  if (k > 1) s.units[k - 1] -= n * t.prev;
  s.units[k] += n * buyYield(s, k);
  return n;
}

// ---- upgrades (all priced per Swarm Sim) -------------------------------------
// Output x2 ("droneprod"): costs 66 of the unit itself, x666 per level; shows at 67 owned.
// Twin x2 ("dronetwin"): costs 1 of the NEXT unit up, x10 per level; shows once you own 1 of it.
export const prodCost = (s, k) => 66 * 666 ** s.prod[k];
export const prodVisible = (s, k) => isVisible(s, k) && (s.prod[k] > 0 || s.units[k] >= 67);
export const twinCost = (s, k) => 10 ** s.twin[k];
export const twinVisible = (s, k) => k + 1 < N && isVisible(s, k + 1) && (s.twin[k] > 0 || s.units[k + 1] >= 1);
export const researchCost = s => 5 * 4 ** s.found.length;

function pay(s, k, c) { if (amount(s, k) < c) return false; add(s, k, -c); return true; }
export const unlockAutoMining = s => !s.autoMining && pay(s, 0, TIERS[1].unlock.cost) && (s.autoMining = true);
export const upgradeOffice = s => pay(s, 0, officeCost(s)) && ++s.office > 0;
export const upgradeExpansion = s => pay(s, 0, expansionCost(s)) && ++s.expansion > 0;
export const upgradeClick = s => pay(s, 0, clickCost(s)) && ++s.clickLvl > 0;
export const upgradeProd = (s, k) => prodVisible(s, k) && pay(s, k, prodCost(s, k)) && ++s.prod[k] > 0;
export const upgradeTwin = (s, k) => twinVisible(s, k) && pay(s, k + 1, twinCost(s, k)) && ++s.twin[k] > 0;

export function research(s, rng = Math.random) {
  const left = BREAKTHROUGHS.filter(b => !s.found.includes(b.id));
  if (!left.length || !isVisible(s, MODEL) || !pay(s, MODEL, researchCost(s))) return null;
  const b = left[Math.floor(rng() * left.length)];
  s.found.push(b.id);
  return b;
}

// ---- time ---------------------------------------------------------------------------
// Top tier first so a whole cascade moves in one tick.
export function tick(s, dt) {
  s.land += landRate(s) * dt;
  for (let k = N - 1; k >= 1; k--) if (isVisible(s, k)) add(s, k - 1, s.units[k] * rate(s, k) * dt);
}
export function catchUp(s, now = Date.now()) {
  let dt = Math.max(0, Math.min((now - s.t) / 1000, 8 * 3600));
  while (dt > 0) { const step = Math.min(dt, 1); tick(s, step); dt -= step; }
  s.t = now;
}
