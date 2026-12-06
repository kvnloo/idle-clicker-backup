// Shared kit for the three pretotypes: DOM helpers, particles, floaters, code-rendered SFX, demo pill, and the data-driven game panels.
// Panels only READ/CALL src/game.js through the engine. Each theme supplies its own skin + layout; the logic is shared so all three stay faithful.
import { G, fmt, clock } from './engine.js';

export const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const E_SPEED = () => (window.__proto && window.__proto.E && window.__proto.E.demo ? window.__proto.E.speed : 1);
export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, cls = '', html = '', attrs = {}) { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
export function css(text) { const s = document.createElement('style'); s.textContent = text; document.head.appendChild(s); }
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const rnd = (a, b) => a + Math.random() * (b - a);
export const ASSET = 'assets/';
export const ERA_NAMES = ['Money', 'Dirt', 'Ore', 'Silicon', 'Chips', 'Compute', 'Intelligence', 'Stars'];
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
// opts.icon(i,k) -> image url for a unit row, opts.names for nav, opts.toastHost for achievements
export const NAV = [['build', 'Build'], ['land', 'Land'], ['lab', 'Lab'], ['power', 'Power'], ['legacy', 'Legacy'], ['awards', 'Awards']];
export function makePanels(E, host, opts = {}) {
  const s0 = () => E.s; const root = h('div', 'pn'); host.appendChild(root);
  const secs = {}; for (const [id] of NAV) { secs[id] = h('section', 'pn-sec pn-' + id); root.appendChild(secs[id]); }
  const upd = []; const reg = f => upd.push(f);
  E.panel = E.panel || 'build';
  // ---- build: tab tools + one row per visible tier ----
  const b = secs.build; const tools = h('div', 'pn-tools'); b.appendChild(tools);
  const chain = h('div', 'pn-chain'); b.insertBefore(chain, tools);
  const cn = []; for (let i = 0; i < G.NT; i++) { if (i) chain.appendChild(h('i', 'ch-ar', '›')); const n = h('div', 'ch-n', `<img alt="" draggable="false" src="${opts.chain ? opts.chain(i) : ''}"><b></b><span></span>`); n.title = G.TABS[i].cur; n.onclick = () => { E.manual(); E.setView(i); }; chain.appendChild(n); cn.push(n); }
  reg(() => { const s = s0(), v = E.view; cn.forEach((n, i) => { const vis = G.tabVisible(s, i); n.classList.toggle('lock', !vis); n.classList.toggle('cur', i === v); n.classList.toggle('src', i === v - 1); n.classList.toggle('dst', i === v + 1); n.classList.toggle('starve', !!(vis && G.isConverter(i) && s.starved[i])); if (vis) { setText($('b', n), fmt(s.cur[i])); setText($('span', n), G.TABS[i].cur); } }); if (chain._v !== v) { chain._v = v; const c = cn[v]; if (c && chain.scrollWidth > chain.clientWidth) chain.scrollTo({ left: c.offsetLeft - chain.clientWidth / 2 + c.offsetWidth / 2, behavior: 'smooth' }); } });
  const flow = h('div', 'pn-flow'); tools.appendChild(flow);
  const sellRow = h('div', 'pn-row2'); const bSell = h('button', 'pn-btn sm', '', { type: 'button' }), bSellNow = h('button', 'pn-btn sm', '', { type: 'button' }), bLogi = h('button', 'pn-btn sm', '', { type: 'button' }), bUpAll = h('button', 'pn-btn sm', '', { type: 'button' }), bPlanet = h('button', 'pn-btn sm', '', { type: 'button' });
  sellRow.append(bSell, bSellNow, bLogi, bUpAll, bPlanet); tools.appendChild(sellRow);
  bSell.onclick = () => E.toggleSell(E.view); bSellNow.onclick = () => E.sellNow(E.view); bLogi.onclick = () => E.logistics(E.view); bUpAll.onclick = () => E.upgradeAll(E.view); bPlanet.onclick = () => E.colonize();
  const rows = []; const list = h('div', 'pn-list'); b.appendChild(list);
  for (let i = 0; i < G.NT; i++) for (let k = 0; k < G.TIERS; k++) {
    const r = h('div', 'u', `<img class="u-ic" alt="" draggable="false"><div class="u-main"><div class="u-top"><b class="u-name"></b><span class="u-n"></span></div><div class="u-sub"></div><div class="u-bar"><i></i></div></div><div class="u-act"><button class="pn-btn buy1" type="button"></button><button class="pn-btn buyM" type="button"></button><button class="pn-btn up" type="button"></button></div>`);
    r.style.display = 'none'; r._i = i; r._k = k; list.appendChild(r); rows.push(r);
    r.querySelector('.u-ic').src = opts.icon ? opts.icon(i, k) : ''; r.querySelector('.u-ic').dataset.era = i; r.dataset.tier = k;
    r.querySelector('.buy1').onclick = () => E.buy(i, k, 1); r.querySelector('.buyM').onclick = () => E.buyMax(i, k); r.querySelector('.up').onclick = () => E.upgrade(i, k);
    $('.u-name', r).textContent = G.TABS[i].units[k];
  }
  reg(() => {
    const s = s0(), i = E.view, t = G.TABS[i], net = G.curNet(s, i), prev = i > 0 ? G.TABS[i - 1].cur : '';
    // flow line (debounced like the classic UI: only flip text after it is stable)
    const make = G.workerOut(s, i), nx = i + 1 < G.NT && G.tabVisible(s, i + 1) ? i + 1 : -1;
    let txt, cls = 'ok';
    if (G.isConverter(i) && s.starved[i]) { txt = `⚠ Starved: need more ${prev}`; cls = 'warn'; }
    else if (nx >= 0 && G.isConverter(nx) && G.workerOut(s, nx).mul(G.ratio(s, nx)).gt(make.mul(1.0001))) { txt = `⚠ Bottleneck for ${G.TABS[nx].cur}: hire more ${t.units[0]}`; cls = 'warn'; }
    else txt = i === 0 ? 'Workers earn Money. Everything is paid in Money + 1 acre.' : G.isConverter(i) ? `✓ ${t.units[0]} turn ${+G.ratio(s, i).toFixed(2)} ${prev} into 1 ${t.cur}` : `✓ ${t.units[0]} pull ${t.cur} from the ground`;
    flow.className = 'pn-flow ' + cls; setText(flow, `${txt}  ·  ${t.cur} ${fmt(s.cur[i])} (${net.gte(0) ? '+' : ''}${fmt(net)}/s)`);
    sellRow.style.display = i === 0 ? 'none' : ''; const on = s.sell && s.sell[i];
    setText(bSell, on ? `Auto-sell ON · $${fmt(G.price(i))}` : `Auto-sell OFF · $${fmt(G.price(i))}`); bSell.classList.toggle('off', !on);
    setText(bSellNow, `Sell all → $${fmt(s.cur[i].mul(G.price(i)))}`); setDis(bSellNow, s.cur[i].lte(0));
    bLogi.style.display = G.isConverter(i) ? '' : 'none'; if (G.isConverter(i)) { if (G.logiMaxed(s, i)) { setText(bLogi, `Logistics maxed (${+G.ratio(s, i).toFixed(2)} ${prev}/${t.cur})`); setDis(bLogi, true); } else { setText(bLogi, `Logistics ${+G.ratio(s, i).toFixed(2)}→${+Math.max(.5, G.ratio(s, i) * .9).toFixed(2)} · ${fmt(G.logiCost(s, i))} ${t.cur}`); setDis(bLogi, s.cur[i].lt(G.logiCost(s, i))); } }
    setText(bUpAll, '⬆ Buy all upgrades');
    bPlanet.style.display = t.id === 'space' ? '' : 'none'; if (t.id === 'space') { setText(bPlanet, `Colonize planet #${(s.planets || 0) + 1} · ${fmt(G.planetCost(s))} Stars`); setDis(bPlanet, s.cur[i].lt(G.planetCost(s))); }
    for (const r of rows) {
      const ri = r._i, k = r._k; if (ri !== i) { if (r.style.display !== 'none') r.style.display = 'none'; continue; }
      const vis = G.unitVisible(s, i, k); r.style.display = vis ? '' : 'none'; if (!vis) continue;
      const g = G.unitGain(s, i, k), mb = G.maxBuy(s, i, k), cost = G.unitCost(i, k), have = s.cur[0];
      setText($('.u-n', r), `${fmt(s.units[i][k])}${g.gt(0) ? `  +${fmt(g)}/s` : ''}`);
      const what = k === 0 ? (G.isConverter(i) ? `${t.cur} (eats ${fmt(G.rate(s, i, k).mul(G.ratio(s, i)))} ${prev})` : t.cur) : t.units[k - 1];
      setText($('.u-sub', r), `${fmt(G.rate(s, i, k))} ${what}/s each · $${fmt(cost)}${k ? ` + ${fmt(G.prevCost(k))} ${t.units[k - 1]}` : ''} + 1 acre`);
      $('.u-bar i', r).style.width = clamp(100 * have.div(cost).toNumber(), 0, 100) + '%';
      const b1 = $('.buy1', r), bm = $('.buyM', r), up = $('.up', r);
      setText(b1, 'Buy'); setText(bm, mb.gte(1) ? `Max ${fmt(mb)}` : 'Max'); setDis(b1, mb.lt(1)); setDis(bm, mb.lt(1));
      const pv = G.prodVisible(s, i, k); up.style.display = pv ? '' : 'none'; if (pv) { setText(up, `×2 output · ${fmt(G.prodCost(s, i, k))}`); setDis(up, s.units[i][k].lt(G.prodCost(s, i, k))); }
    }
  });
  // ---- land ----
  const L = secs.land; L.innerHTML = `<div class="pn-card"><p class="pn-l1"></p><p class="pn-l2"></p><div class="pn-row2"><button class="pn-btn office" type="button"></button><button class="pn-btn officeM" type="button"></button></div><p class="pn-l3"></p><div class="pn-row2"><button class="pn-btn expand" type="button"></button><button class="pn-btn expandM" type="button"></button></div></div>`;
  $('.office', L).onclick = () => E.office(); $('.officeM', L).onclick = () => E.officeMax(); $('.expand', L).onclick = () => E.expand(); $('.expandM', L).onclick = () => E.expandMax();
  reg(() => { const s = s0(), m = s.cur[0], X = fmt(G.Decimal.pow(1.1, s.expansion));
    setText($('.pn-l1', L), `Land ${fmt(s.land)} acres · +${fmt(G.landRate(s))}/s · Planets ×${1 + (s.planets || 0)} · Expansion ×${X}`);
    setText($('.pn-l2', L), `Land Office (${fmt(s.office)} owned): +1 acre/s each. Every unit uses 1 acre.`);
    setText($('.office', L), `Build Land Office · $${fmt(G.officeCost(s))}`); setDis($('.office', L), m.lt(G.officeCost(s)));
    setText($('.officeM', L), `Max (${fmt(G.officeMax(s))})`); setDis($('.officeM', L), G.officeMax(s) < 1);
    setText($('.pn-l3', L), `Expansion (${fmt(s.expansion)} owned): +10% land income each.`);
    setText($('.expand', L), `Expand · $${fmt(G.expansionCost(s))}`); setDis($('.expand', L), m.lt(G.expansionCost(s)));
    setText($('.expandM', L), `Max (${fmt(G.expansionMax(s))})`); setDis($('.expandM', L), G.expansionMax(s) < 1); });
  // ---- lab ----
  const R = secs.lab; R.innerHTML = `<div class="pn-card"><p class="pn-r1"></p><button class="pn-btn research" type="button"></button><ul class="pn-log"></ul></div>`;
  $('.research', R).onclick = () => E.research();
  reg(() => { const s = s0(), ok = G.tabVisible(s, G.AI); setText($('.pn-r1', R), ok ? `Breakthroughs: ${s.research}. Each research roll is random: a unit, a whole tab, land, or everything gets a permanent multiplier.` : 'Unlock the Intelligence era to research breakthroughs.');
    setText($('.research', R), `AI Research → breakthrough #${s.research + 1} · ${fmt(G.researchCost(s))} Intelligence`); setDis($('.research', R), !ok || s.cur[G.AI].lt(G.researchCost(s)));
    const hist = (s.history || []).slice(0, 8).map(x => `<li>${x}</li>`).join(''); setHTML($('.pn-log', R), hist); });
  // ---- power ----
  const Pw = secs.power; Pw.innerHTML = `<div class="pn-card"><p class="pn-p1"></p><div class="pn-abs"></div></div>`;
  for (const a of G.ABILITIES) { const bt = h('button', 'pn-btn ab', '', { type: 'button', 'data-id': a.id }); bt.onclick = () => E.ability(a.id); $('.pn-abs', Pw).appendChild(bt); }
  reg(() => { const s = s0(), ok = G.tabVisible(s, G.COMP); setText($('.pn-p1', Pw), ok ? `⚡ Power ${Math.floor(s.power || 0)} / ${G.powerCap(s)} (+${G.powerRate(s).toFixed(2)}/s from Compute)` : 'Unlock the Compute era to generate Power for abilities.');
    for (const bt of $('.pn-abs', Pw).children) { const a = G.ABILITIES.find(x => x.id === bt.dataset.id), left = G.buffLeft(s, a.id), cd = G.cooldownLeft(s, a.id);
      setHTML(bt, `<b>${a.name}</b> · ${a.cost}⚡<small>${left > 0 ? `active ${Math.ceil(left)}s` : cd > 0 ? `cooldown ${Math.ceil(cd)}s` : a.desc}</small>`); setDis(bt, !ok || (s.power || 0) < a.cost || cd > 0); bt.classList.toggle('active', left > 0); } });
  // ---- legacy ----
  const Lg = secs.legacy; Lg.innerHTML = `<div class="pn-card"><p class="pn-g1"></p><button class="pn-btn prestige" type="button"></button><button class="pn-btn treeall" type="button">⬆ Buy all affordable Legacy upgrades</button><div class="pn-tree"></div></div>`;
  $('.prestige', Lg).onclick = () => { if (E.demo || confirm('Singularity: reset this run for Legacy? (permanent production multiplier)')) E.prestige(); }; $('.treeall', Lg).onclick = () => E.buyAllTree();
  for (const n of G.TREE) { const bt = h('button', 'pn-btn tr', '', { type: 'button', 'data-id': n.id }); bt.onclick = () => E.buyTree(n.id); $('.pn-tree', Lg).appendChild(bt); }
  reg(() => { const s = s0(), pg = G.prestigeGain(s);
    setText($('.pn-g1', Lg), `Legacy ${fmt(s.legacy || 0)} to spend · all-time ${fmt(s.legacyTotal)} = ×${fmt(G.prestigeMult(s))} production`);
    setText($('.prestige', Lg), `Singularity: +${fmt(pg)} Legacy`); setDis($('.prestige', Lg), pg.lt(1));
    for (const bt of $('.pn-tree', Lg).children) { const n = G.TREE.find(x => x.id === bt.dataset.id), l = G.treeLvl(s, n.id), tog = ['auto', 'autoInf', 'autoUp'].includes(n.id) && l;
      if (tog) { const off = s.autoOff && s.autoOff[n.id]; setText(bt, `${n.name}: ${off ? 'OFF' : 'ON'} · ${n.desc}`); setDis(bt, false); continue; }
      setText(bt, l >= n.max ? `✓ ${n.name} (max)` : `${n.name} L${l}/${n.max === Infinity ? '∞' : n.max} · ${fmt(G.treeCost(s, n.id))} · ${n.desc}`); setDis(bt, l >= n.max || s.legacy.lt(G.treeCost(s, n.id))); } });
  // ---- awards ----
  const A = secs.awards; A.innerHTML = `<div class="pn-card"><p class="pn-a1"></p><div class="pn-ach"></div></div>`;
  reg(() => { const s = s0(), got = Object.keys(s.ach || {}).length; setText($('.pn-a1', A), `🏆 ${got}/${G.ACHIEVEMENTS.length} achievements · ×${G.achMult(s).toNumber().toFixed(2)} production`);
    if (E.panel === 'awards') setHTML($('.pn-ach', A), G.ACHIEVEMENTS.map(a => `<div class="ach ${s.ach && s.ach[a.id] ? 'got' : ''}"><b>${s.ach && s.ach[a.id] ? a.name : '🔒 ' + a.name.replace(/^\S+\s/, '')}</b><small>${a.desc}</small></div>`).join('')); });

  function show(id) { E.panel = id; for (const k in secs) secs[k].style.display = k === id ? '' : 'none'; root.dataset.panel = id; E.emit('panel', { id }); upd.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
  let n = 0; E.on('frame', () => { if (++n % 3) return; for (const f of upd) { try { f(); } catch (e) { console.error(e); } } });
  show(E.panel); return { show, root, secs };
}
css(`.pn-chain{display:flex;align-items:center;gap:2px;margin:0 0 8px;padding:6px 4px;overflow-x:auto;scrollbar-width:none;border-radius:14px;background:rgba(0,0,0,.06)}.pn-chain::-webkit-scrollbar{display:none}
.ch-n{flex:1 0 46px;display:flex;flex-direction:column;align-items:center;gap:1px;padding:4px 2px;border-radius:12px;cursor:pointer;transition:background var(--m-base) var(--m-out),opacity var(--m-base);font-size:10px;line-height:1.15;min-width:44px;touch-action:manipulation}
.ch-n img{width:30px;height:30px;object-fit:contain}.ch-n b{font-size:12px;font-variant-numeric:tabular-nums}.ch-n span{opacity:.75;font-size:10px;text-transform:uppercase;letter-spacing:.05em}
.ch-n.starve{outline:2px dashed #c0381a;outline-offset:-2px}.ch-n.starve b::before{content:"⚠ ";font-weight:900}
.ch-n.lock{opacity:.28;pointer-events:none;filter:grayscale(1)}.ch-n.cur{background:rgba(255,255,255,.5);box-shadow:0 0 0 2px currentColor}.ch-n.src,.ch-n.dst{background:rgba(255,255,255,.22)}.ch-n.starve b{color:#c0381a}
.ch-ar{opacity:.4;font-style:normal;font-size:16px}
.pn-btn{font:inherit;cursor:pointer;touch-action:manipulation}.pn-btn:disabled{cursor:default}
.pn-list{display:flex;flex-direction:column;gap:8px}.u{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center}
.u-ic{width:52px;height:52px;object-fit:contain;pointer-events:none}.u-top{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.u-n{font-variant-numeric:tabular-nums;font-size:.85em;opacity:.85}
.u-sub{font-size:.76em;opacity:.78;margin-top:2px}.u-bar{height:5px;border-radius:9px;margin-top:6px;overflow:hidden}.u-bar i{display:block;height:100%;width:0;transition:width .25s}
.u-act{display:flex;flex-direction:column;gap:4px}
@media (max-width:820px){.u-act{flex-direction:row;flex-wrap:wrap;justify-content:flex-end}.pn-btn,.navb{min-height:44px;min-width:44px}.demo-pill .dp-t{display:none}}.pn-row2{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.pn-flow{font-size:.82em;margin-bottom:4px}
.pn-card p{margin:.3em 0}.pn-abs,.pn-tree{display:flex;flex-direction:column;gap:6px;margin-top:8px}.ab small,.tr{text-align:left}.ab small{display:block;opacity:.75;font-weight:500}
.pn-ach{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.ach small{display:block;opacity:.7}.ach:not(.got){opacity:.55}.pn-log{margin:8px 0 0;padding-left:18px;font-size:.8em}`);

// ---------------- toast ----------------
export function toast(host, html, cls = '', ms = 4200) { const d = h('div', 'toast ' + cls, html); host.appendChild(d); requestAnimationFrame(() => d.classList.add('in')); setTimeout(() => { d.classList.remove('in'); setTimeout(() => d.remove(), 500); }, ms); return d; }
css(`.toast{pointer-events:none;opacity:0;transform:translateY(10px) scale(.96);transition:all .35s var(--m-spring)}.toast.in{opacity:1;transform:none}`);
