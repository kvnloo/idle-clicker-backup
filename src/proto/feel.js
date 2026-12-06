// Game-feel layer shared by every skin (Cookie Clicker / AdVenture Ages vocabulary):
//  - news ticker (rotating lines driven by real state)
//  - Lucky Orb: a golden drop that appears on the stage; tap it for 60s of production (cf. golden cookie)
//  - combo counter on the hero tap (cf. click frenzy)
//  - theme picker (first skin = default; choice is remembered)
// It only calls game.js through the engine (G.tick for the orb); no rules are edited.
import { G, fmt } from './engine.js';
import { h, $, css, rnd, toast } from './kit.js';

export const THEMES = [
  ['clay', 'Clay', 'Handcrafted claymation diorama', 'c_clay.jpg'],
  ['atelier', 'Atelier', 'Brass & stoneware flow machine', 'c_atelier.jpg'],
  ['world', 'World', 'Living isometric world', 'c_world.jpg'],
];

css(`
.fl-ticker{position:absolute;left:0;right:0;bottom:0;z-index:13;height:26px;display:flex;align-items:center;padding:0 12px;font:700 12px/1 ui-rounded,system-ui,sans-serif;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.55));pointer-events:none;white-space:nowrap;overflow:hidden}
.fl-ticker span{display:inline-block;animation:tkin .5s var(--m-out)}
@keyframes tkin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.fl-orb{position:absolute;z-index:14;width:64px;height:64px;margin:-32px 0 0 -32px;border:0;border-radius:50%;cursor:pointer;padding:0;font-size:30px;line-height:64px;touch-action:manipulation;
 background:radial-gradient(circle at 35% 30%,#fffbe0,#ffd84a 45%,#e0901a);box-shadow:0 0 0 0 rgba(255,216,74,.7),0 0 26px 8px rgba(255,200,60,.65);animation:orbin .5s var(--m-spring) both,orbpulse 1.1s ease-in-out .5s infinite}
.fl-orb.out{animation:orbout .3s ease-in forwards}
@keyframes orbin{from{transform:scale(0) rotate(-120deg)}to{transform:none}}
@keyframes orbpulse{50%{box-shadow:0 0 0 14px rgba(255,216,74,0),0 0 34px 12px rgba(255,200,60,.8);transform:scale(1.08)}}
@keyframes orbout{to{opacity:0;transform:scale(.2)}}
.fl-combo{position:absolute;right:14px;top:52%;z-index:13;font:900 clamp(18px,3vw,30px)/1 ui-rounded,system-ui,sans-serif;color:#fff3c8;-webkit-text-stroke:5px #5a3219;paint-order:stroke fill;pointer-events:none;opacity:0;transition:opacity .2s,transform .12s var(--m-spring)}
.fl-combo.on{opacity:1}.fl-combo.bump{transform:scale(1.18)}
.fl-picker-btn{position:fixed;left:10px;bottom:34px;z-index:60;width:40px;height:40px;border-radius:50%;border:0;cursor:pointer;font-size:18px;background:rgba(30,20,12,.82);color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.4)}
.fl-modal{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(10,6,2,.66);backdrop-filter:blur(4px)}
.fl-modal .box{width:min(94vw,720px);padding:18px;border-radius:20px;background:#2a1b12;color:#f7e4b8;font-family:ui-rounded,system-ui,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.6)}
.fl-modal h2{margin:0 0 4px;font-size:20px}.fl-modal p{margin:0 0 14px;opacity:.75;font-size:13px}
.fl-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.fl-card{border:0;padding:0;border-radius:16px;overflow:hidden;cursor:pointer;text-align:left;color:inherit;background:#3b281a;box-shadow:0 0 0 2px transparent;transition:transform .18s var(--m-spring),box-shadow .18s}
.fl-card:hover{transform:translateY(-3px)}.fl-card.cur{box-shadow:0 0 0 3px #ffd36a}
.fl-card img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block}.fl-card b{display:block;padding:8px 10px 0;font-size:15px}.fl-card small{display:block;padding:2px 10px 10px;opacity:.75;font-size:12px}
`);

export function mountFeel(E, root, themeId) {
  const stage = root.querySelector('.stage, .top, .view') || root;
  if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';

  // ---- news ticker ----
  const tk = h('div', 'fl-ticker'); stage.appendChild(tk); let ti = 0;
  const lines = () => {
    const s = E.s, i = E.view, T = G.TABS[i], L = [];
    L.push(`${T.cur}: ${fmt(s.cur[i])} in the bank`);
    L.push(`Production: ${fmt(E.net(i))} ${T.cur}/s`);
    const tot = s.units[i].reduce((a, b) => a + G.D(b).toNumber(), 0);
    if (tot > 0) L.push(`${fmt(tot)} ${T.units[0].toLowerCase()} and counting`);
    L.push(['Tap the big thing. Tapping never stops being useful.', 'Tip: buy cheap cards often; every 25 owned doubles speed.', 'Lucky Orbs show up now and then. Grab them.', 'Every era feeds the next one.'][ti % 4]);
    const n = Object.keys(s.ach || {}).length; if (n) L.push(`🏆 ${n}/${G.ACHIEVEMENTS.length} achievements`);
    return L;
  };
  const tick = () => { const L = lines(); tk.innerHTML = `<span>${L[ti++ % L.length]}</span>`; };
  tick(); setInterval(tick, 4500);

  // ---- combo ----
  const combo = h('div', 'fl-combo'); stage.appendChild(combo); let n = 0, last = 0, hideT;
  E.on('click', ({ starved }) => {
    if (starved) return; const now = performance.now(); n = now - last < 900 ? n + 1 : 1; last = now;
    if (n >= 5) { combo.textContent = `x${n} combo`; combo.classList.add('on', 'bump'); setTimeout(() => combo.classList.remove('bump'), 120); clearTimeout(hideT); hideT = setTimeout(() => { combo.classList.remove('on'); n = 0; }, 1200); }
  });

  // ---- Lucky Orb ----
  let orb = null, st;
  function spawn() {
    if (orb || document.hidden) return schedule();
    orb = h('button', 'fl-orb', '✦', { type: 'button', 'aria-label': 'Lucky Orb' });
    orb.style.left = rnd(12, 88) + '%'; orb.style.top = rnd(18, 70) + '%'; stage.appendChild(orb);
    const o = orb;
    const leave = () => { o.classList.add('out'); if (orb === o) orb = null; setTimeout(() => o.remove(), 300); };
    const gone = setTimeout(() => { leave(); schedule(); }, 11000);
    const take = () => {
      if (orb !== o) return; clearTimeout(gone); leave();
      const s = E.s, m0 = G.D(s.cur[E.view]); for (let k = 0; k < 6; k++) G.tick(s, 10, true);
      const gain = G.D(s.cur[E.view]).sub(m0);
      E.emit('lucky', { gain }); toast(stage.querySelector('.toasts') || stage, `<b>✦ Lucky!</b><small>+${fmt(gain)} ${G.TABS[E.view].cur} (60s of work)</small>`); schedule();
    };
    o.addEventListener('pointerdown', e => { e.preventDefault(); if (E.manual) E.manual(); take(); });
    if (E.demo) setTimeout(take, 1600);
  }
  function schedule() { clearTimeout(st); st = setTimeout(spawn, rnd(30, 75) * 1000 / (E.demo ? Math.max(1, E.speed) : 1)); }
  schedule(); E.spawnOrb = spawn;

  // ---- theme picker ----
  const btn = h('button', 'fl-picker-btn', '🎨', { type: 'button', title: 'Change theme', 'aria-label': 'Change theme' }); document.body.appendChild(btn);
  btn.onclick = () => {
    const m = h('div', 'fl-modal', `<div class="box"><h2>Choose a look</h2><p>Same game and same save. Only the skin changes.</p><div class="fl-cards"></div></div>`);
    const cards = $('.fl-cards', m);
    for (const [id, name, sub, img] of THEMES) {
      const c = h('button', 'fl-card' + (id === themeId ? ' cur' : ''), `<img alt="" src="assets/${img}"><b>${name}</b><small>${sub}</small>`, { type: 'button' });
      c.onclick = () => { E.save(); try { localStorage.setItem('dta-theme', id); } catch {} const u = new URL(location.href); u.searchParams.set('p', id); location.href = u; };
      cards.appendChild(c);
    }
    m.onclick = e => { if (e.target === m) m.remove(); }; document.body.appendChild(m);
  };
}
