// Shared kit for the three pretotypes: DOM helpers, particles, floaters, code-rendered SFX, demo pill, and the data-driven game panels.
// Panels only READ/CALL src/game.js through the engine. Each theme supplies its own skin + layout; the logic is shared so all three stay faithful.
import { G, Ads, fmt, clock, BUY_MODES } from './engine.js';

export const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const E_SPEED = () => (window.__proto && window.__proto.E && window.__proto.E.demo ? window.__proto.E.speed : 1);
export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, cls = '', html = '', attrs = {}) { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
export function css(text) { const s = document.createElement('style'); s.textContent = text; document.head.appendChild(s); }
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const rnd = (a, b) => a + Math.random() * (b - a);
export const ASSET = 'assets/';
export const ERA_NAMES = G.TABS.map(t => t.cur);
const setText = (el, t) => { if (el._t !== t) { el._t = t; el.textContent = t; } };
const setHTML = (el, t) => { if (el._t !== t) { el._t = t; el.innerHTML = t; } };
const setDis = (el, v) => { if (el.disabled !== v) el.disabled = v; };
export { setText, setHTML, setDis };

// ---------------- particles ----------------
export function makeFX(canvas) {
  const ctx = canvas.getContext('2d'); let P = [], W = 0, H = 0, dpr = 1;
  const fit = () => { const r = canvas.parentElement.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; };
  fit(); new ResizeObserver(fit).observe(canvas.parentElement);
  const KINDS = {
    dust: (c) => ({ vx: rnd(-90, 90), vy: rnd(-170, -40), g: 260, life: rnd(.5, 1), size: rnd(3, 9), shape: 'round', c: c[0 | Math.random() * c.length], drag: 1.2 }),
    spark: (c) => { const a = rnd(0, 6.28), v = rnd(120, 360); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 420, life: rnd(.3, .7), size: rnd(1.5, 3), shape: 'streak', c: c[0 | Math.random() * c.length], drag: 1.5 }; },
    coin: (c) => ({ vx: rnd(-120, 120), vy: rnd(-380, -200), g: 820, life: rnd(.7, 1.1), size: rnd(5, 9), shape: 'coin', c: c[0 | Math.random() * c.length], drag: .2, spin: rnd(6, 14) }),
    chip: (c) => ({ vx: rnd(-140, 140), vy: rnd(-300, -120), g: 600, life: rnd(.6, 1), size: rnd(4, 8), shape: 'sq', c: c[0 | Math.random() * c.length], drag: .4, spin: rnd(-9, 9) }),
    paper: (c) => ({ vx: rnd(-60, 60), vy: rnd(-200, -90), g: 160, life: rnd(.9, 1.6), size: rnd(6, 11), shape: 'sq', c: c[0 | Math.random() * c.length], drag: 1.4, spin: rnd(-5, 5) }),
    bead: (c) => ({ vx: rnd(-30, 30), vy: rnd(-30, 30), g: 0, life: rnd(.4, .8), size: rnd(2, 4), shape: 'round', c: c[0 | Math.random() * c.length], drag: 2 }),
    star: (c) => ({ vx: rnd(-200, 200), vy: rnd(-300, -60), g: 120, life: rnd(.8, 1.4), size: rnd(3, 7), shape: 'star', c: c[0 | Math.random() * c.length], drag: 1, spin: rnd(-6, 6) }),
  };
  function burst(x, y, kind = 'dust', n = 12, colors = ['#fff']) { if (RM || P.length >= 90) return; if (E_SPEED() >= 10 && kind !== 'star') return; if (kind === 'spark' && n <= 12) kind = 'dust'; n = Math.min(kind === 'spark' || kind === 'star' ? 14 : 8, Math.ceil(n * .4)); if (P.length + n > 90) return; for (let i = 0; i < n; i++) { const k = KINDS[kind](colors); P.push({ x, y, a: rnd(0, 6.28), max: k.life, t: 0, ...k }); } }
  let last = performance.now();
  function frame() {
    const n = performance.now(), dt = Math.min(.05, (n - last) / 1000); last = n;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.t += dt; if (p.t >= p.max) { P.splice(i, 1); continue; }
      p.vy += p.g * dt; const dr = Math.max(0, 1 - p.drag * dt); p.vx *= dr; p.x += p.vx * dt; p.y += p.vy * dt; if (p.spin) p.a += p.spin * dt;
      const k = 1 - p.t / p.max; ctx.globalAlpha = Math.min(1, k * 1.6); ctx.fillStyle = ctx.strokeStyle = p.c;
      if (p.shape === 'round') { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + .4 * k), 0, 6.28); ctx.fill(); }
      else if (p.shape === 'streak') { ctx.lineWidth = p.size; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .04, p.y - p.vy * .04); ctx.stroke(); }
      else if (p.shape === 'coin') { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(Math.abs(Math.cos(p.t * p.spin)) + .15, 1); ctx.beginPath(); ctx.arc(0, 0, p.size, 0, 6.28); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore(); }
      else if (p.shape === 'sq') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * .7); ctx.restore(); }
      else if (p.shape === 'star') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? p.size * .45 : p.size; ctx.lineTo(Math.cos(j * .785) * r, Math.sin(j * .785) * r); } ctx.closePath(); ctx.fill(); ctx.restore(); }
    }
    ctx.globalAlpha = 1; requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { burst, get w() { return W; }, get h() { return H; }, count: () => P.length };
}

// ---------------- floating text ----------------
export function floater(host, x, y, text, cls = '') { const old = host.querySelectorAll(':scope>.float'); if (old.length >= 1) old[0].remove(); if (E_SPEED() >= 10) return; const e = h('span', 'float ' + cls, text); e.style.left = x + 'px'; e.style.top = y + 'px'; host.appendChild(e); setTimeout(() => e.remove(), 950); }
css(`.float{position:absolute;pointer-events:none;z-index:30;font-weight:800;white-space:nowrap;transform:translate(-50%,-50%);animation:floatup .95s var(--m-out) forwards}
@keyframes floatup{0%{opacity:0;transform:translate(-50%,-50%) scale(.96)}20%{opacity:.9;transform:translate(-50%,-80%) scale(1)}100%{opacity:0;transform:translate(-50%,-150%) scale(1)}}
:root{--m-out:cubic-bezier(.22,.8,.26,1);--m-inout:cubic-bezier(.45,.05,.3,1);--m-spring:cubic-bezier(.3,1.06,.5,1);--m-soft-spring:cubic-bezier(.3,1.06,.5,1);--m-fast:140ms;--m-base:240ms;--m-slow:520ms}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}`);

// ---------------- code-rendered SFX (off by default) ----------------
export function makeSfx(theme) {
  let ac = null; const S = { on: false }; const B = {}; let lastClick = 0, loading = false;
  // earshot-made recorded-sample cues (assets/sfx/<theme>/*.mp3); falls back to the synth tones if a file is missing
  function load() { if (loading || !theme) return; loading = true; const c = ctx(); const names = ['click_1', 'click_2', 'click_3', 'click_4', 'buy', 'unlock', 'big', 'deny', 'prestige', 'ability']; fetch(`${ASSET}sfx/${theme}/amb.wav`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => c.decodeAudioData(b)).then(d => { B.amb = d; if (S.on) ambOn(); }).catch(() => {}); names.forEach(n => fetch(`${ASSET}sfx/${theme}/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => c.decodeAudioData(b)).then(d => { B[n] = d; }).catch(() => {})); }
  // one master bus: gentle compressor + master gain so stacked cues never clip and levels stay even
  let bus = null; const out = () => { const c = ctx(); if (!bus) { const cp = c.createDynamicsCompressor(); cp.threshold.value = -16; cp.knee.value = 12; cp.ratio.value = 3.5; cp.attack.value = .004; cp.release.value = .18; const mg = c.createGain(); mg.gain.value = .9; cp.connect(mg).connect(c.destination); bus = cp; } return bus; };
  function play(n, v = .7, rate = 1) { const b = B[n]; if (!b || !S.on) return false; const c = ctx(), src = c.createBufferSource(), g = c.createGain(); src.buffer = b; src.playbackRate.value = rate * (1 + (Math.random() - .5) * .08); g.gain.value = v * (1 + (Math.random() - .5) * .2); src.connect(g).connect(out()); src.start(); return true; }
  const ctx = () => ac || (ac = new (window.AudioContext || window.webkitAudioContext)());
  function tone(f, d, type = 'sine', v = .12, t0 = 0, slide = 0) { if (!S.on) return; const c = ctx(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out()); o.start(t); o.stop(t + d + .02); }
  let rr = 0, lastTake = -1; const RR = [1, 1.06, .94, 1.12];
  // soft low "not yet" thud for a starved tap: the click sample pitched down and quieter, throttled harder
  let lastDeny = 0; S.deny = () => { const now = performance.now(); if (now - lastDeny < 260) return; lastDeny = now; lastClick = now; if (B.deny && play('deny', .9, 1)) return; if (B.click_1 && play('click_2', .32, .62)) return; tone(110, .12, 'triangle', .06, 0, -30); };
  S.click = (kind = 'wood') => { const now = performance.now(); if (now - lastClick < 70) return; lastClick = now; if (B.click_1) { let t; do { t = 1 + (Math.random() * 4 | 0); } while (t === lastTake); lastTake = t; if (play('click_' + t, .5)) return; } const k = RR[rr++ % 4] * (1 + (Math.random() - .5) * .04); return kind === 'wood' ? (tone(150 * k, .1, 'triangle', .1, 0, -60), tone(380 * k, .03, 'sine', .018)) : kind === 'click' ? (tone(1500 * k, .018, 'square', .025), tone(380 * k, .05, 'triangle', .05, 0, -160)) : (tone(480 * k, .12, 'sine', .05, 0, -160)); };
  S.buy = () => { if (play('buy', .6)) return; tone(520, .1, 'triangle', .09); tone(780, .14, 'triangle', .08, .06); };
  S.unlock = () => play('unlock', .6) || [392, 523, 659, 784].forEach((f, i) => tone(f, .35, 'triangle', .09, i * .09));
  S.prestige = () => play('prestige', .8) || S.big();
  S.ability = () => play('ability', .55) || S.big();
  // ambience bed: one quiet seamless loop per skin, ~14 dB under the cues, faded in/out, paused when the tab is hidden
  let amb = null; function ambOn() { if (amb || !B.amb || !S.on) return; const c = ctx(), src = c.createBufferSource(), g = c.createGain(); src.buffer = B.amb; src.loop = true; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(.55, c.currentTime + 2.5); src.connect(g).connect(out()); src.start(); amb = { src, g }; }
  function ambOff() { if (!amb) return; const c = ctx(), a = amb; amb = null; a.g.gain.cancelScheduledValues(c.currentTime); a.g.gain.setValueAtTime(a.g.gain.value, c.currentTime); a.g.gain.linearRampToValueAtTime(0, c.currentTime + .6); a.src.stop(c.currentTime + .7); }
  document.addEventListener('visibilitychange', () => { if (!S.on) return; document.hidden ? ambOff() : ambOn(); });
  S.big = () => play('big', .6) || [262, 392, 523, 784, 1047].forEach((f, i) => tone(f, .5, 'sine', .08, i * .1));
  S.toggle = () => { S.on = !S.on; if (S.on) { try { ctx().resume(); } catch {} load(); ambOn(); setTimeout(() => S.buy(), 400); } else ambOff(); return S.on; };
  return S;
}

// ---------------- demo pill + hint ----------------
export function demoPill(E, host, cls = '') {
  const p = h('div', 'demo-pill ' + cls, `<button class="dp-main" type="button"><i class="dp-dot"></i><span class="dp-t"></span></button><span class="dp-speed"></span>`);
  const sp = $('.dp-speed', p); [1, 5, 25].forEach(v => { const b = h('button', 'dp-s', v + '×', { type: 'button', 'data-v': v }); b.onclick = e => { e.stopPropagation(); E.setSpeed(v); }; sp.appendChild(b); });
  $('.dp-main', p).onclick = e => { e.stopPropagation(); E.setDemo(!E.demo); };
  const upd = () => { p.classList.toggle('live', !!E.demo); setText($('.dp-t', p), E.demo ? 'Demo: Live' : 'Manual · tap to resume demo'); sp.querySelectorAll('.dp-s').forEach(b => b.classList.toggle('on', +b.dataset.v === E.speed)); };
  E.on('demo', upd); E.on('speed', upd); upd(); host.appendChild(p); return p;
}
css(`.demo-pill{display:inline-flex;align-items:center;gap:6px;font:700 12px/1 ui-rounded,system-ui,sans-serif;pointer-events:auto}
.demo-pill button{font:inherit;cursor:pointer;border:0;color:inherit;background:transparent}
.dp-main{display:inline-flex;align-items:center;gap:7px;padding:8px 12px;border-radius:99px}
.dp-dot{width:8px;height:8px;border-radius:50%;background:#9a8f7a}
.live .dp-dot{background:#ff5a3c;box-shadow:0 0 0 0 rgba(255,90,60,.6)}
@keyframes dpp{70%{box-shadow:0 0 0 8px rgba(255,90,60,0)}100%{box-shadow:0 0 0 0 rgba(255,90,60,0)}}
.dp-speed{display:inline-flex;gap:2px}.dp-s{padding:6px 7px;border-radius:99px;opacity:.6}.dp-s.on{opacity:1}`);

// ---------------- panels (shared logic; themes skin via classes) ----------------
// opts.icon(i,k) -> image url for a unit row, opts.chain(i) for the tab strip. Screens follow docs/REFERENCE-SCREENS.md.
export const NAV = [['build', 'Build'], ['lab', 'Lab'], ['power', 'Power'], ['heroes', 'Heroes'], ['goals', 'Goals'], ['awards', 'Awards'], ['stats', 'Stats'], ['options', 'Options']];
const RARITY = ['Common', 'Rare', 'Epic', 'Legendary'];
// Legacy tree node -> hero card: role (AdVenture Ages roles), icon, rarity by cost tier
const HERO_ROLE = { head: ['automate', '🏁'], speed20: ['speed', '⏩'], power: ['power', '🔋'], cheapR: ['discount', '🔬'], compound: ['power', '📈'], eureka: ['luck', '💡'], grid2: ['power', '🌐'], offline: ['automate', '🌙'], fastR: ['discount', '📚'], seed: ['automate', '🌱'] };
const heroOf = n => { const [role, icon] = HERO_ROLE[n.id] || ['power', (G.TABS.find(t => 'm_' + t.id === n.id) || {}).icon || '⭐']; return { role, icon }; };
// per-achievement progress 0..1 for the "next goal" bar (where the game exposes a number)
const GOAL_PROG = {
  e1m: s => lg(s.cur[0], 1e6), e1b: s => lg(s.cur[0], 1e9), e1t: s => lg(s.cur[0], 1e12), e1qi: s => lg(s.cur[0], 1e18),
  research10: s => s.research / 10, research25: s => s.research / 25, eup10: s => s.eup.reduce((a, b) => a + b, 0) / 10,
  mile5: s => G.MILESTONES.filter(m => G.msReached(s, m)).length / 5, comp1m: s => lg(s.earned[G.COMP], 1e6), units1m: s => lg(totalUnitsOf(s), 1e6), ability25: s => (s.abilitiesUsed || 0) / 25, prestige5: s => (s.prestiges || 0) / 5,
};
const lg = (v, t) => { const x = G.D(v); return x.lte(1) ? 0 : clamp(x.log10() / Math.log10(t), 0, 1); };
const totalUnitsOf = s => s.units.reduce((a, r) => r.reduce((b, v) => b.add(v), a), G.D(0));
export const nextGoals = (s, n = 3) => G.ACHIEVEMENTS.filter(a => !(s.ach && s.ach[a.id])).slice(0, n).map(a => ({ a, p: GOAL_PROG[a.id] ? clamp(GOAL_PROG[a.id](s), 0, 1) : null }));
const tipEl = h('div', 'pn-tip'); tipEl.style.display = 'none'; document.body.appendChild(tipEl);
export function tip(el, html) {
  const show = () => { const t = typeof html === 'function' ? html() : html; tipEl.innerHTML = t; tipEl.style.display = 'block'; const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, hh = tipEl.offsetHeight; let x = clamp(r.left + r.width / 2 - w / 2, 6, innerWidth - w - 6), y = r.top - hh - 8; if (y < 6) y = r.bottom + 8; tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px'; };
  const hide = () => { tipEl.style.display = 'none'; };
  el.addEventListener('pointerenter', show); el.addEventListener('pointerleave', hide); el.addEventListener('focus', show); el.addEventListener('blur', hide); el.addEventListener('pointerup', () => setTimeout(hide, 1600));
}
export function makePanels(E, host, opts = {}) {
  const s0 = () => E.s; const root = h('div', 'pn'); host.appendChild(root);
  const goal = h('button', 'pn-goal', `<span class="gl-t"></span><span class="gl-bar"><i></i></span>`, { type: 'button', title: 'Next goal' }); goal.onclick = () => show('goals'); root.appendChild(goal);
  const secs = {}; for (const [id] of NAV) { secs[id] = h('section', 'pn-sec pn-' + id); root.appendChild(secs[id]); }
  const upd = []; const reg = f => upd.push(f);
  E.panel = E.panel || 'build';
  reg(() => { const g = nextGoals(s0(), 1)[0]; if (!g) { setText($('.gl-t', goal), '🏆 Every goal complete'); $('.gl-bar i', goal).style.width = '100%'; return; } setText($('.gl-t', goal), `Next goal: ${g.a.name} · ${g.a.desc}`); $('.gl-bar i', goal).style.width = (g.p == null ? 0 : g.p * 100) + '%'; $('.gl-bar', goal).style.display = g.p == null ? 'none' : ''; });
  // ---- build: tab strip, buy x1/x10/x100/max toggle, upgrade icon row, one card per visible tier ----
  const b = secs.build; const chain = h('div', 'pn-chain'); b.appendChild(chain);
  const cn = []; for (let i = 0; i < G.NT; i++) { if (i) chain.appendChild(h('i', 'ch-ar', '›')); const n = h('div', 'ch-n', `<img alt="" draggable="false" src="${opts.chain ? opts.chain(i) : ''}"><b></b><span></span>`); n.title = G.TABS[i].cur; n.onclick = () => { E.manual(); E.setView(i); }; chain.appendChild(n); cn.push(n); }
  reg(() => { const s = s0(), v = E.view; cn.forEach((n, i) => { const vis = G.tabVisible(s, i); n.classList.toggle('lock', !vis); n.classList.toggle('cur', i === v); if (vis) { setText($('b', n), fmt(s.cur[i])); setText($('span', n), G.TABS[i].cur); } }); if (chain._v !== v) { chain._v = v; const c = cn[v]; if (c && chain.scrollWidth > chain.clientWidth) chain.scrollTo({ left: c.offsetLeft - chain.clientWidth / 2 + c.offsetWidth / 2, behavior: 'smooth' }); } });
  const tools = h('div', 'pn-tools'); b.appendChild(tools);
  const flow = h('div', 'pn-flow'); tools.appendChild(flow);
  const modes = h('div', 'pn-modes', '<span>Buy</span>'); const modeB = BUY_MODES.map(([k]) => { const x = h('button', 'pn-mode', k === 'max' ? 'Max' : '×' + k, { type: 'button', 'data-m': k }); x.onclick = () => E.setBuyMode(k); modes.appendChild(x); return x; }); tools.appendChild(modes);
  E.on('buymode', () => modeB.forEach(x => x.classList.toggle('on', x.dataset.m === E.buyMode))); modeB.forEach(x => x.classList.toggle('on', x.dataset.m === E.buyMode));
  const iconRow = h('div', 'pn-icons'); b.appendChild(iconRow); let iconSig = '', iconItems = [];
  const mkIcon = (txt, cls, tipf, onclick, can) => { const x = h('button', 'pn-ico ' + cls, txt, { type: 'button' }); tip(x, tipf); if (onclick) x.onclick = () => { E.manual(); onclick(); }; x._can = can; iconRow.appendChild(x); iconItems.push(x); return x; };
  function buildIcons(s, i) {
    iconRow.innerHTML = ''; iconItems = []; const T = G.TABS[i];
    if (i > 0) mkIcon(`⚡<small>×${2 ** s.eup[i]}</small>`, 'eup', () => `<b>${T.cur} → ⚡ upgrade #${s.eup[i] + 1}</b>Doubles all ⚡ production.<br>Costs ${fmt(G.eupCost(s, i))} ${T.cur} (you have ${fmt(s.cur[i])}).`, () => E.buyEup(i), () => s0().cur[i].gte(G.eupCost(s0(), i)));
    for (const [id, P] of Object.entries(G.POWERS)) if (P.tab === i) mkIcon(`${P.icon}<small>L${G.powerLvl(s, id)}</small>`, 'pow', () => `<b>${P.name} L${G.powerLvl(s0(), id)}</b>${P.desc}<br>Next: ${fmt(G.powerCost(s0(), id))} ${T.cur}`, () => E.buyPower(id), () => G.powerLvl(s0(), id) < P.max && s0().cur[i].gte(G.powerCost(s0(), id)));
    if (i === G.ORE) mkIcon(`🔩<small>drill</small>`, 'pow', () => `<b>Steel Drill warp</b>Run ${Math.round(G.drillSec(s0()) / 60)} min of production at once.<br>Costs ${fmt(G.drillCost(s0()))} Ore, ${Math.ceil(G.cooldownLeft(s0(), 'drill'))}s cooldown left.`, () => E.useDrill(E.view), () => G.cooldownLeft(s0(), 'drill') <= 0 && s0().cur[G.ORE].gte(G.drillCost(s0())));
    if (i === G.SI) mkIcon(`📡<small>${G.sensorCount(s)}</small>`, 'pow', () => `<b>Sensor (auto-buyer)</b>Buys the cheapest card in a tab ≤10% of ⚡, once a second.<br>Next sensor: ${fmt(G.sensorCost(s0()))} Silicon`, () => E.buySensor(E.view), () => !(s0().sensor && s0().sensor[E.view]) && s0().cur[G.SI].gte(G.sensorCost(s0())));
    for (const m of G.MILESTONES) if (m.i === i) mkIcon(`★`, 'ms ' + (G.msReached(s, m) ? 'got' : ''), () => `<b>${m.name}</b>${m.desc}<br>${G.msReached(s0(), m) ? 'Reached' : `Reach ${fmt(m.at)} ${T.cur} this run (${fmt(s0().earned[i])})`}`, null, null);
    G.breakthroughsFor(s, i).slice(-10).forEach(bt => mkIcon('🔬', 'bt got', () => `<b>Breakthrough #${bt.n}</b>${bt.text}`, null, null));
    if (!iconItems.length) iconRow.appendChild(h('span', 'pn-ico-empty', 'Upgrades for this tab appear here.'));
  }
  reg(() => { const s = s0(), i = E.view, sig = i + '|' + s.eup[i] + '|' + (s.bt || []).length + '|' + G.MILESTONES.filter(m => m.i === i && G.msReached(s, m)).length + '|' + Object.values(s.pw || {}).join(',') + '|' + G.sensorCount(s); if (sig !== iconSig) { iconSig = sig; buildIcons(s, i); }
    for (const x of iconItems) if (x._can) { const c = !!x._can(); x.classList.toggle('can', c); x.disabled = !c; } });
  const rows = []; const list = h('div', 'pn-list'); b.appendChild(list);
  for (let i = 0; i < G.NT; i++) for (let k = 0; k < G.TIERS; k++) {
    const r = h('div', 'u', `<img class="u-ic" alt="" draggable="false"><div class="u-main"><div class="u-top"><b class="u-name"></b><span class="u-n"></span></div><div class="u-sub"></div><div class="u-cyc" title="Production cycle"><i></i></div><div class="u-ms"></div><div class="u-bar" title="Savings toward the next buy"><i></i></div></div><div class="u-act"><button class="pn-btn buy1" type="button"></button><button class="pn-btn buyM" type="button"></button></div>`);
    r.style.display = 'none'; r._i = i; r._k = k; list.appendChild(r); rows.push(r);
    r.querySelector('.u-ic').src = opts.icon ? opts.icon(i, k) : ''; r.querySelector('.u-ic').dataset.era = i; r.dataset.tier = k;
    r.querySelector('.buy1').onclick = () => { E.manual(); E.buy(i, k, E.buyCount()); }; r.querySelector('.buyM').onclick = () => { E.manual(); E.buyMax(i, k); };
    $('.u-name', r).textContent = G.TABS[i].units[k];
    tip($('.u-ic', r), () => { const s = s0(), T = G.TABS[i]; const out = k === 0 ? T.cur : G.TABS[i].units[k - 1]; return `<b>${T.units[k]}</b>Each makes 1 ${out} every ${fmt(G.cycleTime(s, i, k))}s (base ${G.CYCLES[k]}s).<br>Owning ${fmt(G.nextMilestone(s, i, k))} halves the cycle again.<br>Price ×${G.costR(k).toFixed(2)} per unit bought.`; });
  }
  reg(() => {
    const s = s0(), i = E.view, t = G.TABS[i], net = E.net(i), en = s.cur[G.ENERGY];
    const nt = G.nextTab(s);
    flow.className = 'pn-flow ok'; setText(flow, `${t.icon} ${t.cur} ${fmt(s.cur[i])} (+${fmt(net)}/s) · every card is bought with ⚡ ${fmt(en)}${nt >= 0 && G.tabVisible(s, nt - 1 < 0 ? 0 : nt - 1) ? ` · next tab ${G.TABS[nt].cur} at ${fmt(G.TAB_AT[nt] || 0)} ⚡/s` : ''}`);
    for (const r of rows) {
      const ri = r._i, k = r._k; if (ri !== i) { if (r.style.display !== 'none') r.style.display = 'none'; continue; }
      const vis = G.unitVisible(s, i, k); r.style.display = vis ? '' : 'none'; if (!vis) continue;
      const open = G.unitUnlocked(s, i, k), q = E.quote(i, k), u = s.units[i][k], sl = G.speedLevel(s, i, k), nm = G.nextMilestone(s, i, k);
      r.classList.toggle('locked', !open);
      setText($('.u-n', r), `${fmt(u.floor())}${open ? '' : ''}`);
      const what = k === 0 ? t.cur : t.units[k - 1], rps = G.ratePerSec(s, i, k);
      setText($('.u-sub', r), open ? `${fmt(rps)} ${what}/s · cycle ${fmt(G.cycleTime(s, i, k))}s · ⚡ ${fmt(G.unitCost(s, i, k))} each` : (() => { const rq = G.unitReq(i, k); return rq.tab != null ? `🔒 Unlock the ${G.TABS[rq.tab].cur} tab first` : `🔒 Own ${rq.n} ${G.TABS[rq.i].units[rq.k]} first`; })());
      $('.u-cyc i', r).style.width = (open && u.gte(1) ? clamp((s.prog[i][k] || 0) * 100, 0, 100) : 0) + '%';
      setText($('.u-ms', r), `⏩ speed L${sl}${sl >= G.MS_CAP ? ' (max)' : ` · ${fmt(u)}/${fmt(nm)} → ×2 faster`}`);
      $('.u-bar i', r).style.width = clamp(100 * en.div(G.unitCost(s, i, k)).toNumber(), 0, 100) + '%';
      const b1 = $('.buy1', r), bm = $('.buyM', r), mode = E.buyMode;
      setText(b1, mode === 'max' ? `Buy max${q.mx ? ' ' + fmt(q.mx) : ''}` : `Buy ×${q.n} · ${fmt(q.cost)}`); setText(bm, q.mx >= 1 ? `Max ${fmt(q.mx)}` : 'Max'); setDis(b1, !open || !q.ok); setDis(bm, !open || q.mx < 1);
      bm.style.display = mode === 'max' ? 'none' : '';
    }
  });
  // ---- lab: AI research + free research ad ----
  const R = secs.lab; R.innerHTML = `<div class="pn-card"><p class="pn-r1"></p><button class="pn-btn research" type="button"></button><button class="pn-btn sm adres" type="button"></button><ul class="pn-log"></ul></div>`;
  $('.research', R).onclick = () => { E.manual(); E.research(); }; $('.adres', R).onclick = () => E.adResearch();
  reg(() => { const s = s0(), ok = G.tabVisible(s, G.AI); setText($('.pn-r1', R), ok ? `Breakthroughs this run: ${s.research}. Each roll is random: a unit, a whole tab, ⚡ production, or everything gets a permanent multiplier.` : 'Unlock the Intelligence tab to research breakthroughs.');
    setText($('.research', R), `AI Research → breakthrough #${s.research + 1} · ${fmt(G.researchCost(s))} Intelligence`); setDis($('.research', R), !ok || s.cur[G.AI].lt(G.researchCost(s)));
    const ar = $('.adres', R), fl = G.freeResearchLeft(s); ar.style.display = Ads.provider === 'off' ? 'none' : ''; setText(ar, fl > 0 ? `📺 Free research in ${clock(Math.ceil(fl / 1000))}` : '📺 Watch an ad: free breakthrough'); setDis(ar, !ok || fl > 0 || !E.adOk());
    setHTML($('.pn-log', R), (s.history || []).slice(0, 8).map(x => `<li>${x}</li>`).join('')); });
  // ---- power: abilities + ad boost ----
  const Pw = secs.power; Pw.innerHTML = `<div class="pn-card"><p class="pn-p1"></p><div class="pn-abs"></div><p class="pn-p2"></p><button class="pn-btn sm adboost" type="button"></button></div>`;
  for (const a of G.ABILITIES) { const bt = h('button', 'pn-btn ab', '', { type: 'button', 'data-id': a.id }); bt.onclick = () => { E.manual(); E.ability(a.id); }; $('.pn-abs', Pw).appendChild(bt); }
  $('.adboost', Pw).onclick = () => E.adBoost();
  reg(() => { const s = s0(), ok = G.tabVisible(s, G.COMP); setText($('.pn-p1', Pw), ok ? `🔋 Power ${Math.floor(s.power || 0)} / ${G.powerCap(s)} (+${G.powerRate(s).toFixed(2)}/s from Compute)` : 'Unlock the Compute tab to generate Power for abilities.');
    for (const bt of $('.pn-abs', Pw).children) { const a = G.ABILITIES.find(x => x.id === bt.dataset.id), left = G.buffLeft(s, a.id), cd = G.cooldownLeft(s, a.id);
      setHTML(bt, `<b>${a.name}</b> · ${a.cost}🔋<small>${left > 0 ? `active ${Math.ceil(left)}s` : cd > 0 ? `cooldown ${Math.ceil(cd)}s` : a.desc}</small>`); setDis(bt, !ok || (s.power || 0) < a.cost || cd > 0); bt.classList.toggle('active', left > 0); }
    const bl = G.adBoostLeft(s), dl = G.droneLeft(s), ab = $('.adboost', Pw); setText($('.pn-p2', Pw), `Boosts: ${bl > 0 ? `📺 ×2 for ${clock(Math.ceil(bl))}` : 'no ad boost'}${dl > 0 ? ` · drone ×${s.droneMult} for ${clock(Math.ceil(dl))}` : ''}`);
    ab.style.display = Ads.provider === 'off' ? 'none' : ''; const cd = G.adCooldown(s); setText(ab, cd > 0 ? `📺 Next ad in ${Math.ceil(cd / 1000)}s` : '📺 Watch an ad: ×2 production for 4h'); setDis(ab, !E.adOk()); });
  // ---- heroes: collection of Legacy-tree cards + breakthrough cards (AdVenture Ages Heroes) ----
  const Hs = secs.heroes; Hs.innerHTML = `<div class="pn-card"><p class="pn-g1"></p><div class="pn-row2"><button class="pn-btn prestige" type="button"></button><button class="pn-btn sm treeall" type="button">⬆ Promote all affordable</button></div><div class="pn-row2 hsort"></div><div class="pn-heroes"></div><p class="pn-g2">Breakthroughs (this run)</p><div class="pn-bts"></div></div>`;
  let sortBy = 'rarity'; const hs = $('.hsort', Hs); hs.appendChild(h('span', '', 'Sort'));
  for (const k of ['rarity', 'role', 'level']) { const x = h('button', 'pn-mode' + (k === sortBy ? ' on' : ''), k[0].toUpperCase() + k.slice(1), { type: 'button' }); x.onclick = () => { sortBy = k; [...hs.querySelectorAll('button')].forEach(y => y.classList.toggle('on', y === x)); heroSig = ''; }; hs.appendChild(x); }
  $('.prestige', Hs).onclick = () => { if (E.demo || confirm('Singularity: reset this run for Legacy? (permanent production multiplier)')) E.prestige(); }; $('.treeall', Hs).onclick = () => E.buyAllTree();
  const heroHost = $('.pn-heroes', Hs); let heroSig = '', heroEls = {};
  reg(() => { const s = s0(), pg = G.prestigeGain(s);
    setText($('.pn-g1', Hs), `Legacy ${fmt(s.legacy || 0)} to spend · all-time ${fmt(s.legacyTotal)} = ×${fmt(G.prestigeMult(s))} production · ${s.prestiges || 0} Singularities`);
    setText($('.prestige', Hs), `Singularity (rank up): +${fmt(pg)} Legacy`); setDis($('.prestige', Hs), pg.lt(1));
    const sig = sortBy + '|' + G.TREE.map(n => G.treeLvl(s, n.id)).join(','); if (sig !== heroSig) { heroSig = sig; const order = [...G.TREE].sort((x, y) => sortBy === 'role' ? heroOf(x).role.localeCompare(heroOf(y).role) : sortBy === 'level' ? G.treeLvl(s, y.id) - G.treeLvl(s, x.id) : G.D(y.cost(0)).cmp(G.D(x.cost(0)))); heroHost.innerHTML = ''; heroEls = {};
      for (const n of order) { const hd = heroOf(n), tier = Math.min(3, Math.floor(Math.log10(Math.max(1, G.D(n.cost(0)).toNumber())) / 1.2)); const c = h('button', 'hero-card r' + tier, `<i class="hc-ic">${hd.icon}</i><b>${n.name}</b><em>${RARITY[tier]} · ${hd.role}</em><small>${n.desc}</small><span class="hc-lv"></span><span class="hc-go"></span>`, { type: 'button' }); c.onclick = () => { E.manual(); E.buyTree(n.id); }; heroHost.appendChild(c); heroEls[n.id] = c; } }
    for (const n of G.TREE) { const c = heroEls[n.id], l = G.treeLvl(s, n.id); if (!c) continue; c.classList.toggle('owned', l > 0); setText($('.hc-lv', c), `Lv ${l}${n.max === Infinity ? '' : '/' + n.max}`); const cap = l >= n.max; setText($('.hc-go', c), cap ? 'MAX' : `▲ ${fmt(G.treeCost(s, n.id))}`); c.disabled = cap || s.legacy.lt(G.treeCost(s, n.id)); }
    const bts = (s.bt || []).slice(-12).reverse(); const bh = bts.map(x => `<div class="bt-card"><i>${x.kind === 'space' ? '🚀' : x.kind === 'energy' ? '⚡' : x.kind === 'all' ? '🌐' : '🔬'}</i><b>#${x.n}</b><small>${x.text}</small></div>`).join('') || '<small>No breakthroughs yet: reach Intelligence and research.</small>'; setHTML($('.pn-bts', Hs), bh); });
  // ---- goals (missions): next goal first, progress bars, prestige = rank up ----
  const Gs = secs.goals; Gs.innerHTML = `<div class="pn-card"><p class="pn-m1"></p><div class="pn-missions"></div></div>`;
  reg(() => { const s = s0(), left = G.ACHIEVEMENTS.length - Object.keys(s.ach || {}).length, gs = nextGoals(s, 6), nm = G.MILESTONES.filter(m => !G.msReached(s, m)).slice(0, 3);
    setText($('.pn-m1', Gs), `${left} goals left · each earned goal gives +2% production. Finish them, then Singularity to rank up.`);
    setHTML($('.pn-missions', Gs), gs.map((g, n) => `<div class="mission${n === 0 ? ' next' : ''}"><b>${n === 0 ? '➡ NEXT · ' : ''}${g.a.name}</b><small>${g.a.desc}</small>${g.p != null ? `<span class="m-bar"><i style="width:${(g.p * 100).toFixed(0)}%"></i></span>` : ''}</div>`).join('') + nm.map(m => `<div class="mission ms"><b>★ ${m.name}</b><small>${m.desc} · ${fmt(s.earned[m.i])}/${fmt(m.at)} ${G.TABS[m.i].cur}</small><span class="m-bar"><i style="width:${(lg(s.earned[m.i], m.at) * 100).toFixed(0)}%"></i></span></div>`).join('')); });
  // ---- awards ----
  const A = secs.awards; A.innerHTML = `<div class="pn-card"><p class="pn-a1"></p><div class="pn-ach"></div></div>`;
  reg(() => { const s = s0(), got = Object.keys(s.ach || {}).length; setText($('.pn-a1', A), `🏆 ${got}/${G.ACHIEVEMENTS.length} achievements · ×${G.achMult(s).toNumber().toFixed(2)} production`);
    if (E.panel === 'awards') setHTML($('.pn-ach', A), G.ACHIEVEMENTS.map(a => `<div class="ach ${s.ach && s.ach[a.id] ? 'got' : ''}"><b>${s.ach && s.ach[a.id] ? a.name : '🔒 ' + a.name.replace(/^\S+\s/, '')}</b><small>${a.desc}</small></div>`).join('')); });
  // ---- stats ----
  const St = secs.stats; St.innerHTML = `<div class="pn-card"><div class="pn-stats"></div></div>`;
  reg(() => { if (E.panel !== 'stats') return; const s = s0(), tu = totalUnitsOf(s), ms = G.MILESTONES.filter(m => G.msReached(s, m)).length, tabs = G.TABS.filter((_, i) => G.tabVisible(s, i)).length;
    const rows = [['⚡ Energy', fmt(s.cur[0])], ['⚡ per second', fmt(G.energyRate(s))], ['⚡ made this run', fmt(s.earned[0])], ['Time played (this run)', clock(Math.floor(s.clock || 0)) || '0:00'], ['This session', clock(Math.floor((Date.now() - E.started) / 1000)) || '0:00'], ['Tabs unlocked', `${tabs}/${G.NT}`], ['Units owned', fmt(tu)], ['Units bought', fmt(s.bought.reduce((a, r) => a + r.reduce((x, y) => x + y, 0), 0))], ['Energy upgrades', s.eup.reduce((a, b) => a + b, 0)], ['Milestones', `${ms}/${G.MILESTONES.length}`], ['Breakthroughs', s.research], ['Abilities used', s.abilitiesUsed || 0], ['Achievements', `${Object.keys(s.ach || {}).length}/${G.ACHIEVEMENTS.length}`], ['Singularities', s.prestiges || 0], ['Legacy (all-time)', fmt(s.legacyTotal)], ['Production multiplier (Legacy)', '×' + fmt(G.prestigeMult(s))]];
    setHTML($('.pn-stats', St), rows.map(([k, v]) => `<div class="st"><span>${k}</span><b>${v}</b></div>`).join('')); });
  // ---- options: save export/import, sound, demo, wipe ----
  const O = secs.options; O.innerHTML = `<div class="pn-card"><div class="pn-row2"><button class="pn-btn sm o-snd" type="button"></button><button class="pn-btn sm o-demo" type="button"></button></div><p>Save (copy this text to move your game):</p><textarea class="o-text" rows="3" spellcheck="false"></textarea><div class="pn-row2"><button class="pn-btn sm o-exp" type="button">Export save</button><button class="pn-btn sm o-imp" type="button">Import save</button><button class="pn-btn sm o-wipe" type="button">Wipe save</button></div><p class="o-msg"></p></div>`;
  const ta = $('.o-text', O), msg = $('.o-msg', O), say = t => { msg.textContent = t; };
  $('.o-exp', O).onclick = () => { E.save(); ta.value = E.exportSave(); ta.select(); say('Exported ' + ta.value.length + ' characters. Copy it somewhere safe.'); try { navigator.clipboard && navigator.clipboard.writeText(ta.value); } catch {} };
  $('.o-imp', O).onclick = () => say(E.importSave(ta.value) ? 'Save imported.' : 'That text is not a valid save.');
  let wipeArm = 0; $('.o-wipe', O).onclick = () => { if (Date.now() - wipeArm < 4000) { E.wipe(); say('Save wiped. New run.'); wipeArm = 0; } else { wipeArm = Date.now(); say('Tap Wipe again within 4 seconds to erase everything.'); } };
  $('.o-snd', O).onclick = () => { const b = document.querySelector('.snd'); if (b) b.click(); };
  $('.o-demo', O).onclick = () => E.setDemo(!E.demo);
  reg(() => { if (E.panel !== 'options') return; const b = document.querySelector('.snd'); setText($('.o-snd', O), `Sound: ${b && /🔊/.test(b.textContent) ? 'on' : 'off'}`); setText($('.o-demo', O), `Demo: ${E.demo ? 'on' : 'off'} (tap to toggle)`); });

  function show(id) { E.panel = id; for (const k in secs) secs[k].style.display = k === id ? '' : 'none'; root.dataset.panel = id; for (let e = root; e; e = e.parentElement) if (e.scrollTop) e.scrollTop = 0; goal.style.display = id === 'goals' ? 'none' : ''; E.emit('panel', { id }); upd.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
  let n = 0; E.on('frame', () => { if (++n % 3) return; for (const f of upd) { try { f(); } catch (e) { console.error(e); } } });
  E.on('buymode', () => upd.forEach(f => f()));
  show(E.panel); return { show, root, secs };
}
css(`.pn-chain{display:flex;align-items:center;gap:2px;margin:0 0 8px;padding:6px 4px;overflow-x:auto;scrollbar-width:none;border-radius:14px;background:rgba(0,0,0,.06)}.pn-chain::-webkit-scrollbar{display:none}
.ch-n{flex:1 0 46px;display:flex;flex-direction:column;align-items:center;gap:1px;padding:4px 2px;border-radius:12px;cursor:pointer;transition:background var(--m-base) var(--m-out),opacity var(--m-base);font-size:10px;line-height:1.15;min-width:44px;touch-action:manipulation}
.ch-n img{width:30px;height:30px;object-fit:contain}.ch-n b{font-size:12px;font-variant-numeric:tabular-nums}.ch-n span{opacity:.75;font-size:10px;text-transform:uppercase;letter-spacing:.05em}
.ch-n.lock{opacity:.28;pointer-events:none;filter:grayscale(1)}.ch-n.cur{background:rgba(255,255,255,.5);box-shadow:0 0 0 2px currentColor}
.ch-ar{opacity:.4;font-style:normal;font-size:16px}
.pn-btn{font:inherit;cursor:pointer;touch-action:manipulation}.pn-btn:disabled{cursor:default}
.pn-goal{display:flex;flex-direction:column;gap:4px;width:100%;margin:0 0 8px;padding:7px 10px;border:0;border-radius:12px;background:rgba(255,255,255,.4);color:inherit;font:700 12px/1.25 inherit;text-align:left;cursor:pointer;box-shadow:inset 0 0 0 2px currentColor}
.gl-bar{display:block;height:5px;border-radius:9px;background:rgba(0,0,0,.18);overflow:hidden}.gl-bar i{display:block;height:100%;width:0;background:currentColor;opacity:.8;transition:width .4s}
.pn-modes{display:flex;align-items:center;gap:6px;margin:4px 0;font-size:12px;font-weight:800}.pn-mode{font:inherit;font-size:12px;font-weight:800;padding:6px 10px;border-radius:99px;border:0;cursor:pointer;background:rgba(0,0,0,.12);color:inherit;touch-action:manipulation;min-height:32px}.pn-mode.on{background:currentColor}.pn-mode.on{color:inherit;box-shadow:inset 0 0 0 2px rgba(255,255,255,.7),0 0 0 2px currentColor;background:rgba(255,255,255,.7)}
.pn-icons{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px;min-height:40px;align-items:center}
.pn-ico{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:42px;height:42px;padding:2px 4px;border-radius:12px;border:0;font-size:18px;line-height:1;cursor:pointer;color:inherit;background:rgba(0,0,0,.1);touch-action:manipulation}.pn-ico small{font-size:9px;font-weight:800;opacity:.8}.pn-ico:disabled{cursor:default;opacity:.55}.pn-ico.can{opacity:1;box-shadow:0 0 0 2px #e0a93a,0 0 10px rgba(224,169,58,.7);background:rgba(255,235,170,.75)}.pn-ico.ms{opacity:.35}.pn-ico.ms.got,.pn-ico.bt{opacity:1;background:rgba(255,240,190,.55);cursor:help}.pn-ico-empty{font-size:12px;opacity:.6}
.pn-tip{position:fixed;z-index:99999;max-width:min(260px,86vw);padding:8px 10px;border-radius:10px;background:rgba(26,16,8,.95);color:#fbe9bd;font:600 12px/1.35 system-ui,sans-serif;pointer-events:none;box-shadow:0 8px 20px rgba(0,0,0,.45)}.pn-tip b{display:block;font-size:13px;margin-bottom:2px;color:#ffd36a}
.pn-list{display:flex;flex-direction:column;gap:8px}.u{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center}.u.locked{opacity:.65}
.u-ic{width:52px;height:52px;object-fit:contain}.u-top{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.u-n{font-variant-numeric:tabular-nums;font-size:.85em;opacity:.85}
.u-sub{font-size:.76em;opacity:.78;margin-top:2px}.u-ms{font-size:.68em;opacity:.7;margin-top:2px}.u-cyc,.u-bar{height:5px;border-radius:9px;margin-top:5px;overflow:hidden;background:rgba(0,0,0,.13)}.u-cyc i,.u-bar i{display:block;height:100%;width:0}.u-cyc i{background:#4a8bd0;opacity:.85}.u-bar i{transition:width .25s}
.u-act{display:flex;flex-direction:column;gap:4px}
@media (max-width:820px){.u-act{flex-direction:row;flex-wrap:wrap;justify-content:flex-end}.pn-btn,.navb{min-height:44px;min-width:44px}.pn-mode{min-height:40px}.demo-pill .dp-t{display:none}.u{grid-template-columns:auto 1fr}.u-act{grid-column:1/3}}.pn-row2{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0;align-items:center}.pn-flow{font-size:.82em;margin-bottom:4px}
.pn-card p{margin:.3em 0}.pn-abs{display:flex;flex-direction:column;gap:6px;margin-top:8px}.ab small{display:block;opacity:.75;font-weight:500}.pn-btn.ab{text-align:left}
.pn-heroes{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:8px 0}.hero-card{position:relative;display:flex;flex-direction:column;gap:2px;padding:8px 8px 30px;border-radius:12px;border:0;text-align:left;font:inherit;color:inherit;cursor:pointer;background:rgba(255,255,255,.45);box-shadow:inset 0 0 0 2px rgba(0,0,0,.18)}.hero-card:disabled{cursor:default}.hero-card .hc-ic{font-style:normal;font-size:26px}.hero-card b{font-size:13px}.hero-card em{font-style:normal;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;opacity:.75}.hero-card small{font-size:11px;opacity:.8;line-height:1.25}.hero-card .hc-lv{position:absolute;left:8px;bottom:7px;font-size:11px;font-weight:800}.hero-card .hc-go{position:absolute;right:8px;bottom:7px;font-size:11px;font-weight:800}.hero-card.owned{background:rgba(255,240,190,.7)}.hero-card.r1{box-shadow:inset 0 0 0 2px #4a8bd0}.hero-card.r2{box-shadow:inset 0 0 0 2px #9a5bd0}.hero-card.r3{box-shadow:inset 0 0 0 2px #e0a93a,0 0 10px rgba(224,169,58,.5)}
.pn-bts{display:flex;flex-wrap:wrap;gap:6px}.bt-card{padding:5px 8px;border-radius:10px;background:rgba(255,255,255,.4);font-size:11px;max-width:220px}.bt-card i{font-style:normal;margin-right:4px}.bt-card small{display:block;opacity:.8}.pn-g2{font-weight:800;margin-top:10px!important}
.pn-missions{display:flex;flex-direction:column;gap:6px;margin-top:8px}.mission{padding:7px 10px;border-radius:12px;background:rgba(255,255,255,.35)}.mission.next{background:rgba(255,235,170,.8);box-shadow:inset 0 0 0 2px #e0a93a}.mission small{display:block;opacity:.75}.m-bar{display:block;height:5px;border-radius:9px;margin-top:5px;background:rgba(0,0,0,.14);overflow:hidden}.m-bar i{display:block;height:100%;background:#6e7c2c}
.pn-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:4px 14px}.st{display:flex;justify-content:space-between;gap:8px;padding:5px 2px;border-bottom:1px dashed rgba(0,0,0,.18);font-size:12px}.st b{font-variant-numeric:tabular-nums}
.o-text{width:100%;box-sizing:border-box;font:11px ui-monospace,monospace;border-radius:8px;border:1px solid rgba(0,0,0,.3);padding:6px;resize:vertical}.o-msg{font-size:12px;opacity:.85;min-height:1.4em}
.pn-ach{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.ach small{display:block;opacity:.7}.ach:not(.got){opacity:.55}.pn-log{margin:8px 0 0;padding-left:18px;font-size:.8em}`);

// ---------------- toast ----------------
export function toast(host, html, cls = '', ms = 4200) { const d = h('div', 'toast ' + cls, html); host.appendChild(d); requestAnimationFrame(() => d.classList.add('in')); setTimeout(() => { d.classList.remove('in'); setTimeout(() => d.remove(), 500); }, ms); return d; }
css(`.toast{pointer-events:none;opacity:0;transform:translateY(10px) scale(.96);transition:all .35s var(--m-spring)}.toast.in{opacity:1;transform:none}`);
