// Dirt-to-AI incremental: each tier is bought with the tier below it.
// Nothing is automatic at first; upgrades make tiers produce the tier below.
export const TIERS = [
  { id: 'dirt',    name: 'Dirt',         cost: 0 },   // tier 0: dug by clicking
  { id: 'ore',     name: 'Ore',          cost: 10 },  // cost = units of the tier below
  { id: 'silicon', name: 'Silicon',      cost: 20 },
  { id: 'chip',    name: 'Chips',        cost: 40 },
  { id: 'server',  name: 'Servers',      cost: 80 },
  { id: 'dc',      name: 'Data Centers', cost: 150 },
  { id: 'model',   name: 'AI Models',    cost: 300 },
  // Locked until the AI discovers Space Travel
  { id: 'rocket',  name: 'Rockets',      cost: 50,   locked: 'space' },
  { id: 'colony',  name: 'Colonies',     cost: 200,  locked: 'space' },
  { id: 'dyson',   name: 'Dyson Swarms', cost: 1000, locked: 'space' },
];
export const MODEL = TIERS.findIndex(t => t.id === 'model');

// AI Models can be spent on Research, which rolls a random breakthrough.
export const BREAKTHROUGHS = [
  { id: 'space',  name: 'Space Travel',        desc: 'Unlocks Rockets, Colonies and Dyson Swarms' },
  { id: 'fusion', name: 'Fusion Power',        desc: 'All production x2', mult: 2 },
  { id: 'nano',   name: 'Nanobots',            desc: 'Digging yields x10', click: 10 },
  { id: 'agi',    name: 'Self-Improving AI',   desc: 'All production x3', mult: 3 },
  { id: 'quantum',name: 'Quantum Chips',       desc: 'All production x2', mult: 2 },
  { id: 'robots', name: 'Robot Miners',        desc: 'Digging yields x5', click: 5 },
];
export const researchCost = s => Math.ceil(3 * 4 ** s.found.length); // AI Models

export const isUnlocked = (s, k) => !TIERS[k].locked || s.found.includes(TIERS[k].locked);
export const globalMult = s => s.found.reduce((m, id) => m * (BREAKTHROUGHS.find(b => b.id === id).mult || 1), 1);

export function research(s, rng = Math.random) {
  const left = BREAKTHROUGHS.filter(b => !s.found.includes(b.id));
  if (!left.length || s.units[MODEL] < researchCost(s)) return null;
  s.units[MODEL] -= researchCost(s);
  const b = left[Math.floor(rng() * left.length)];
  s.found.push(b.id);
  return b;
}

export function newState() {
  return {
    units: TIERS.map(() => 0),
    breed: TIERS.map(() => 0), // per tier: production level (tier k makes tier k-1)
    twin: TIERS.map(() => 0),  // per tier: each buy yields 2^twin units
    clickLvl: 0,
    found: [],
    t: Date.now(),
  };
}

export const clickYield = s => 2 ** s.clickLvl * s.found.reduce((m, id) => m * (BREAKTHROUGHS.find(b => b.id === id).click || 1), 1);
export const buyYield = (s, k) => 2 ** s.twin[k];
// per-unit production of tier k-1 per second
export const rate = (s, k) => s.breed[k] * 0.5 * k * globalMult(s);
// Upgrade costs are paid in the tier's own units, growing exponentially.
export const breedCost = (s, k) => Math.ceil(5 * 4 ** s.breed[k]);
export const twinCost = (s, k) => Math.ceil(20 * 10 ** s.twin[k]);
export const clickCost = s => Math.ceil(50 * 5 ** s.clickLvl); // dirt

export function click(s) { s.units[0] += clickYield(s); }

export function maxBuy(s, k) { return k === 0 || !isUnlocked(s, k) ? 0 : Math.floor(s.units[k - 1] / TIERS[k].cost); }
export function buy(s, k, n = 1) {
  n = Math.min(n, maxBuy(s, k));
  if (n <= 0) return false;
  s.units[k - 1] -= n * TIERS[k].cost;
  s.units[k] += n * buyYield(s, k);
  return true;
}

function spend(s, k, c) { if (s.units[k] < c) return false; s.units[k] -= c; return true; }
export function upgradeBreed(s, k) { if (k < 1 || !spend(s, k, breedCost(s, k))) return false; s.breed[k]++; return true; }
export function upgradeTwin(s, k) { if (k < 1 || !spend(s, k, twinCost(s, k))) return false; s.twin[k]++; return true; }
export function upgradeClick(s) { if (!spend(s, 0, clickCost(s))) return false; s.clickLvl++; return true; }

// Advance dt seconds. Higher tiers update first so cascades compound (Swarm Simulator feel).
export function tick(s, dt) {
  for (let k = TIERS.length - 1; k >= 1; k--) {
    s.units[k - 1] += s.units[k] * rate(s, k) * dt;
  }
}

// Offline progress: step in chunks so cascades still compound.
export function catchUp(s, now = Date.now()) {
  let dt = Math.min((now - s.t) / 1000, 8 * 3600);
  while (dt > 0) { const step = Math.min(dt, 1); tick(s, step); dt -= step; }
  s.t = now;
}
