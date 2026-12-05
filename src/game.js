// Dirt-to-AI: Swarm Simulator-style. Dirt is the currency.
// You start by digging by hand. "Auto Mining" unlocks Miners, which dig Dirt every second.
// Each higher unit costs Dirt + units of the tier below, and PRODUCES the tier below every second.
export const TIERS = [
  { id: 'dirt',   name: 'Dirt' },
  { id: 'miner',  name: 'Miners',       makes: 'digs Dirt',          dirt: 10,   prev: 0,  rate: 1,   unlock: { name: 'Auto Mining', cost: 25 } },
  { id: 'smelt',  name: 'Smelters',     makes: 'build Miners',       dirt: 250,  prev: 10, rate: 0.5, unlock: { name: 'Ore Smelting', cost: 500 } },
  { id: 'fab',    name: 'Chip Fabs',    makes: 'build Smelters',     dirt: 8e3,  prev: 10, rate: 0.4, unlock: { name: 'Silicon Lithography', cost: 2e4 } },
  { id: 'server', name: 'Servers',      makes: 'build Chip Fabs',    dirt: 3e5,  prev: 10, rate: 0.3, unlock: { name: 'Server Racks', cost: 8e5 } },
  { id: 'dc',     name: 'Data Centers', makes: 'build Servers',      dirt: 1e7,  prev: 10, rate: 0.25, unlock: { name: 'Hyperscale Cooling', cost: 3e7 } },
  { id: 'model',  name: 'AI Models',    makes: 'build Data Centers', dirt: 5e8,  prev: 10, rate: 0.2, unlock: { name: 'Transformers', cost: 1e9 } },
  { id: 'rocket', name: 'Rockets',      makes: 'train AI Models',    dirt: 3e10, prev: 10, rate: 0.2, needs: 'space' },
  { id: 'colony', name: 'Colonies',     makes: 'launch Rockets',     dirt: 2e12, prev: 10, rate: 0.2, needs: 'space' },
  { id: 'dyson',  name: 'Dyson Swarms', makes: 'found Colonies',     dirt: 2e14, prev: 10, rate: 0.2, needs: 'space' },
];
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
const prodOf = (s, key) => s.found.reduce((m, id) => m * (bt(id)[key] || 1), 1);

export function newState() {
  const n = TIERS.length;
  return { units: Array(n).fill(0), land: 10, office: 0, expansion: 0, unlocked: Array(n).fill(false), boost: Array(n).fill(0), twin: Array(n).fill(0), clickLvl: 0, found: [], t: Date.now() };
}

export const isUnlocked = (s, k) => k === 0 || (TIERS[k].needs ? s.found.includes(TIERS[k].needs) : s.unlocked[k]);
// The next unit's unlock upgrade only shows once the previous tier is unlocked.
export const canSeeUnlock = (s, k) => !!TIERS[k].unlock && !s.unlocked[k] && isUnlocked(s, k - 1);
export const clickYield = s => 2 ** s.clickLvl * prodOf(s, 'click');
export const clickCost = s => Math.ceil(20 * 6 ** s.clickLvl);
export const buyYield = (s, k) => 2 ** s.twin[k];
// Per-unit output of tier k-1 per second. Boost = x2 per level.
export const rate = (s, k) => TIERS[k].rate * 2 ** s.boost[k] * prodOf(s, 'mult') * (k === 1 ? prodOf(s, 'minerMult') : 1);
export const perSec = (s, k) => k + 1 < TIERS.length ? s.units[k + 1] * rate(s, k + 1) : 0; // gain of tier k
export const boostCost = (s, k) => Math.ceil(TIERS[k].dirt * 20 * 8 ** s.boost[k]);
export const twinCost = (s, k) => Math.ceil(TIERS[k].dirt * 100 * 50 ** s.twin[k]);
export const researchCost = s => Math.ceil(5 * 4 ** s.found.length);

// Land: second resource (like Swarm Simulator larvae). Every unit you buy also uses 1 acre.
// Land Office levels add +1 acre/s each (base 1/s); Expansion adds +10% each.
export const landRate = s => (1 + s.office) * (1 + 0.1 * s.expansion);
export const officeCost = s => Math.ceil(300 * 3 ** s.office);
export const expansionCost = s => Math.ceil(5e4 * 4 ** s.expansion);
export function upgradeOffice(s) { if (!spendDirt(s, officeCost(s))) return false; s.office++; return true; }
export function upgradeExpansion(s) { if (!spendDirt(s, expansionCost(s))) return false; s.expansion++; return true; }

export function click(s) { s.units[0] += clickYield(s); }

export function maxBuy(s, k) {
  if (k === 0 || !isUnlocked(s, k)) return 0;
  const t = TIERS[k];
  let n = Math.min(Math.floor(s.units[0] / t.dirt), Math.floor(s.land));
  if (k > 1) n = Math.min(n, Math.floor(s.units[k - 1] / t.prev));
  return n;
}
export function buy(s, k, n = 1) {
  n = Math.min(n, maxBuy(s, k));
  if (n <= 0) return 0;
  const t = TIERS[k];
  s.units[0] -= n * t.dirt;
  s.land -= n;
  if (k > 1) s.units[k - 1] -= n * t.prev;
  s.units[k] += n * buyYield(s, k);
  return n;
}
export function spendDirt(s, c) { if (s.units[0] < c) return false; s.units[0] -= c; return true; }
export function unlock(s, k) { if (!canSeeUnlock(s, k) || !spendDirt(s, TIERS[k].unlock.cost)) return false; s.unlocked[k] = true; return true; }
export function upgradeBoost(s, k) { if (!isUnlocked(s, k) || !spendDirt(s, boostCost(s, k))) return false; s.boost[k]++; return true; }
export function upgradeTwin(s, k) { if (!isUnlocked(s, k) || !spendDirt(s, twinCost(s, k))) return false; s.twin[k]++; return true; }
export function upgradeClick(s) { if (!spendDirt(s, clickCost(s))) return false; s.clickLvl++; return true; }

export function research(s, rng = Math.random) {
  const left = BREAKTHROUGHS.filter(b => !s.found.includes(b.id));
  if (!left.length || s.units[MODEL] < researchCost(s)) return null;
  s.units[MODEL] -= researchCost(s);
  const b = left[Math.floor(rng() * left.length)];
  s.found.push(b.id);
  return b;
}

export function tick(s, dt) {
  s.land += landRate(s) * dt;
  for (let k = TIERS.length - 1; k >= 1; k--) s.units[k - 1] += s.units[k] * rate(s, k) * dt;
}
export function catchUp(s, now = Date.now()) {
  let dt = Math.min((now - s.t) / 1000, 8 * 3600);
  while (dt > 0) { const step = Math.min(dt, 1); tick(s, step); dt -= step; }
  s.t = now;
}
