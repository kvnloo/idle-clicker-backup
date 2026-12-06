// UX / game-feel layer. PRESENTATION ONLY: reads the game through window.__game (state + exports), never writes state.
// Mechanics (game.js) are untouched; main.js is untouched. Everything here hangs off DOM events and a read-only poll.
(() => {
  const $ = id => document.getElementById(id);
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const THEMES = { A: 'Clay', B: 'Glass', C: 'Neon' };
  const num = x => { try { return typeof x === 'number' ? x : x && x.toNumber ? x.toNumber() : Number(x); } catch { return 0; } };
  // Palette per theme for particles and audio timbre
  const PAL = {
    A: { cols: ['#ffcf6e', '#f09a2a', '#8a5a34', '#7cc24f', '#5a3f2a'], shape: 'blob', grav: 900, snd: { type: 'sine', wave: 'wood' } },
    B: { cols: ['#ff7ad9', '#6be6ff', '#ffd36b', '#ffffff', '#b58bff'], shape: 'diamond', grav: 380, snd: { type: 'sine', wave: 'glass' } },
    C: { cols: ['#19e3ff', '#ff2fb3', '#ffffff', '#35ffb0'], shape: 'bar', grav: 120, snd: { type: 'sawtooth', wave: 'synth' } },
  };
  let theme = new URLSearchParams(location.search).get('theme') || LS.get('ux-theme', 'A');
  if (!THEMES[theme]) theme = 'A';
  let soundOn = LS.get('ux-sound', '0') === '1', hapticOn = LS.get('ux-haptic', '1') === '1';
  const body = document.body;
  const setTheme = t => { theme = t; body.dataset.theme = t; LS.set('ux-theme', t); document.querySelectorAll('#ux-pill [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === t)); document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(body).getPropertyValue('--bg')); };

  // ---- UI chrome: theme switcher + sound/haptic toggles ----
  const pill = document.createElement('div'); pill.id = 'ux-pill';
  pill.innerHTML = Object.entries(THEMES).map(([k, v]) => `<button data-t="${k}" title="Theme ${k}">${k} ${v}</button>`).join('') + '<span class="sep"></span><button id="ux-snd" title="Sound (off by default)"></button><button id="ux-hap" title="Haptics"></button>';
  document.body.appendChild(pill);
  const paintToggles = () => { $('ux-snd').textContent = soundOn ? '🔊 On' : '🔇 Off'; $('ux-snd').classList.toggle('on', soundOn); $('ux-hap').textContent = '📳'; $('ux-hap').classList.toggle('on', hapticOn); $('ux-hap').setAttribute('aria-pressed', hapticOn); $('ux-snd').setAttribute('aria-pressed', soundOn); };
  pill.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    if (b.dataset.t) { setTheme(b.dataset.t); beep('tab'); }
    else if (b.id === 'ux-snd') { soundOn = !soundOn; LS.set('ux-sound', soundOn ? '1' : '0'); paintToggles(); if (soundOn) { ensureAudio(); beep('buy'); } }
    else if (b.id === 'ux-hap') { hapticOn = !hapticOn; LS.set('ux-haptic', hapticOn ? '1' : '0'); paintToggles(); if (hapticOn) buzz(15); } });
  setTheme(theme); paintToggles();

  // ---- audio: code-rendered, theme timbre, off by default ----
  let ac = null, master = null, combo = 0, comboT = 0;
  function ensureAudio() { if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); master = ac.createGain(); master.gain.value = .35; master.connect(ac.destination); return ac; }
  function tone(f, t0, dur, vol, type, slide) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); let n = o; if (theme === 'C') { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t0); lp.frequency.exponentialRampToValueAtTime(400, t0 + dur); o.connect(lp); n = lp; } n.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .02); }
  function beep(kind, step = 0) {
    if (!soundOn) return; const a = ensureAudio(); if (!a) return; const t = a.currentTime, ty = PAL[theme].snd.type, w = PAL[theme].snd.wave, st = 2 ** (Math.min(step, 8) / 12);
    const voice = (f, at, d, v, sl) => { tone(f * st, t + at, d, v, ty, sl); if (w === 'glass') tone(f * st * 2.76, t + at, d * .6, v * .35, 'sine'); if (w === 'wood') tone(f * st * 2, t + at, d * .3, v * .3, 'triangle'); };
    if (kind === 'tap') voice(w === 'synth' ? 220 : 330, 0, .07, .25, .6);
    else if (kind === 'tab') voice(520, 0, .06, .18);
    else if (kind === 'buy') { voice(440, 0, .12, .3); voice(660, .07, .16, .3); }
    else if (kind === 'brk') { [392, 523, 659, 784, 1047].forEach((f, i) => voice(f, i * .06, .22, .28)); }
    else if (kind === 'ach') { [659, 880, 1319].forEach((f, i) => voice(f, i * .09, .35, .3)); }
    else if (kind === 'era') { [196, 262, 330, 392, 523, 659, 784].forEach((f, i) => voice(f, i * .07, .5, .3)); voice(98, 0, 1.1, .35, .5); }
  }
  const buzz = ms => { if (hapticOn && navigator.vibrate) { try { navigator.vibrate(ms); } catch {} } };

  // ---- particles on one fixed canvas; the loop runs only while particles exist ----
  const cv = document.createElement('canvas'); cv.id = 'fx'; document.body.appendChild(cv); const cx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1; const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }; fit(); addEventListener('resize', fit);
  const P = []; let raf = 0, lastT = 0; const MAXP = 260;
  function burst(x, y, n, power = 1) {
    if (RM.matches) return; const pal = PAL[theme]; n = Math.min(n, MAXP - P.length);
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (120 + Math.random() * 360) * power; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140 * power, life: .55 + Math.random() * .6, age: 0, s: 3 + Math.random() * 6 * power, c: pal.cols[(Math.random() * pal.cols.length) | 0], rot: Math.random() * 6, vr: (Math.random() - .5) * 12 }); }
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(step); }
  }
  function step(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now; cx.clearRect(0, 0, W, H); const g = PAL[theme].grav, sh = PAL[theme].shape;
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.age += dt; if (p.age >= p.life) { P[i] = P[P.length - 1]; P.pop(); continue; }
      p.vy += g * dt; p.vx *= 1 - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; const k = 1 - p.age / p.life; cx.globalAlpha = Math.min(1, k * 1.6); cx.fillStyle = p.c;
      if (sh === 'blob') { cx.beginPath(); cx.arc(p.x, p.y, p.s * (.5 + k * .5), 0, 6.3); cx.fill(); }
      else { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); if (sh === 'diamond') { cx.beginPath(); cx.moveTo(0, -p.s * 1.3); cx.lineTo(p.s, 0); cx.lineTo(0, p.s * 1.3); cx.lineTo(-p.s, 0); cx.fill(); } else { cx.fillRect(-p.s * 1.6, -1.2, p.s * 3.2 * k, 2.4); } cx.restore(); } }
    cx.globalAlpha = 1; if (P.length) raf = requestAnimationFrame(step); else { raf = 0; cx.clearRect(0, 0, W, H); }
  }
  function pop(x, y, text, big) { const d = document.createElement('div'); d.className = 'pop' + (big ? ' big' : ''); d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), RM.matches ? 900 : 950); }
  function ripple(x, y) { if (RM.matches) return; const r = document.createElement('div'); r.className = 'ripple'; r.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:110px;height:110px;z-index:205`; document.body.appendChild(r); setTimeout(() => r.remove(), 520); }
  function shake() { if (RM.matches) return; body.classList.remove('shake'); void body.offsetWidth; body.classList.add('shake'); setTimeout(() => body.classList.remove('shake'), 260); }
  const centerOf = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + Math.min(r.height / 2, 24)]; };
  const short = n => { const a = Math.abs(n); if (!isFinite(n)) return '∞'; if (a >= 1e15) return n.toExponential(1).replace('+', ''); if (a >= 1e12) return (n / 1e12).toFixed(1) + 'T'; if (a >= 1e9) return (n / 1e9).toFixed(1) + 'B'; if (a >= 1e6) return (n / 1e6).toFixed(1) + 'M'; if (a >= 1e3) return (n / 1e3).toFixed(1) + 'K'; return String(Math.round(n)); };

  // ---- instant press feedback (same frame as pointerdown) ----
  let held = null;
  document.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || b.disabled || pill.contains(b)) return; held = b; b.classList.add('pressed'); ripple(e.clientX, e.clientY); beep('tap'); buzz(6); }, true);
  const release = () => { if (held) { held.classList.remove('pressed'); held = null; } };
  addEventListener('pointerup', release, true); addEventListener('pointercancel', release, true); addEventListener('blur', release);

  // ---- purchase detection: snapshot before the game's handler, diff after (handler runs on target, we observe in capture+bubble) ----
  const sig = () => { const g = window.__game; if (!g) return null; const s = g.s; let u = 0, pr = 0; for (const row of s.units) for (const v of row) u += num(v); for (const row of s.prod) for (const v of row) pr += num(v);
    const sum = o => o ? Object.values(o).reduce((a, b) => a + num(b), 0) : 0; return { u, pr, other: s.research + s.office + s.expansion + (s.planets || 0) + (s.clickLvl || 0) + sum(s.logi) + sum(s.tree) + sum(s.abil) + (s.buffs ? Object.keys(s.buffs).length : 0), res: s.research, hist: (s.history || [])[0] }; };
  let pre = null;
  document.addEventListener('click', () => { pre = sig(); }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !pre || pill.contains(b)) return; const post = sig(); const was = pre; pre = null; if (!post) return;
    if (b.classList.contains('tab')) { beep('tab'); return; }
    const du = post.u - was.u, changed = du > 0 || post.pr !== was.pr || post.other !== was.other; if (!changed) return;
    const [x, y] = centerOf(b); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    const now = performance.now(); combo = now - comboT < 800 ? combo + 1 : 0; comboT = now;
    if (post.res > was.res) { pop(x, y - 10, (post.hist || 'Breakthrough!').split(':')[0], true); burst(x, y, 70, 1.5); beep('brk'); buzz([20, 30, 40]); shake(); }
    else { pop(x, y, du > 0 ? '+' + short(du) : '▲ Upgrade'); burst(x, y, du > 20 ? 26 : 14, 1); beep('buy', combo); buzz(12); }
  });
  document.addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) beep('tab'); }, true);

  // ---- achievements: react to the toasts main.js already creates ----
  const toasts = $('toasts'); if (toasts) new MutationObserver(m => { for (const r of m) for (const n of r.addedNodes) if (n.classList?.contains('toast')) { const rc = n.getBoundingClientRect(); burst(rc.left + rc.width / 2, rc.top + 40, 60, 1.3); beep('ach'); buzz([15, 25, 15]); } }).observe(toasts, { childList: true });

  // ---- tier unlock / era shift ----
  const G = () => window.__game && window.__game.G;
  const maxTier = () => { const g = window.__game; if (!g) return 0; let m = 0; for (let i = 0; i < g.G.NT; i++) if (g.G.tabVisible(g.s, i)) m = i; return m; };
  let era = -1;
  function showEra(i) {
    const t = G().TABS[i], el = document.createElement('div'); el.id = 'era'; el.innerHTML = `<div class="rays"></div><div class="card2"><small>New era unlocked</small><h2>${t.cur}</h2><p>${t.units[0]} are online</p></div>`;
    const close = () => { el.style.transition = 'opacity .3s'; el.style.opacity = 0; setTimeout(() => el.remove(), 320); }; el.onclick = close; document.body.appendChild(el); setTimeout(close, RM.matches ? 1800 : 2400);
    beep('era'); buzz([30, 40, 30, 40, 80]); shake(); const w = innerWidth / 2, h = innerHeight / 2; burst(w, h, 110, 1.8); setTimeout(() => burst(w, h, 80, 1.3), 160);
  }
  function eraTick() { if (!window.__game) return; const m = maxTier(); if (m !== era) { const first = era < 0; era = m; body.style.setProperty('--era', m); body.dataset.era = m; if (!first && m > 0) showEra(m); } }

  // passive income: gentle pulse on the status line once a second so the numbers feel alive
  let lastCash = 0, pulseT = 0;
  function passive(now) { const g = window.__game; if (!g || now - pulseT < 1000) return; pulseT = now; const c = num(g.s.cur[0]); if (c > lastCash && !RM.matches) { const st = $('status'); if (st) { st.classList.remove('pulse'); void st.offsetWidth; st.classList.add('pulse'); } } lastCash = c; }
  setInterval(() => { eraTick(); passive(performance.now()); }, 250);

  // ---- offline return: compare the pre-catch-up save with the post-catch-up state ----
  function offline() {
    const g = window.__game; if (!g) return setTimeout(offline, 50);
    let saved = null; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.includes('corrupt') || k.startsWith('ux-') || k.startsWith('dta-')) continue; try { const j = JSON.parse(localStorage.getItem(k)); if (j && j.cur && j.t) { saved = j; break; } } catch {} }
    if (!saved) return; const away = (Date.now() - saved.t) / 1000; if (away < 60) return;
    const gains = []; g.G.TABS.forEach((t, i) => { const d = num(g.s.cur[i]) - num(g.G.D(saved.cur[i])); if (d > 0.5) gains.push([t.cur, d, i === 0]); }); if (!gains.length) return;
    const h = Math.floor(away / 3600), m = Math.floor(away / 60) % 60, el = document.createElement('div'); el.id = 'away';
    el.innerHTML = `<div class="box"><h2>Welcome back</h2><p class="muted">You were away ${h ? h + 'h ' : ''}${m}m. Your empire kept working:</p>${gains.slice(0, 8).map(([n, d, c]) => `<div class="gain"><span>${n}</span><b data-to="${d}" data-c="${c ? 1 : 0}">0</b></div>`).join('')}<button id="away-ok" class="wide">Collect</button></div>`;
    document.body.appendChild(el); const t0 = performance.now(), dur = RM.matches ? 1 : 1100;
    const run = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3; el.querySelectorAll('[data-to]').forEach(b => b.textContent = (b.dataset.c === '1' ? '+$' : '+') + short(+b.dataset.to * e)); if (k < 1) requestAnimationFrame(run); }; requestAnimationFrame(run);
    $('away-ok').onclick = ev => { burst(ev.clientX, ev.clientY, 50, 1.2); beep('ach'); buzz(20); el.remove(); };
    window.__ux.awayShown = true;
  }

  // ---- frame-budget probe (read-only; used by the QA script) ----
  const measure = (ms = 3000) => new Promise(res => { const d = []; let last = performance.now(), t0 = last; const f = n => { d.push(n - last); last = n; if (n - t0 < ms) requestAnimationFrame(f); else { d.shift(); const s = [...d].sort((a, b) => a - b), p = q => s[Math.min(s.length - 1, Math.floor(q * s.length))]; res({ frames: d.length, fps: +(1000 * d.length / (n - t0)).toFixed(1), p50: +p(.5).toFixed(2), p95: +p(.95).toFixed(2), max: +s[s.length - 1].toFixed(2), over16_7: d.filter(x => x > 16.9).length, over33: d.filter(x => x > 33.4).length }); } }; requestAnimationFrame(f); });
  window.__ux = { setTheme, burst, pop, shake, showEra: i => showEra(i), measure, get theme() { return theme; }, get soundOn() { return soundOn; }, get particles() { return P.length; }, awayShown: false };
  offline(); eraTick();
})();
