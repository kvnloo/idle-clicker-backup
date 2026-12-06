// Pretotype engine: state loop, UX actions, Demo Director and ripple.demo/v1. It drives the UNTOUCHED upstream src/game.js (Energy economy).
// Nothing here edits game rules; the only thing outside game.js is the manual "hand-work" click (game.js has no click mechanic).
import * as Game from '../game.js';
import * as Ads from '../ads.js';
// skins call G.tabVisible; upstream names it tabUnlocked. One alias, no change to game.js.
const G = Object.assign({}, Game, { tabVisible: Game.tabUnlocked });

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
export { G, Ads };

// seeded rng so demo breakthroughs are repeatable
export function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const frontier = s => { let f = 0; for (let i = 0; i < G.NT; i++) if (G.tabVisible(s, i)) f = i; return f; };
export const BUY_MODES = [['1', 1], ['10', 10], ['100', 100], ['max', Infinity]];
export const totalUnits = s => s.units.reduce((a, r) => r.reduce((b, v) => b.add(v), a), G.D(0));

// ---------------- Demo Director: pure policy over game.js functions (also run headless for era seeding) ----------------
export function makeDirector(rng) {
  const st = { n: 0, eraSince: 0, lastEra: 0 };
  function step(s, hooks = {}) {
    const ev = []; st.n++;
    const f = frontier(s); if (f !== st.lastEra) { st.lastEra = f; st.eraSince = st.n; }
    const en = () => s.cur[G.ENERGY];
    // 1. buy: cheapest affordable cards first, spending at most ~60% of Energy per pass so nothing starves
    let budget = en().mul(0.6);
    const cards = [];
    for (let i = 0; i < G.NT; i++) for (let k = 0; k < G.TIERS; k++) if (G.canBuy(s, i, k)) cards.push({ i, k, c: G.unitCost(s, i, k) });
    cards.sort((a, b) => (a.c.lt(b.c) ? -1 : 1));
    for (const c of cards) {
      if (c.c.gt(budget)) continue;
      const n = G.maxAfford(s, c.i, c.k, budget); if (n < 1) continue;
      const got = G.buy(s, c.i, c.k, n); if (got > 0) { budget = budget.sub(G.costN(s, c.i, c.k, got)); ev.push({ kind: 'buy', i: c.i, k: c.k, n: got }); }
    }
    // 2. Energy upgrades with each tab's own resource, then tab powers
    for (let i = 1; i < G.NT; i++) while (G.buyEup(s, i)) ev.push({ kind: 'upgrade', i });
    for (const id of Object.keys(G.POWERS)) { let g = 0; while (g++ < 5 && G.buyPower(s, id)) ev.push({ kind: 'power', id }); }
    // 3. research when Intelligence can pay
    if (G.tabUnlocked(s, G.AI) && s.cur[G.AI].gte(G.researchCost(s))) { const r = G.research(s, rng); if (r) ev.push({ kind: 'breakthrough', b: r }); }
    // 4. abilities
    if (G.tabUnlocked(s, G.COMP)) for (const a of G.ABILITIES) if (G.useAbility(s, a.id)) { ev.push({ kind: 'ability', id: a.id }); break; }
    // 5. the Singularity showpiece once Stars has had its moment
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
  const E = { G, Ads, fmt, clock, on, emit, id, get s() { return s; }, demo, speed, view: 0, follow: true, buyMode: '1', director: makeDirector(mulberry32(seed)), seed, started: Date.now() };
  E.net = i => G.resRate(s, i); // per-second output of tab i's own resource (Energy for tab 0)
  const seen = { tabs: new Set(), tiers: new Set(), research: s.research, era: frontier(s), ms: new Map() };
  const msKey = (i, k) => i + ':' + k;
  const scan = () => { for (let i = 0; i < G.NT; i++) { if (G.tabVisible(s, i)) seen.tabs.add(i); for (let k = 0; k < G.TIERS; k++) { if (G.unitVisible(s, i, k)) seen.tiers.add(msKey(i, k)); seen.ms.set(msKey(i, k), G.speedLevel(s, i, k)); } } };
  scan(); E.view = frontier(s);

  if (!demo && s.t && Date.now() - s.t > 60000) { const r = G.catchUp(s); setTimeout(() => emit('offline', { secs: r.sec, gain: r.gain }), 600); }
  s.t = Date.now();

  function detect() {
    for (let i = 0; i < G.NT; i++) {
      if (G.tabVisible(s, i) && !seen.tabs.has(i)) { seen.tabs.add(i); emit('unlock', { i }); if (E.follow) E.view = i; }
      for (let k = 0; k < G.TIERS; k++) {
        const key = msKey(i, k);
        if (G.unitVisible(s, i, k) && !seen.tiers.has(key)) { seen.tiers.add(key); if (k > 0) emit('tier', { i, k }); }
        const sl = G.speedLevel(s, i, k); if (sl > (seen.ms.get(key) || 0)) emit('speed', { i, k, level: sl }); seen.ms.set(key, sl);
      }
    }
    if (s.research > seen.research) { seen.research = s.research; const b = (s.bt || [])[s.bt.length - 1]; emit('breakthrough', { b, text: b && b.text, name: (s.history || [''])[0] }); }
    const f = frontier(s); if (f !== seen.era) { const up = f > seen.era; seen.era = f; emit('era', { i: f, up }); if (!up) { E.view = f; seen.tabs = new Set(); seen.tiers = new Set(); scan(); } }
    while (s.toasts && s.toasts.length) { const a = G.ACHIEVEMENTS.find(x => x.id === s.toasts.shift()); if (a) emit('ach', { a }); }
  }
  E.detect = detect;

  // ---- buy-mode: x1 / x10 / x100 / max (Cookie Clicker store toggle) ----
  E.setBuyMode = m => { if (BUY_MODES.some(([k]) => k === m)) { E.buyMode = m; emit('buymode', { m }); } };
  E.buyCount = () => BUY_MODES.find(([k]) => k === E.buyMode)[1];
  // what a card would buy right now under the current mode: n (units), cost, affordable
  E.quote = (i, k) => { const want = E.buyCount(), mx = G.maxAfford(s, i, k), n = want === Infinity ? Math.max(1, mx) : want; return { n, cost: G.costN(s, i, k, n), ok: want === Infinity ? mx >= 1 : mx >= n, mx }; };

  // ---- user/director actions (all real game.js calls; events feed the visuals) ----
  E.buy = (i, k, n = 1) => { const r = G.buy(s, i, k, n); if (r > 0) emit('buy', { i, k, n: r }); return r; };
  E.buyMode_ = (i, k) => E.buy(i, k, E.buyCount());
  E.buyMax = (i, k) => E.buy(i, k, Infinity);
  E.buyEup = i => { const r = G.buyEup(s, i); if (r) emit('upgrade', { i, n: 1 }); return r; };
  E.buyPower = id => { const r = G.buyPower(s, id); if (r) emit('upgrade', { id, n: 1 }); return r; };
  E.buySensor = i => G.buySensor(s, i); E.toggleSensor = i => G.toggleSensor(s, i); E.useDrill = i => G.useDrill(s, i);
  E.research = () => G.research(s, E.rng);
  E.ability = id => { const r = G.useAbility(s, id); if (r) emit('ability', { id }); return r; };
  E.buyTree = id => { const r = G.buyTree(s, id); if (r) emit('tree', { id }); return r; };
  E.buyAllTree = () => G.buyAllTree(s);
  E.prestige = () => { const g = G.prestigeGain(s); if (g.lt(1)) return false; G.prestige(s); seen.tabs = new Set([0]); seen.tiers = new Set(); seen.ms = new Map(); seen.era = 0; seen.research = 0; scan(); E.view = 0; emit('prestige', { gain: g }); return true; };
  E.rng = mulberry32(seed + 99);
  // Rewarded ads: rewards/limits are game.js, the SDK adapter is ads.js (same wiring as upstream main.js).
  E.adOk = () => Ads.provider !== 'off' && Ads.isAvailable() && G.adReady(s);
  E.watchAd = async (pl, reward) => { if (!E.adOk() || !G.markAd(s)) return false; const { rewarded } = await Ads.showRewarded(pl); if (rewarded) reward(); E.save(); emit('ad', { pl, rewarded }); return rewarded; };
  E.adBoost = () => E.watchAd('boost', () => G.addAdBoost(s));
  E.adResearch = () => E.watchAd('research', () => G.freeResearch(s));
  // Hand-work: the hero tap. game.js has no click rule, so this is a UX-layer action: 25% of one second of that tab's output (min 1).
  E.handwork = (i = E.view) => {
    if (!G.tabVisible(s, i)) i = 0;
    const gain = G.Decimal.max(1, E.net(i).mul(0.25).floor());
    s.cur[i] = s.cur[i].add(gain); if (i === G.ENERGY) s.earned[i] = s.earned[i].add(gain);
    emit('click', { i, gain }); return gain;
  };
  E.setView = i => { E.view = i; E.follow = false; emit('view', { i }); };

  // ---- save / options ----
  E.exportSave = () => { try { return btoa(unescape(encodeURIComponent(G.serialize(s)))); } catch { return ''; } };
  E.importSave = str => { try { const raw = JSON.parse(decodeURIComponent(escape(atob(String(str).trim())))); if (!raw || raw.v !== 9) return false; s = G.load(raw); s.t = Date.now(); seen.tabs = new Set(); seen.tiers = new Set(); seen.ms = new Map(); scan(); seen.research = s.research; seen.era = frontier(s); E.view = frontier(s); E.save(); emit('reset', { imported: true }); return true; } catch { return false; } };
  E.wipe = () => { E.reset(); try { localStorage.removeItem(KEY); } catch {} };

  // ---- demo control ----
  E.setDemo = v => { E.demo = !!v; if (E.demo) E.follow = true; emit('demo', { demo: E.demo }); };
  E.manual = () => { if (E.demo && !E.manualLock) E.pauseUntil = performance.now() + 6000; };
  E.setSpeed = v => { E.speed = v; emit('speed', { v }); };
  E.reset = () => { s = G.newState(); seen.tabs = new Set([0]); seen.tiers = new Set(); seen.ms = new Map(); seen.era = 0; seen.research = 0; scan(); E.started = Date.now(); E.view = 0; E.director = makeDirector(mulberry32(seed)); E.rng = mulberry32(seed + 99); emit('reset', {}); };
  // jump to an era by really playing the director headlessly (no teleporting the numbers)
  E.seedEra = (target, maxSecs = 30000) => {
    E.reset(); const d = makeDirector(mulberry32(seed)); let t = 0; const reached = () => G.tabVisible(s, target);
    while (!reached() && t < maxSecs) { G.tick(s, 5); t += 5; d.step(s, { noPrestige: true }); if (t % 10 === 0) E.handwork(0); }
    s.t = Date.now(); seen.tabs = new Set(); seen.tiers = new Set(); seen.ms = new Map(); scan(); seen.research = s.research; seen.era = frontier(s);
    E.view = Math.min(target, frontier(s)); E.follow = true; E.director = makeDirector(mulberry32(seed + t));
    emit('seeded', { era: target, simSeconds: t, reached: reached() }); return { era: frontier(s), simSeconds: t, reached: reached() };
  };
  E.trigger = ev => {
    if (ev === 'unlock') { const f = frontier(s); for (let k = 0; k < G.TIERS; k++) if (G.canBuy(s, f, k)) E.buyMax(f, k); emit('unlock', { i: f, manual: true }); }
    else if (ev === 'breakthrough') { const b = G.rollBreakthrough(s, E.rng); G.applyBreakthrough(s, b); }
    else if (ev === 'ability') { if (!G.tabVisible(s, G.COMP)) return; for (const a of G.ABILITIES) { if (G.cooldownLeft(s, a.id) > 0) continue; s.power = Math.max(s.power || 0, a.cost); if (E.ability(a.id)) break; } }
    else if (ev === 'offline') { const secs = 2 * 3600; s.t = Date.now() - secs * 1000; const r = G.catchUp(s); emit('offline', { secs, gain: r.gain }); }
  };
  E.snapshot = () => ({ type: 'ripple.demo.state', id, era: frontier(s), view: E.view, energy: num(s.cur[0]), energyFmt: fmt(s.cur[0]), rate: num(E.net(0)), rateFmt: fmt(E.net(0)), demo: E.demo, speed: E.speed, research: s.research, legacy: num(s.legacy), prestiges: s.prestiges || 0 });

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
