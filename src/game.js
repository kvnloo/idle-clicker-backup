// Swarm-style incremental: each tier is bought with the tier below it.
// Nothing is automatic at first; upgrades make tiers produce the tier below.
export const TIERS = [
  { id: 'larva', name: 'Larvae', cost: 0 },          // tier 0: only from clicking (or Drones once upgraded)
  { id: 'drone', name: 'Drones', cost: 10 },          // cost = units of the tier below
  { id: 'queen', name: 'Queens', cost: 25 },
  { id: 'nest',  name: 'Nests',  cost: 50 },
  { id: 'hive',  name: 'Hives',  cost: 100 },
  { id: 'swarm', name: 'Swarms', cost: 250 },
];

export function newState() {
  return {
    units: TIERS.map(() => 0),
    breed: TIERS.map(() => 0), // per tier: production level (tier k makes tier k-1)
    twin: TIERS.map(() => 0),  // per tier: each buy yields 2^twin units
    clickLvl: 0,
    t: Date.now(),
  };
}

export const clickYield = s => 2 ** s.clickLvl;
export const buyYield = (s, k) => 2 ** s.twin[k];
// per-unit production of tier k-1 per second
export const rate = (s, k) => s.breed[k] * 0.5 * k;
// Upgrade costs are paid in the tier's own units, growing exponentially.
export const breedCost = (s, k) => Math.ceil(5 * 4 ** s.breed[k]);
export const twinCost = (s, k) => Math.ceil(20 * 10 ** s.twin[k]);
export const clickCost = s => Math.ceil(50 * 5 ** s.clickLvl); // larvae

export function click(s) { s.units[0] += clickYield(s); }

export function maxBuy(s, k) { return k === 0 ? 0 : Math.floor(s.units[k - 1] / TIERS[k].cost); }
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
