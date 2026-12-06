// Shared kit for the three pretotypes: DOM helpers, particles, floaters, code-rendered SFX, demo pill, and the data-driven game panels.
// Panels only READ/CALL src/game.js through the engine. Each theme supplies its own skin + layout; the logic is shared so all three stay faithful.

export const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const E_SPEED = () => 1;
export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, cls = '', html = '', attrs = {}) { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
export function css(text) { const s = document.createElement('style'); s.textContent = text; document.head.appendChild(s); }
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const rnd = (a, b) => a + Math.random() * (b - a);
export const ASSET = 'src/ui/art/';
// Harsha's server.mjs only serves .html/.js/.css, so every art/sound file ships with a .js suffix and is read
// as bytes (fetch -> Blob with the real type -> object URL). server.mjs stays unchanged.
const MT = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp3: 'audio/mpeg', wav: 'audio/wav' };
const urlCache = new Map();
export function artURL(p) {
  if (!urlCache.has(p)) urlCache.set(p, fetch(ASSET + p + '.js').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(p)))).then(b => URL.createObjectURL(new Blob([b], { type: MT[p.split('.').pop()] || 'application/octet-stream' }))).catch(() => null));
  return urlCache.get(p);
}
export function setSrc(img, p) { img._want = p; artURL(p).then(u => { if (u && img._want === p) img.src = u; }); }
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
  function load() { if (loading || !theme) return; loading = true; const c = ctx(); const names = ['click_1', 'click_2', 'click_3', 'click_4', 'buy', 'unlock', 'big', 'deny', 'prestige', 'ability']; fetch(`${ASSET}sfx/${theme}/amb.wav.js`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => c.decodeAudioData(b)).then(d => { B.amb = d; if (S.on) ambOn(); }).catch(() => {}); names.forEach(n => fetch(`${ASSET}sfx/${theme}/${n}.mp3.js`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => c.decodeAudioData(b)).then(d => { B[n] = d; }).catch(() => {})); }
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
// ---------------- toast ----------------
export function toast(host, html, cls = '', ms = 4200) { const d = h('div', 'toast ' + cls, html); host.appendChild(d); requestAnimationFrame(() => d.classList.add('in')); setTimeout(() => { d.classList.remove('in'); setTimeout(() => d.remove(), 500); }, ms); return d; }
css(`.toast{pointer-events:none;opacity:0;transform:translateY(10px) scale(.96);transition:all .35s var(--m-spring)}.toast.in{opacity:1;transform:none}`);
