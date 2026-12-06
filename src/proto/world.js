// Pretotype 3 · WORLD — a sunlit painterly floating island that fills with painted buildings and a sky of planets as game.js runs.
import { G, fmt } from './engine.js';
import { h, $, css, makeFX, floater, makeSfx, demoPill, makePanels, NAV, ERA_NAMES, ASSET, clamp, rnd, setText, toast } from './kit.js';

const BLD = ['market', 'dig', 'mine', 'refinery', 'fab', 'datacenter', 'observatory', 'launchpad'];
// plot centres (fractions of the 3:2 painting) — measured on world_land.jpg; 2 per era, back to front
const PLOTS = [[.27, .33], [.44, .33], [.62, .34], [.29, .43], [.54, .39], [.64, .44], [.82, .38], [.15, .44], [.31, .47], [.60, .52], [.76, .53], [.86, .48], [.38, .57], [.25, .62], [.75, .62], [.91, .42]];
const ERA_PLOTS = [[9, 3], [7, 15], [0, 8], [1, 4], [2, 5], [6, 10], [11, 13], [12, 14]];
const SKY = [[.12, .1, 'planet_a', 13], [.82, .12, 'planet_b', 11], [.5, .07, 'planet_c', 9], [.2, .2, 'moon', 6]];
const COL = ['#ffd36a', '#c8793a', '#b9a28a', '#ffb070', '#7fd0b0', '#9fd0ff', '#ffe9a0', '#ffffff'];
const KIND = ['coin', 'dust', 'dust', 'spark', 'chip', 'spark', 'star', 'star'];

css(`
.world{position:absolute;inset:0;display:flex;flex-direction:column;background:#1a2a34;color:#40281a;font-family:"Avenir Next","Baloo 2","Nunito",ui-rounded,system-ui,sans-serif;user-select:none}
.world *{box-sizing:border-box}
.world .sky{position:relative;flex:0 0 56%;overflow:hidden;background:#5bb7c9}
.world .land{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);cursor:pointer}
.world .land>img.base{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;animation:drift 14s ease-in-out infinite}
@keyframes drift{50%{transform:translateY(-1.2%)}}
.world .bld{position:absolute;width:11.5%;transform:translate(-50%,-88%);pointer-events:none;animation:rise .9s cubic-bezier(.3,1.7,.5,1) both;filter:drop-shadow(0 6px 5px rgba(60,30,10,.45))}
.world .bld img{width:100%;display:block;animation:sway 5s ease-in-out infinite;animation-delay:var(--d);transform-origin:50% 100%}
@keyframes rise{0%{opacity:0;transform:translate(-50%,-140%) scale(.3,1.4)}60%{opacity:1;transform:translate(-50%,-80%) scale(1.15,.85)}100%{opacity:1;transform:translate(-50%,-88%) scale(1)}}
@keyframes sway{50%{transform:scale(1.015,.99)}}
.world .orb{position:absolute;pointer-events:none;transform:translate(-50%,-50%);animation:orbit 9s ease-in-out infinite;animation-delay:var(--d);filter:drop-shadow(0 8px 10px rgba(30,40,80,.4))}
.world .orb img{width:100%;display:block;animation:pin .8s cubic-bezier(.3,1.7,.5,1) both}
@keyframes orbit{50%{transform:translate(-50%,-56%)}}@keyframes pin{0%{transform:scale(0)}100%{transform:scale(1)}}
.world .ring{position:absolute;pointer-events:none;transform:translate(-50%,-50%);animation:spin 40s linear infinite}@keyframes spin{to{transform:translate(-50%,-50%) rotate(360deg)}}
.world .warm{position:absolute;inset:0;pointer-events:none;z-index:3;background:radial-gradient(70% 60% at 82% 6%,rgba(255,214,140,.5),transparent 70%);mix-blend-mode:soft-light}
.world .tiltT{position:absolute;left:0;right:0;top:0;height:14%;z-index:4;pointer-events:none;backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)}
.world canvas.fx{position:absolute;inset:0;z-index:7;pointer-events:none}
.world .title{position:absolute;left:14px;top:10px;z-index:9;font-weight:900;font-size:clamp(16px,2.3vw,26px);color:#fff7e0;-webkit-text-stroke:5px #7a3f23;paint-order:stroke fill;letter-spacing:.01em;text-shadow:0 3px 0 #5a2a14}
.world .title em{font-style:normal;color:#ffd36a}.world .title small{display:block;font:700 11px/1.3 system-ui;-webkit-text-stroke:0;color:#fff2cf;text-shadow:0 1px 3px #3a1a08;letter-spacing:.1em;text-transform:uppercase;margin-top:2px}
.world .topr{position:absolute;right:10px;top:10px;z-index:9;display:flex;gap:8px;align-items:center}
.world .demo-pill{background:rgba(255,246,222,.9);color:#5a2a14;border-radius:99px;box-shadow:0 3px 0 #b9814a,0 6px 12px rgba(0,0,0,.2)}
.world .snd{width:34px;height:34px;border-radius:50%;border:0;cursor:pointer;background:rgba(255,246,222,.9);box-shadow:0 3px 0 #b9814a}
.world .toasts{position:absolute;right:10px;top:56px;z-index:9;display:flex;flex-direction:column;gap:7px;align-items:flex-end}
.world .toast{padding:8px 13px;border-radius:12px;background:rgba(255,246,222,.96);box-shadow:0 3px 0 #b9814a,0 8px 14px rgba(0,0,0,.25);font-weight:800;font-size:13px;max-width:260px}.world .toast small{display:block;font-weight:600;opacity:.75}
.world .banner{position:absolute;left:50%;top:12%;z-index:10;transform:translate(-50%,-160%);padding:11px 26px;border-radius:99px;text-align:center;background:#fff6de;color:#5a2a14;font-weight:900;font-size:clamp(16px,3vw,28px);box-shadow:0 5px 0 #b9814a,0 14px 22px rgba(0,0,0,.3);transition:transform .7s cubic-bezier(.2,1.5,.4,1);pointer-events:none;opacity:0}
.world .banner.in{opacity:1;transform:translate(-50%,0)}.world .banner small{display:block;font-size:.48em;opacity:.75}
.world .float{color:#fff7e0;font-size:clamp(16px,2.6vw,26px);-webkit-text-stroke:5px #7a3f23;paint-order:stroke fill}
.world .welcome{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(30,40,50,.5);backdrop-filter:blur(3px)}
.world .welcome .card{padding:20px 28px;border-radius:22px;background:#fff6de;text-align:center;font-weight:900;font-size:21px;box-shadow:0 7px 0 #b9814a,0 20px 40px rgba(0,0,0,.4);max-width:80%}.world .welcome small{display:block;font-weight:700;font-size:.62em;margin-top:6px;opacity:.75}.world .welcome button{margin-top:12px}
/* dock */
.world .dock{position:relative;flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(240px,310px) 1fr 132px;gap:12px;padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(#f7e9c8,#ecd3a0);box-shadow:0 -8px 20px rgba(60,40,10,.35),inset 0 4px 0 #fff7e0}
.world .dock>*{min-height:0}
.world .read{padding:10px 14px;border-radius:20px;background:linear-gradient(#fffaf0,#f6e4b8);box-shadow:0 4px 0 #c99a5a,0 8px 14px rgba(90,50,10,.25);display:flex;flex-direction:column;gap:4px}
.world .read .cur{font-weight:900;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#a9703a}
.world .read .big{font-weight:900;font-size:clamp(32px,5vw,56px);line-height:1;color:#fff7e0;-webkit-text-stroke:5px #7a3f23;paint-order:stroke fill;text-shadow:0 4px 0 #5a2a14;font-variant-numeric:tabular-nums}
.world .read .rate{font-weight:800;font-size:clamp(13px,1.7vw,18px);color:#4d8a3a}.world .read .sub{font-size:12px;font-weight:700;color:#8a6038}
.world .chips{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin-top:3px}
.world .chip{aspect-ratio:1;border:0;border-radius:10px;padding:2px;cursor:pointer;background:#fff6de;box-shadow:0 2px 0 #c99a5a;transition:transform .2s cubic-bezier(.3,1.8,.5,1)}.world .chip img{width:100%;height:100%;object-fit:contain;pointer-events:none}.world .chip.cur{transform:translateY(-3px);box-shadow:0 0 0 2px #e08a2a,0 5px 0 #c99a5a}.world .chip.lock{filter:grayscale(1) brightness(.7);opacity:.6;pointer-events:none}
.world .mid{overflow:auto;padding:10px;border-radius:20px;background:rgba(255,250,236,.92);box-shadow:inset 0 2px 8px rgba(120,80,30,.25),0 3px 0 #c99a5a;scrollbar-width:thin}
.world .rail{display:flex;flex-direction:column;gap:6px}
.world .navb{border:0;cursor:pointer;padding:9px 10px;border-radius:14px;font:800 13px/1 inherit;color:#5a2a14;text-align:left;background:#fff6de;box-shadow:0 3px 0 #c99a5a;transition:transform .14s cubic-bezier(.3,1.8,.5,1),box-shadow .14s}.world .navb:active{transform:translateY(3px);box-shadow:0 0 0 #c99a5a}.world .navb.on{background:#4aa3a8;color:#fff;box-shadow:0 3px 0 #2b6e73}
.world .pn-btn{border:0;border-radius:12px;padding:8px 11px;font-weight:800;font-size:12px;color:#fff;background:linear-gradient(#5bb4b8,#3d9298);box-shadow:inset 0 2px 0 rgba(255,255,255,.35),0 3px 0 #266a70;transition:transform .14s cubic-bezier(.3,1.8,.5,1),box-shadow .14s}
.world .pn-btn:active:not(:disabled){transform:translateY(3px) scale(.97,.94);box-shadow:0 0 0 #266a70}
.world .pn-btn:disabled{background:#e3d6b8;color:#a99872;box-shadow:0 3px 0 #c4b38a}
.world .pn-btn.buy1{background:linear-gradient(#f4a742,#e07f1c);box-shadow:inset 0 2px 0 rgba(255,240,200,.5),0 3px 0 #96520a}.world .pn-btn.buy1:disabled{background:#e3d6b8;box-shadow:0 3px 0 #c4b38a}
.world .pn-btn.up{background:linear-gradient(#e2b34a,#c8932a);color:#4a2a12;box-shadow:0 3px 0 #7a5410}.world .pn-btn.up:disabled{background:#e3d6b8;color:#a99872;box-shadow:0 3px 0 #c4b38a}
.world .pn-btn.sm.off{opacity:.7}.world .pn-btn:disabled{color:#a99872}.world .pn-btn.ab.active{background:linear-gradient(#f4a742,#e07f1c)}.world .pn-btn.ab,.world .pn-btn.tr{text-align:left}
.world .u{padding:8px 10px;border-radius:16px;background:#fff6de;box-shadow:0 3px 0 #dcc291}.world .u-name{font-weight:900;font-size:15px}.world .u-bar{background:#eadbb5}.world .u-bar i{background:linear-gradient(#7ccb6a,#4d9a3a)}
.world .pn-flow.warn{color:#c0451a;font-weight:800}.world .pn-flow.ok{color:#3f7d34;font-weight:700}
.world .pn-card{font-size:13px;font-weight:600}.world .ach{padding:6px 8px;border-radius:10px;background:#fff6de;font-size:12px}.world .ach.got{background:#cfe9a8}
.world .u-ic{filter:drop-shadow(0 3px 2px rgba(80,40,10,.35))}
@media (max-width:820px){
 .world .sky{flex-basis:40%}.world .bld{width:14%}
 .world .dock{grid-template-columns:1fr;grid-template-rows:auto auto 1fr;gap:8px;padding:8px}.world .rail{grid-row:2;flex-direction:row;flex-wrap:wrap}.world .navb{flex:1;padding:8px 6px;text-align:center;font-size:12px}.world .mid{grid-row:3}
 .world .title{display:none}.world .read{padding:6px 12px}.world .read .big{font-size:32px}.world .u-ic{width:38px;height:38px}.world .title small{display:none}
}
`);

export function mount(E, root) {
  root.className = 'world'; root.innerHTML = '';
  const sky = h('div', 'sky'), dock = h('div', 'dock'); root.append(sky, dock);
  const land = h('div', 'land'); sky.appendChild(land);
  land.appendChild(h('img', 'base', '', { src: ASSET + 'world_land.jpg', alt: '', draggable: 'false' }));
  const fit = () => { const W = sky.clientWidth, H = sky.clientHeight, sc = Math.max(W / 1536, H / 1024) * 1.02; land.style.width = 1536 * sc + 'px'; land.style.height = 1024 * sc + 'px'; };
  fit(); new ResizeObserver(fit).observe(sky);
  sky.append(h('div', 'warm'), h('div', 'tiltT'));
  const cv = h('canvas', 'fx'); sky.appendChild(cv); const fx = makeFX(cv);
  const title = h('div', 'title', `From Dirt to <em>AI</em><small>your island · ${fmt(0)} acres</small>`); sky.appendChild(title);
  const topr = h('div', 'topr'); sky.appendChild(topr); demoPill(E, topr);
  const sfx = makeSfx(); const snd = h('button', 'snd', '🔇', { type: 'button', title: 'Sound (off by default)' }); snd.onclick = e => { e.stopPropagation(); snd.textContent = sfx.toggle() ? '🔊' : '🔇'; }; topr.appendChild(snd);
  const toasts = h('div', 'toasts'); sky.appendChild(toasts); const banner = h('div', 'banner'); sky.appendChild(banner);

  const slot = {}; // plot index -> element
  const skyEls = {};
  const pos = (fx_, fy_) => { const r = land.getBoundingClientRect(), s = sky.getBoundingClientRect(); return { x: r.left - s.left + fx_ * r.width, y: r.top - s.top + fy_ * r.height }; };
  function placeBuilding(era, which) {
    const pi = ERA_PLOTS[era][which]; if (slot[pi]) return; const [x, y] = PLOTS[pi];
    const b = h('div', 'bld', `<img alt="" draggable="false" src="${ASSET}world_${BLD[era]}.png">`); b.style.left = x * 100 + '%'; b.style.top = y * 100 + '%'; b.style.zIndex = Math.round(y * 100); b.style.setProperty('--d', (-Math.random() * 4).toFixed(1) + 's'); land.appendChild(b); slot[pi] = b;
    const p = pos(x, y); fx.burst(p.x, p.y, 'dust', 14, ['#f5deb0', '#d9b078', '#fff1cc']); fx.burst(p.x, p.y - 20, KIND[era], 8, [COL[era], '#fff3c8']);
  }
  function syncWorld() {
    const s = E.s;
    for (let i = 0; i < 8; i++) { const u0 = G.D(s.units[i][0]).gt(0), u1 = G.D(s.units[i][1]).gt(0) || G.D(s.units[i][2]).gt(0), v = G.tabVisible(s, i);
      const want = v && u0 ? (u1 ? 2 : 1) : 0;
      for (let w = 0; w < 2; w++) { const pi = ERA_PLOTS[i][w]; if (w < want) placeBuilding(i, w); else if (slot[pi]) { slot[pi].remove(); delete slot[pi]; } } }
    // sky: planets from colonies + Stars tiers
    const need = []; const pl = s.planets || 0; for (let k = 0; k < Math.min(3, pl + (G.tabVisible(s, 7) ? 1 : 0)); k++) need.push(SKY[k]);
    if (G.D(s.units[7][0]).gt(0)) need.push(SKY[3]);
    need.forEach((o, k) => { const key = 'p' + k; if (skyEls[key]) return; const e = h('div', 'orb', `<img alt="" draggable="false" src="${ASSET}world_${o[2]}.png">`); e.style.left = o[0] * 100 + '%'; e.style.top = o[1] * 100 + '%'; e.style.width = o[3] + '%'; e.style.setProperty('--d', -k * 2.1 + 's'); sky.appendChild(e); skyEls[key] = e; });
    const stationOn = G.D(s.units[7][1]).gt(0), dysonOn = G.D(s.units[7][2]).gt(0);
    for (const [key, name, on, x, y, w] of [['st', 'station', stationOn, .66, .13, 9], ['dy', 'dyson', dysonOn, .35, .12, 13], ['rg', 'ring', pl >= 2, .84, .26, 14]]) { if (on && !skyEls[key]) { const e = h('div', key === 'rg' ? 'ring' : 'orb', `<img alt="" draggable="false" src="${ASSET}world_${name}.png">`); e.style.left = x * 100 + '%'; e.style.top = y * 100 + '%'; e.style.width = w + '%'; e.style.setProperty('--d', '-3s'); sky.appendChild(e); skyEls[key] = e; } else if (!on && skyEls[key]) { skyEls[key].remove(); delete skyEls[key]; } }
    for (const k of Object.keys(skyEls)) if (/^p\d$/.test(k) && !need.some((_, j) => 'p' + j === k)) { skyEls[k].remove(); delete skyEls[k]; }
  }

  const left = h('div', 'left'); left.style.cssText = 'display:flex;flex-direction:column;gap:8px';
  const read = h('div', 'read', `<div class="cur"></div><div class="big">0</div><div class="rate"></div><div class="sub"></div><div class="chips"></div>`); left.appendChild(read); dock.appendChild(left);
  const chips = ERA_NAMES.map((n, i) => { const c = h('button', 'chip lock', `<img alt="${n}" src="${ASSET}world_${BLD[i]}.png">`, { type: 'button', title: n }); c.onclick = () => { E.manual(); E.setView(i); }; $('.chips', read).appendChild(c); return c; });
  const mid = h('div', 'mid'); dock.appendChild(mid); const pn = makePanels(E, mid, { icon: (i) => `${ASSET}world_${BLD[i]}.png` });
  const rail = h('div', 'rail'); dock.appendChild(rail);
  const navB = NAV.map(([id, label]) => { const b = h('button', 'navb', label, { type: 'button' }); b.onclick = () => { E.manual(); pn.show(id); sfx.click('click'); }; rail.appendChild(b); return b; });
  E.on('panel', ({ id }) => NAV.forEach(([k], i) => navB[i].classList.toggle('on', k === id))); navB[0].classList.add('on');

  // clicking the island works the viewed tab, from where you tapped
  land.addEventListener('pointerdown', e => { E.manual(); const r = sky.getBoundingClientRect(); E.handwork(E.view); const g = fx; fx.burst(e.clientX - r.left, e.clientY - r.top, 'dust', 10, ['#f5deb0', '#d9b078']); });
  E.on('click', ({ i, gain, starved }) => { const [x, y] = PLOTS[ERA_PLOTS[i][0]]; const p = pos(x, y); fx.burst(p.x, p.y - 20, KIND[i], 12, [COL[i], '#fff3c8']); floater(sky, p.x, p.y - 36, starved ? 'needs ' + ERA_NAMES[i - 1] : '+' + fmt(gain)); sfx.click('wood'); const b = slot[ERA_PLOTS[i][0]]; if (b) b.animate([{ transform: 'translate(-50%,-88%) scale(1.1,.88)' }, { transform: 'translate(-50%,-88%) scale(1)' }], { duration: 280, easing: 'cubic-bezier(.3,1.6,.5,1)' }); });
  function showBanner(t, sub) { banner.innerHTML = `${t}${sub ? `<small>${sub}</small>` : ''}`; banner.classList.add('in'); clearTimeout(banner._t); banner._t = setTimeout(() => banner.classList.remove('in'), 2600); }
  E.on('unlock', ({ i }) => { if (i == null) return; showBanner(`${ERA_NAMES[i]} era`, `${G.TABS[i].units[0]} break ground`); sfx.unlock(); syncWorld(); });
  E.on('tier', ({ i, k }) => { toast(toasts, `<b>New: ${G.TABS[i].units[k]}</b><small>${ERA_NAMES[i]}</small>`); syncWorld(); });
  E.on('breakthrough', () => { const b = (E.s.history || [])[0]; toast(toasts, `<b>⚡ Breakthrough #${E.s.research}</b><small>${b || ''}</small>`); fx.burst(sky.clientWidth * .5, sky.clientHeight * .3, 'star', 26, ['#fff3c8', '#ffd36a']); sfx.big(); });
  E.on('ability', ({ id }) => { showBanner(G.ABILITIES.find(a => a.id === id)?.name || 'Ability', 'power surge'); fx.burst(sky.clientWidth / 2, sky.clientHeight / 2, 'spark', 40, ['#ffd36a', '#fff']); sfx.big(); });
  E.on('planet', ({ n }) => { showBanner(`Planet #${n} colonised`, '+100% land income'); syncWorld(); sfx.big(); });
  E.on('prestige', () => { showBanner('Singularity', 'a new world begins'); fx.burst(sky.clientWidth / 2, sky.clientHeight / 2, 'star', 60, ['#fff3c8', '#ffd36a', '#c9a0ff']); syncWorld(); });
  E.on('ach', ({ a }) => { toast(toasts, `<b>🏆 ${a.name}</b><small>${a.desc}</small>`); sfx.unlock(); });
  E.on('upgrade', () => sfx.buy()); E.on('land', () => sfx.click('click')); E.on('reset', syncWorld); E.on('seeded', syncWorld);
  E.on('buy', () => syncWorld()); E.on('dir', e => { if (e.kind === 'buy') syncWorld(); });
  E.on('offline', ({ secs, gain, dirt }) => { const m = Math.round(secs / 60); const w = h('div', 'welcome', `<div class="card">Welcome back!<small>Away ${m >= 60 ? (m / 60).toFixed(1) + ' h' : m + ' min'} · your island made $${fmt(gain)}${dirt ? ' and ' + fmt(dirt) + ' Dirt' : ''}.</small><button class="pn-btn" type="button">Collect</button></div>`); $('button', w).onclick = () => { w.remove(); sfx.unlock(); }; sky.appendChild(w); setTimeout(() => w.remove(), 9000); });
  let n = 0;
  E.on('frame', () => { const s = E.s, i = E.view, net = G.curNet(s, i);
    setText($('.cur', read), `${G.TABS[i].cur}${i ? '' : ' · $'}`); setText($('.big', read), fmt(s.cur[i])); setText($('.rate', read), `${net.gte(0) ? '+' : ''}${fmt(net)}/s`); setText($('.sub', read), `$${fmt(s.cur[0])} · ${s.planets ? s.planets + ' planets' : 'no planets yet'}`);
    setText($('small', title), `your island · ${fmt(s.land)} acres`);
    chips.forEach((c, k) => { c.classList.toggle('lock', !G.tabVisible(s, k)); c.classList.toggle('cur', k === i); }); if (++n % 15 === 0) syncWorld(); });
  syncWorld();
}
