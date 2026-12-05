// From Dirt to AI — Swarm Simulator-style incremental with one tab per AI-supply-chain component.
// Each tab has a currency (Dirt, Ore, Silicon, Chips, Compute, Intelligence, then Stars after Space Travel).
//  - Tier 1 of each tab are WORKERS. In the Dirt tab they dig dirt from nothing. In every later tab they
//    CONVERT the previous tab's currency into this one (e.g. Ore Miners turn 5 Dirt into 1 Ore per second).
//  - Tiers 2+ are INFRASTRUCTURE: each builds the tier below every second (Swarm Sim queen/nest chain).
// Every unit also uses 1 acre of Land (Swarm Sim larvae). Numbers mirror Swarm Sim's table:
//  tier1 1/s; tier2 costs 810 currency + 100 tier1, makes 2/s (shows at 10 tier1); tier3 72,900 + 1,000 tier2, 3/s.
export const RATIO = 2; // base input units consumed per output unit by converters
// Logistics upgrades (per converter tab): ratio x0.9 per level, floor 0.5. Paid in that tab's own currency.
export const ratio = (s, i) => Math.max(0.5, RATIO * 0.9 ** ((s.logi && s.logi[i]) || 0));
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
  { id: 'money', cur: 'Money',        units: ['Workers', 'Managers', 'Companies'] },
  { id: 'dirt',  cur: 'Dirt',         units: ['Diggers', 'Dig Crews', 'Excavation Firms'] },
  { id: 'ore',   cur: 'Ore',          units: ['Ore Miners', 'Mine Shafts', 'Mining Towns'] },
  { id: 'si',    cur: 'Silicon',      units: ['Refiners', 'Refineries', 'Industrial Parks'] },
  { id: 'chip',  cur: 'Chips',        units: ['Fab Techs', 'Chip Fabs', 'Foundry Cities'] },
  { id: 'comp',  cur: 'Compute',      units: ['Sysadmins', 'Server Racks', 'Data Centers'] },
  { id: 'ai',    cur: 'Intelligence', units: ['Researchers', 'AI Labs', 'Frontier Models'] },
  { id: 'space', cur: 'Stars',        units: ['Astronauts', 'Starships', 'Dyson Swarms'], needs: 'space' },
];
export const NT = TABS.length, TIERS = 3;
export const AI = TABS.findIndex(t => t.id === 'ai');
export const isConverter = i => i >= 2; // Ore and up eat the previous component; Money and Dirt come from nothing
// Money is the base currency (Swarm Sim's meat): EVERY unit is paid in Money + 1 acre (+ tier-below units).
// Money tab = Swarm Sim drone/queen/nest numbers exactly. Each later tab's prices scale by 5x per tab.
export const scale = i => 5 ** i;
export const workerCost = i => 10 * scale(i);
export const unitCost = (i, k) => (k === 0 ? 10 : 810 * 90 ** (k - 1)) * scale(i);  // money: 10, 810, 72,900
export const prevCost = k => (k === 0 ? 0 : 10 ** (k + 1));                          // 0, 100, 1000
export const showAt = k => (k === 1 ? 10 : 5);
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
export const prestigeGain = s => Math.floor(Math.cbrt((s.intelEarned || 0) / 1e4));
export const prestigeMult = s => 1 + 0.1 * (s.legacy || 0);
export function prestige(s) {
  const gain = prestigeGain(s);
  if (gain < 1) return false;
  const fresh = newState();
  fresh.legacy = (s.legacy || 0) + gain;
  fresh.prestiges = (s.prestiges || 0) + 1;
  Object.keys(s).forEach(k => delete s[k]);
  Object.assign(s, fresh);
  return true;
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
export const landRate = s => (1 + s.office) * 1.1 ** s.expansion * bonus(s).land * (1 + (s.planets || 0));
export const officeCost = s => 300 * 4 ** s.office;
export const expansionCost = s => Math.ceil(1e4 * 2.45 ** s.expansion);

// ---- units ------------------------------------------------------------------------------------
// Which currency pays for unit (i,k): tier-1 workers of tab i>0 are paid in the previous tab's currency.
export const payCur = () => 0;
// Breakdown of every multiplier on unit (i,k), for the UI.
export function rateParts(s, i, k) {
  const B = bonus(s);
  return { base: baseRate(k), output: 2 ** s.prod[i][k], unit: B.unit[i][k], tab: B.tab[i], all: B.all, legacy: prestigeMult(s) };
}
export const breakthroughsFor = (s, i) => (s.bt || []).filter(b => b.i === i || b.kind === 'all');
export const rate = (s, i, k) => { const B = bonus(s); return baseRate(k) * 2 ** s.prod[i][k] * B.unit[i][k] * B.tab[i] * B.all * prestigeMult(s); };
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
export const researchCost = s => 1e3 * 3 ** s.research; // Intelligence

const payCurr = (s, i, c) => { if (s.cur[i] < c) return false; s.cur[i] -= c; return true; };
const payUnit = (s, i, k, c) => { if (s.units[i][k] < c) return false; s.units[i][k] -= c; return true; };
export const upgradeOffice = s => payCurr(s, 0, officeCost(s)) && ++s.office > 0;
export const upgradeExpansion = s => payCurr(s, 0, expansionCost(s)) && ++s.expansion > 0;
export const upgradeProd = (s, i, k) => prodVisible(s, i, k) && payUnit(s, i, k, prodCost(s, i, k)) && ++s.prod[i][k] > 0;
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
export const curNet = (s, i) => (s.net ? s.net[i] : 0);
export const unitGain = (s, i, k) => (k + 1 < TIERS && unitVisible(s, i, k + 1) ? s.units[i][k + 1] * rate(s, i, k + 1) : 0);

// ---- time -------------------------------------------------------------------------------------
export function tick(s, dt) {
  s.land += landRate(s) * dt;
  const before = [...s.cur];
  for (let i = 0; i < NT; i++) {
    if (!tabVisible(s, i)) continue;
    // infrastructure builds the tier below (top first so cascades move in one tick)
    for (let k = TIERS - 1; k >= 1; k--) if (unitVisible(s, i, k)) s.units[i][k - 1] += s.units[i][k] * rate(s, i, k) * dt;
    // workers produce the currency
    let out = workerOut(s, i) * dt;
    if (isConverter(i)) { // convert previous currency; limited by what's available
      const R = ratio(s, i), need = out * R, have = s.cur[i - 1];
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
  if (dt > 0) s.net = s.cur.map((v, j) => (v - before[j]) / dt);
}
export function catchUp(s, now = Date.now()) {
  let dt = Math.max(0, Math.min((now - s.t) / 1000, 8 * 3600));
  while (dt > 0) { const step = Math.min(dt, 1); tick(s, step); dt -= step; }
  s.t = now;
}
