// Pretotype engine: state loop, UX actions, Demo Director and ripple.demo/v1. It drives the UNTOUCHED src/game.js.
// Nothing here edits game rules; the only thing outside game.js is the manual "hand-work" click (game.js has no click mechanic).
import * as G from '../game.js?v=41';

// ---------------- number formatting (AdCap style, same table as classic main.js) ----------------
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];
{ const U = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'], T = ['', 'Dc', 'Vg', 'Tg', 'Qag', 'Qig', 'Sxg', 'Spg', 'Ocg', 'Ng'];
  for (let m = 21; m < 100; m++) SUF.push(U[m % 10] + T[Math.floor(m / 10)]); }
export const fmt = x => {
  if (typeof x === 'number' && !isFinite(x)) return '∞';
  const n = G.D(x); if (!isFinite(n.mantissa) || !isFinite(n.exponent)) return '∞';
  const neg = n.lt(0) ? '-' : '', a = n.abs();
  if (a.lt(1000)) { const v = a.toNumber(); return neg + (v < 10 && v % 1 ? v.toFixed(2) : v < 100 && v % 1 ? v.toFixed(1) : Math.floor(v).toString()); }
  if (a.exponent < 303) { const i = Math.floor(a.exponent / 3); return neg + (a.mantissa * 10 ** (a.exponent - 3 * i)).toFixed(2) + SUF[i]; }
  let m = +a.mantissa.toFixed(2), e = a.exponent; if (m >= 10) { m /= 10; e++; }
  return neg + m.toFixed(2) + 'e' + e;
};
export const clock = t => (t > 359999 ? '>99h' : `${Math.floor(t / 3600) ? Math.floor(t / 3600) + ':' : ''}${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`);
const num = d => { const v = G.D(d).toNumber(); return isFinite(v) ? v : Number.MAX_VALUE; };
export { G };

// seeded rng so demo breakthroughs are repeatable
export function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const frontier = s => { let f = 0; for (let i = 0; i < G.NT; i++) if (G.tabVisible(s, i)) f = i; return f; };

// ---------------- Demo Director: pure policy over game.js functions (also run headless for era seeding) ----------------
export function makeDirector(rng) {
  const st = { n: 0, eraSince: 0, lastEra: 0, prestigeAt: 0 };
  // one decision pass, called once per simulated second. Returns list of {kind,...} events it caused.
  function step(s, hooks = {}) {
    const ev = []; st.n++;
    const money = s.cur[0], f = frontier(s);
    if (f !== st.lastEra) { st.lastEra = f; st.eraSince = st.n; }
    // 1. land first: every unit needs an acre
    const landTight = s.land.lt(G.Decimal.max(20, G.landRate(s).mul(12)));
    let n0 = 0; while (n0++ < 30 && (landTight ? G.officeCost(s).lte(s.cur[0]) : G.officeCost(s).lte(s.cur[0].mul(0.25))) && G.upgradeOffice(s)) ev.push({ kind: 'land' });
    n0 = 0; while (n0++ < 30 && G.expansionCost(s).lte(s.cur[0].mul(landTight ? 0.5 : 0.2)) && G.upgradeExpansion(s)) ev.push({ kind: 'land' });
    // 2. fix the worst bottleneck, then grow the frontier tab and the rest, top tiers first
    const b = G.bottleneck(s);
    if (b) { const n = G.buy(s, b.i, 0, G.Decimal.min(b.need, G.maxBuy(s, b.i, 0).mul(0.6).ceil())); if (n.gt(0)) ev.push({ kind: 'buy', i: b.i, k: 0, n }); }
    const order = [...Array(G.NT).keys()].filter(i => G.tabVisible(s, i)).sort((a, c) => c - a);
    const saving = landTight && G.officeCost(s).lte(s.cur[0].mul(4));
    let left = s.cur[0].mul(saving ? 0.1 : 0.55);
    for (const i of order) for (let k = G.TIERS - 1; k >= 0; k--) {
      if (!G.unitVisible(s, i, k)) continue;
      const cost = G.unitCost(i, k); if (cost.gt(left)) continue;
      const cap = G.Decimal.max(1, left.div(cost).mul(i === f ? 0.8 : 0.4).floor());
      const n = G.buy(s, i, k, cap);
      if (n.gt(0)) { left = left.sub(cost.mul(n)); ev.push({ kind: 'buy', i, k, n }); }
    }
    // 3. output upgrades + logistics
    if (st.n % 4 === 0) { const n = G.buyAllUpgrades(s); if (n) ev.push({ kind: 'upgrade', n }); }
    // 4. auto-sell older tabs for money (Open for Business), once
    if (st.n % 20 === 0) for (let i = 1; i < f - 1; i++) if (G.tabVisible(s, i) && !(s.sell && s.sell[i])) { G.toggleSell(s, i); ev.push({ kind: 'sell', i }); }
    // 5. research when Intelligence can pay
    if (G.tabVisible(s, G.AI) && s.cur[G.AI].gte(G.researchCost(s))) { const r = G.research(s, rng); if (r) ev.push({ kind: 'breakthrough', b: r }); }
    // 6. planets
    if (s.found.includes('space') && G.tabVisible(s, G.NT - 1) && s.cur[G.NT - 1].gte(G.planetCost(s)) && G.colonize(s)) ev.push({ kind: 'planet' });
    // 7. abilities
    if (G.tabVisible(s, G.COMP)) for (const a of G.ABILITIES) if (G.useAbility(s, a.id)) { ev.push({ kind: 'ability', id: a.id }); break; }
    // 8. the Singularity showpiece once the Stars era has had its moment
    if (f === G.NT - 1 && !hooks.noPrestige && st.n - st.eraSince > (hooks.prestigeAfter || 150) && G.prestigeGain(s).gte(3)) {
      G.prestige(s); G.buyAllTree(s); ev.push({ kind: 'prestige' }); st.lastEra = 0; st.eraSince = st.n;
    }
    return ev;
  }
  return { step, st };
}

// ---------------- the engine ----------------
export function createEngine({ id, demo = false, speed = 1, seed = 7 }) {
  const KEY = 'dta-proto'; // one save shared by all skins, so switching theme keeps progress
  let s = G.newState();
  if (!demo) { try { const raw = localStorage.getItem(KEY); if (raw) s = G.load(JSON.parse(raw)); } catch (e) { console.error(e); s = G.newState(); } }
  const subs = {}; const on = (k, f) => ((subs[k] || (subs[k] = [])).push(f), f); const emit = (k, d) => { (subs[k] || []).forEach(f => { try { f(d); } catch (e) { console.error(e); } }); (subs['*'] || []).forEach(f => { try { f(k, d); } catch (e) { console.error(e); } }); };
  const E = { G, fmt, clock, on, emit, id, get s() { return s; }, demo, speed, view: 0, follow: true, director: makeDirector(mulberry32(seed)), seed };
  const seen = { tabs: new Set(), tiers: new Set(), research: s.research, planets: s.planets || 0, era: frontier(s) };
  for (let i = 0; i < G.NT; i++) { if (G.tabVisible(s, i)) seen.tabs.add(i); for (let k = 0; k < G.TIERS; k++) if (G.unitVisible(s, i, k)) seen.tiers.add(i + ':' + k); }
  E.view = frontier(s);
  let acc = 0, firstOffline = true;

  // offline catch-up message (real G.catchUp ran at load for classic; here we do it explicitly so we can report)
  if (!demo && s.t && Date.now() - s.t > 60000) { const m0 = s.cur[0]; const secs = Math.min((Date.now() - s.t) / 1000, 8 * 3600); G.catchUp(s); setTimeout(() => emit('offline', { secs, gain: s.cur[0].sub(m0) }), 600); }
  s.t = Date.now();

  function detect() {
    for (let i = 0; i < G.NT; i++) {
      if (G.tabVisible(s, i) && !seen.tabs.has(i)) { seen.tabs.add(i); emit('unlock', { i }); if (E.follow) E.view = i; }
      for (let k = 0; k < G.TIERS; k++) if (G.unitVisible(s, i, k) && !seen.tiers.has(i + ':' + k)) { seen.tiers.add(i + ':' + k); if (k > 0) emit('tier', { i, k }); }
    }
    if (s.research > seen.research) { seen.research = s.research; const b = (s.bt || [])[s.bt.length - 1]; emit('breakthrough', { b, text: b && b.text, name: (s.history || [''])[0] }); }
    if ((s.planets || 0) > seen.planets) { seen.planets = s.planets; emit('planet', { n: s.planets }); }
    const f = frontier(s); if (f !== seen.era) { const up = f > seen.era; seen.era = f; emit('era', { i: f, up }); if (!up) { E.view = f; seen.tabs = new Set(); seen.tiers = new Set(); for (let i = 0; i <= f; i++) if (G.tabVisible(s, i)) seen.tabs.add(i); } }
    while (s.toasts && s.toasts.length) { const a = G.ACHIEVEMENTS.find(x => x.id === s.toasts.shift()); if (a) emit('ach', { a }); }
  }
  E.detect = detect;

  // ---- user/director actions (all real game.js calls; events feed the visuals) ----
  E.buy = (i, k, n = 1) => { const r = G.buy(s, i, k, n); if (r.gt(0)) emit('buy', { i, k, n: r }); return r; };
  E.buyMax = (i, k) => E.buy(i, k, Infinity);
  E.upgrade = (i, k) => { const r = G.upgradeProd(s, i, k); if (r) emit('upgrade', { i, k, n: 1 }); return r; };
  E.upgradeAll = i => { const n = G.buyAllUpgrades(s, i); if (n) emit('upgrade', { i, n }); return n; };
  E.logistics = i => { const r = G.upgradeLogistics(s, i); if (r) emit('logistics', { i }); return r; };
  E.toggleSell = i => { const r = G.toggleSell(s, i); emit('sell', { i, on: r }); return r; };
  E.sellNow = i => { const v = G.sellNow(s, i); if (v.gt(0)) emit('sold', { i, v }); return v; };
  E.office = () => { const r = G.upgradeOffice(s); if (r) emit('land', { what: 'office' }); return r; };
  E.expand = () => { const r = G.upgradeExpansion(s); if (r) emit('land', { what: 'expand' }); return r; };
  E.officeMax = () => { const n = G.buyMaxOffice(s); if (n) emit('land', { what: 'office' }); return n; };
  E.expandMax = () => { const n = G.buyMaxExpansion(s); if (n) emit('land', { what: 'expand' }); return n; };
  E.research = () => { const b = G.research(s, E.rng); return b; };
  E.colonize = () => G.colonize(s);
  E.ability = id => { const r = G.useAbility(s, id); if (r) emit('ability', { id }); return r; };
  E.buyTree = id => { if (['auto', 'autoInf', 'autoUp'].includes(id) && G.treeLvl(s, id)) return G.toggleAuto(s, id); const r = G.buyTree(s, id); if (r) emit('tree', { id }); return r; };
  E.buyAllTree = () => G.buyAllTree(s);
  E.prestige = () => { const g = G.prestigeGain(s); if (g.lt(1)) return false; G.prestige(s); seen.tabs = new Set([0]); seen.tiers = new Set(); seen.era = 0; E.view = 0; emit('prestige', { gain: g }); return true; };
  E.rng = mulberry32(seed + 99);
  // Hand-work: the hero click. game.js has no click rule, so this is a UX-layer manual action: 25% of one second of that
  // tab's worker output (min 1). Converter tabs spend the previous currency at the game's own ratio.
  E.handwork = (i = E.view) => {
    if (!G.tabVisible(s, i)) i = 0;
    let gain = G.Decimal.max(1, G.workerOut(s, i).mul(0.25)); let used = null;
    if (G.isConverter(i)) { const R = G.ratio(s, i); const have = s.cur[i - 1]; if (have.lt(R)) { emit('click', { i, gain: G.D(0), starved: true }); return G.D(0); } gain = G.Decimal.min(gain, have.div(R).floor()); used = gain.mul(R); s.cur[i - 1] = s.cur[i - 1].sub(used); }
    s.cur[i] = s.cur[i].add(gain); if (i === G.AI) s.intelEarned = s.intelEarned.add(gain);
    emit('click', { i, gain }); return gain;
  };
  E.setView = i => { E.view = i; E.follow = false; emit('view', { i }); };

  // ---- demo control ----
  E.setDemo = v => { E.demo = !!v; if (E.demo) E.follow = true; emit('demo', { demo: E.demo }); };
  E.manual = () => { if (E.demo && !E.manualLock) { /* a person touching the game keeps demo running, but pauses the director for 6 s */ E.pauseUntil = performance.now() + 6000; } };
  E.setSpeed = v => { E.speed = v; emit('speed', { v }); };
  E.reset = () => { s = G.newState(); seen.tabs = new Set([0]); seen.tiers = new Set(); seen.era = 0; seen.research = 0; seen.planets = 0; E.view = 0; E.director = makeDirector(mulberry32(seed)); E.rng = mulberry32(seed + 99); emit('reset', {}); };
  // jump to an era by really playing the director headlessly (no teleporting the numbers)
  E.seedEra = (target, maxSecs = 20000) => {
    E.reset(); const d = makeDirector(mulberry32(seed)); let t = 0; const rng = mulberry32(seed + 5);
    const reached = () => (target >= G.NT - 1 ? s.found.includes('space') && G.tabVisible(s, G.NT - 1) : G.tabVisible(s, target));
    // cheap start so seeding does not take minutes
    while (!reached() && t < maxSecs) { G.tick(s, 1, true); t++; d.step(s, { noPrestige: true }); if (t % 2 === 0) E.handwork(0); }
    s.t = Date.now(); seen.tabs = new Set(); seen.tiers = new Set(); for (let i = 0; i < G.NT; i++) { if (G.tabVisible(s, i)) seen.tabs.add(i); for (let k = 0; k < G.TIERS; k++) if (G.unitVisible(s, i, k)) seen.tiers.add(i + ':' + k); }
    seen.research = s.research; seen.planets = s.planets || 0; seen.era = frontier(s); E.view = Math.min(target, frontier(s)); E.follow = true; E.director = makeDirector(mulberry32(seed + t));
    emit('seeded', { era: target, simSeconds: t, reached: reached() }); return { era: frontier(s), simSeconds: t, reached: reached() };
  };
  E.trigger = ev => {
    if (ev === 'unlock') { const f = frontier(s); for (let k = 0; k < G.TIERS; k++) if (G.unitVisible(s, f, k)) E.buyMax(f, k); emit('unlock', { i: f, manual: true }); }
    else if (ev === 'breakthrough') { const b = G.rollBreakthrough(s, E.rng); G.applyBreakthrough(s, b); }
    else if (ev === 'ability') { if (!G.tabVisible(s, G.COMP)) return; for (const a of G.ABILITIES) { if (G.cooldownLeft(s, a.id) > 0) continue; s.power = Math.max(s.power || 0, a.cost); if (E.ability(a.id)) break; } }
    else if (ev === 'offline') { const m0 = s.cur[0], d0 = s.cur[1]; const secs = 2 * 3600; s.t = Date.now() - secs * 1000; G.catchUp(s); emit('offline', { secs, gain: s.cur[0].sub(m0), dirt: s.cur[1].sub(d0) }); }
  };
  E.snapshot = () => ({ type: 'ripple.demo.state', id, era: frontier(s), view: E.view, money: num(s.cur[0]), moneyFmt: fmt(s.cur[0]), dirt: num(s.cur[1]), dirtFmt: fmt(s.cur[1]), rate: num(G.curNet(s, 0)), rateFmt: fmt(G.curNet(s, 0)), demo: E.demo, speed: E.speed, research: s.research, planets: s.planets || 0, land: num(s.land) });

  // ---- main loop ----
  let last = performance.now(), simAcc = 0, clickAcc = 0;
  E.update = () => {
    const n = performance.now(); let real = Math.min(0.5, (n - last) / 1000); last = n;
    let dt = real * E.speed, guard = 0;
    while (dt > 0 && guard++ < 80) { const h = Math.min(dt, 1); G.tick(s, h); dt -= h; if (E.demo && !(E.pauseUntil > performance.now())) { simAcc += h; while (simAcc >= 1) { simAcc -= 1; const ev = E.director.step(s); for (const e of ev) emit('dir', e); } } }
    if (E.demo) { clickAcc += real; if (clickAcc > 0.28) { clickAcc = 0; E.handwork(E.view); } }
    detect(); emit('frame', { real });
  };
  E.save = () => { if (E.demo) return; s.t = Date.now(); try { localStorage.setItem(KEY, G.serialize(s)); } catch {} };
  return E;
}

// ---------------- ripple.demo/v1 ----------------
export function attachRipple(E) {
  window.addEventListener('message', e => {
    const d = e.data; if (!d || d.type !== 'ripple.demo') return;
    switch (d.cmd) {
      case 'play': E.setDemo(true); break;
      case 'pause': E.setDemo(false); break;
      case 'reset': E.reset(); break;
      case 'speed': E.setSpeed([1, 5, 25].includes(+d.value) ? +d.value : Math.max(1, Math.min(25, +d.value || 1))); break;
      case 'era': E.seedEra(Math.max(0, Math.min(G.NT - 1, d.index | 0))); break;
      case 'trigger': E.trigger(d.event); break;
    }
    window.parent.postMessage(E.snapshot(), '*');
  });
  setInterval(() => { if (window.parent !== window) window.parent.postMessage(E.snapshot(), '*'); }, 500);
}
