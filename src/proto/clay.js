// Pretotype 1 · CLAY — handcrafted claymation tabletop diorama (top) + sculpted walnut/clay control deck (bottom).
import { G, fmt } from './engine.js';
import { h, $, css, makeFX, floater, makeSfx, demoPill, makePanels, NAV, ERA_NAMES, ASSET, clamp, rnd, setText, toast } from './kit.js';

const HERO = ['coins', 'dirt', 'ore', 'silicon', 'chip', 'server', 'brain', 'rocket'];
const FOLK = ['sysadmin', 'digger', 'miner', 'tech', 'fabber', 'sysadmin', 'researcher', 'astronaut'];
const DUST = [['#f2d27a', '#e0a93a', '#fff0b8'], ['#8a4b2a', '#a45f37', '#6d3a1f'], ['#8d8a86', '#b8714a', '#d0cdc8'], ['#cfe3f2', '#9fb9d8', '#ffffff'], ['#f0b34a', '#c9a24a', '#ffe9a8'], ['#e8c070', '#7ec86f', '#ffd36a'], ['#ffb25a', '#ff8d3a', '#ffe08a'], ['#ffffff', '#ffd9a0', '#f4a07a']];
const KIND = ['coin', 'dust', 'chip', 'spark', 'chip', 'spark', 'paper', 'star'];
const SLOTS = [[6, 78], [14, 88], [24, 80], [31, 90], [70, 82], [78, 90], [87, 79], [94, 88], [44, 94], [56, 94]];

css(`
.clay{position:absolute;inset:0;display:flex;flex-direction:column;background:#1d130d;color:#3a2314;font-family:"Avenir Next Rounded","Arial Rounded MT Bold",ui-rounded,"Nunito",system-ui,sans-serif;user-select:none}
.clay *{box-sizing:border-box}
.clay .stage{position:relative;flex:0 0 55%;overflow:hidden;background:#2a1a10}
.clay .plate{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 34%;opacity:0;transition:opacity 1.1s ease}
.clay .plate.on{opacity:1}
.clay .tilt{position:absolute;left:0;right:0;pointer-events:none;z-index:3}
.clay .tilt.t{top:0;height:20%;backdrop-filter:blur(3.5px);-webkit-backdrop-filter:blur(3.5px);-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)}
.clay .tilt.b{bottom:0;height:16%;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);-webkit-mask-image:linear-gradient(transparent,#000);mask-image:linear-gradient(transparent,#000)}
.clay .vig{position:absolute;inset:0;pointer-events:none;z-index:4;background:radial-gradient(120% 90% at 50% 45%,transparent 55%,rgba(20,8,0,.45));}
.clay .glow{position:absolute;inset:0;pointer-events:none;z-index:2;mix-blend-mode:soft-light;background:radial-gradient(60% 50% at 70% 18%,rgba(255,196,110,.55),transparent 70%);animation:breathe 9s var(--m-inout) infinite}
@keyframes breathe{50%{opacity:.6}}
.clay .folk-layer{position:absolute;inset:0;z-index:5;pointer-events:none}
.clay .folk{position:absolute;height:19%;transform:translate(-50%,-100%);filter:drop-shadow(0 6px 5px rgba(20,8,0,.45));animation:fpop .55s var(--m-out) both}
.clay .folk img{height:100%;display:block;transform-origin:50% 100%}
@keyframes fpop{0%{opacity:0;transform:translate(-50%,-120%) scale(.9)}100%{opacity:1;transform:translate(-50%,-100%) scale(1)}}
.clay .hero{position:absolute;left:50%;bottom:2%;height:46%;aspect-ratio:1;transform:translateX(-50%);z-index:6;background:none;border:0;padding:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.clay .hero img{height:100%;width:100%;object-fit:contain;filter:drop-shadow(0 14px 10px rgba(20,8,0,.55));transform-origin:50% 100%;pointer-events:none}
@keyframes idle{50%{transform:scale(1.008,.994)}}
.clay .hero:hover img{filter:drop-shadow(0 16px 12px rgba(20,8,0,.55)) brightness(1.06)}
.clay .hero .ring{position:absolute;inset:-6%;border-radius:50%;border:3px solid rgba(255,230,160,.0);pointer-events:none}
.clay .hero .tap{position:absolute;left:50%;bottom:-2%;transform:translateX(-50%);font:800 12px/1 inherit;color:#fbe9bd;text-shadow:0 1px 0 #6b3d1b;letter-spacing:.08em;text-transform:uppercase;opacity:.9;animation:tapn 6s var(--m-out) 1 forwards;pointer-events:none}
@keyframes tapn{0%,70%{opacity:.8}100%{opacity:0}}
.clay canvas.fx{position:absolute;inset:0;z-index:7;pointer-events:none}
.clay .plaque{position:absolute;left:12px;top:10px;z-index:9;padding:8px 18px 9px;border-radius:14px;background:linear-gradient(#7a4a2a,#5a3219);color:#f7e4b8;font-weight:900;font-size:clamp(15px,2.2vw,24px);letter-spacing:.01em;box-shadow:inset 0 2px 0 rgba(255,220,160,.35),inset 0 -3px 0 rgba(0,0,0,.3),0 5px 0 #331a0a,0 10px 14px rgba(0,0,0,.35);text-shadow:0 2px 0 #331a0a}
.clay .plaque em{font-style:normal;color:#ffd36a}
.clay .topr{position:absolute;right:10px;top:10px;z-index:9;display:flex;gap:8px;align-items:center}
.clay .demo-pill{background:rgba(52,28,12,.82);color:#fbe9bd;border-radius:99px;box-shadow:inset 0 1px 0 rgba(255,230,180,.25),0 3px 8px rgba(0,0,0,.3);backdrop-filter:blur(6px)}
.clay .snd{width:34px;height:34px;border-radius:50%;border:0;cursor:pointer;background:rgba(52,28,12,.82);color:#fbe9bd;font-size:15px;box-shadow:inset 0 1px 0 rgba(255,230,180,.25)}
.clay .banner{position:absolute;left:50%;top:14%;z-index:12;transform:translate(-50%,-140%);padding:12px 26px;border-radius:18px;text-align:center;background:linear-gradient(#f4e2b4,#dcc088);color:#4a2a12;font-weight:900;font-size:clamp(16px,3vw,30px);box-shadow:inset 0 3px 0 #fff6d8,inset 0 -5px 0 rgba(140,90,40,.35),0 6px 0 #8d6636,0 14px 20px rgba(0,0,0,.4);transition:transform .7s cubic-bezier(.2,1.5,.4,1);pointer-events:none;opacity:0}
.clay .banner.in{opacity:1;transform:translate(-50%,0)}.clay .banner small{display:block;font-size:.5em;opacity:.75;font-weight:700}
.clay .welcome{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(30,14,4,.55);backdrop-filter:blur(3px)}
.clay .welcome .card{padding:22px 30px;border-radius:22px;text-align:center;background:linear-gradient(#f4e2b4,#dcc088);box-shadow:inset 0 3px 0 #fff6d8,0 8px 0 #8d6636,0 20px 40px rgba(0,0,0,.5);font-weight:900;font-size:22px;max-width:80%}
.clay .welcome small{display:block;font-weight:700;margin-top:6px;opacity:.75;font-size:.6em}
.clay .welcome button{margin-top:14px}
.clay .toasts{position:absolute;right:10px;top:56px;z-index:11;display:flex;flex-direction:column;gap:8px;align-items:flex-end}
.clay .toast{padding:9px 14px;border-radius:14px;background:linear-gradient(#f4e2b4,#dcc088);box-shadow:inset 0 2px 0 #fff6d8,0 4px 0 #8d6636,0 8px 14px rgba(0,0,0,.35);font-weight:800;font-size:13px;max-width:260px}
.clay .toast small{display:block;font-weight:600;opacity:.75;font-size:.85em}
.clay .float{color:#fff3c8;font-size:clamp(18px,3vw,30px);-webkit-text-stroke:5px #5a3219;paint-order:stroke fill;text-shadow:0 3px 0 #331a0a}
/* ---------- deck ---------- */
.clay .deck{position:relative;flex:1 1 auto;min-height:0;background:#4a2a17 url(${ASSET}clay_deck.jpg) center/cover;box-shadow:0 -10px 24px rgba(0,0,0,.45);display:grid;grid-template-columns:minmax(250px,320px) 1fr 138px;gap:12px;padding:12px 14px calc(12px + env(safe-area-inset-bottom))}
.clay .deck::before{content:"";position:absolute;inset:0;background:linear-gradient(rgba(40,18,6,.35),rgba(40,18,6,.15));pointer-events:none}
.clay .deck>*{position:relative;min-height:0}
.clay .slab{border-radius:20px;background:url(${ASSET}tex_clay.jpg) 0 0/720px auto,linear-gradient(#f6e6bf,#e8d09c);background-blend-mode:multiply,normal;box-shadow:inset 0 3px 0 rgba(255,250,225,.8),inset 0 -6px 10px rgba(130,84,36,.28),0 4px 0 #8d6636,0 9px 14px rgba(0,0,0,.35)}
.clay .read{padding:10px 14px 12px;display:flex;flex-direction:column;gap:6px}
.clay .read .cur{font-weight:900;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#8a5a2b}
.clay .read .big{font-weight:900;font-size:clamp(34px,5.4vw,60px);line-height:1;color:#fbecc4;text-shadow:0 2px 0 #d6a85c,0 4px 0 #a8742f,0 6px 0 #7a4a1e,0 12px 12px rgba(60,30,8,.45);-webkit-text-stroke:1.5px #7a4a1e;font-variant-numeric:tabular-nums;letter-spacing:.01em;filter:drop-shadow(0 0 0 transparent)}
.clay .read .big.pop{animation:npop .28s var(--m-out)}
@keyframes npop{40%{transform:scale(1.06)}}
.clay .read .rate{font-weight:800;font-size:clamp(14px,1.8vw,19px);color:#6b7a2a}
.clay .read .sub{font-size:12px;font-weight:700;color:#7a5a38}
.clay .eras{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;margin-top:2px}
.clay .era{aspect-ratio:1;border-radius:50%;border:0;padding:0;cursor:pointer;background:radial-gradient(circle at 35% 30%,#fff5d6,#d9bd86);box-shadow:inset 0 2px 0 #fff,inset 0 -3px 4px rgba(120,80,30,.35),0 3px 0 #8d6636;transition:transform .25s var(--m-out)}
.clay .era img{width:78%;height:78%;object-fit:contain;pointer-events:none}
.clay .era.cur{transform:translateY(-4px) scale(1.1);box-shadow:inset 0 2px 0 #fff,0 0 0 3px #c58a2c,0 6px 0 #8d6636}
.clay .era.lock{filter:grayscale(1) brightness(.62);cursor:default;pointer-events:none}
.clay .mid{overflow:auto;padding:10px;border-radius:20px;background:linear-gradient(rgba(243,227,188,.97),rgba(226,201,150,.97));box-shadow:inset 0 3px 8px rgba(120,80,30,.35),inset 0 0 0 3px #b07a3a,0 3px 0 #6a4220;scrollbar-width:thin;scrollbar-color:#b07a3a transparent}
.clay .rail{display:flex;flex-direction:column;gap:8px}
.clay .nav{display:flex;flex-direction:column;gap:6px}
.clay .navb{border:0;cursor:pointer;padding:8px 10px;border-radius:14px;font:800 13px/1 inherit;color:#4a2a12;text-align:left;background:linear-gradient(#e8cf9a,#d4b676);box-shadow:inset 0 2px 0 rgba(255,255,255,.6),0 3px 0 #8d6636;transition:transform .15s var(--m-out),box-shadow .15s}
.clay .navb:active{transform:translateY(3px) scale(.98,.95);box-shadow:inset 0 2px 0 rgba(255,255,255,.5),0 0 0 #8d6636}
.clay .navb.on{background:linear-gradient(#c9663d,#b24f2c);color:#fff0d0;box-shadow:inset 0 2px 0 rgba(255,200,150,.5),0 3px 0 #6e2f14}
.clay .gauge{padding:8px 10px 10px;display:flex;gap:10px;align-items:stretch;flex:1;min-height:90px}
.clay .tube{width:26px;border-radius:14px;background:linear-gradient(90deg,#b9a98c,#f4ecd8 40%,#b9a98c);position:relative;box-shadow:inset 0 0 0 3px #b07a3a,inset 0 3px 8px rgba(0,0,0,.35);overflow:hidden}
.clay .tube i{position:absolute;left:3px;right:3px;bottom:3px;border-radius:10px;background:linear-gradient(#ffcf6b,#e08a1e);transition:height .6s var(--m-spring),background .5s;box-shadow:inset 0 3px 3px rgba(255,255,255,.55)}
.clay .tube.low i{background:linear-gradient(#ff9a6b,#c9402a)}
.clay .gl{font-size:11px;font-weight:800;line-height:1.25;color:#6b4a28;display:flex;flex-direction:column;justify-content:center}
.clay .gl b{font-size:18px;color:#4a2a12}
/* panel skin */
.clay .pn-btn{border:0;border-radius:12px;padding:8px 11px;color:#fff0d0;font-weight:800;font-size:12px;background:linear-gradient(#cf6e44,#b24f2c);box-shadow:inset 0 2px 0 rgba(255,210,170,.5),0 3px 0 #6e2f14;transition:transform .14s var(--m-spring),box-shadow .14s,filter .2s}
.clay .pn-btn:active:not(:disabled){transform:translateY(3px) scale(.97,.93);box-shadow:inset 0 2px 0 rgba(255,210,170,.4),0 0 0 #6e2f14}
.clay .pn-btn:disabled{background:linear-gradient(#cdbf9d,#b9aa84);color:#8b7a55;box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 3px 0 #8f8157}
.clay .pn-btn.buyM,.clay .pn-btn.sm{background:linear-gradient(#8f9d46,#6e7c2c);box-shadow:inset 0 2px 0 rgba(230,240,160,.5),0 3px 0 #424b17}
.clay .pn-btn.buyM:disabled,.clay .pn-btn.sm:disabled{background:linear-gradient(#cdbf9d,#b9aa84);color:#8b7a55;box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 3px 0 #8f8157}
.clay .pn-btn.up:disabled{background:linear-gradient(#cdbf9d,#b9aa84);color:#8b7a55;box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 3px 0 #8f8157}
.clay .pn-btn.up{background:linear-gradient(#e0a93a,#c58a1f);color:#4a2a12;box-shadow:inset 0 2px 0 rgba(255,240,180,.6),0 3px 0 #7a5410}
.clay .pn-btn.sm.off{background:linear-gradient(#cdbf9d,#b9aa84);color:#6b5a38}
.clay .pn-btn.ab.active{background:linear-gradient(#e0a93a,#c58a1f);color:#4a2a12}
.clay .pn-btn.ab,.clay .pn-btn.tr{text-align:left}
.clay .u{padding:8px 10px;border-radius:16px;background:linear-gradient(#f9ecc9,#ecd6a4);box-shadow:inset 0 2px 0 #fff8e0,0 3px 0 #b78a4a}
.clay .u-name{font-weight:900;font-size:15px}.clay .u-bar{background:rgba(120,80,30,.2)}.clay .u-bar i{background:linear-gradient(#a3b24c,#6e7c2c)}
.clay .u-ic{filter:drop-shadow(0 3px 2px rgba(60,30,8,.4))}
.clay .pn-flow.warn{color:#b0381a;font-weight:800}.clay .pn-flow.ok{color:#5d6d22;font-weight:700}
.clay .pn-card{padding:6px 4px;font-size:13px;font-weight:600}.clay .ach{padding:6px 8px;border-radius:12px;background:#f6e6bd;box-shadow:0 2px 0 #b78a4a;font-size:12px}.clay .ach.got{background:#d9e4a4}
.clay .pn-log{font-weight:600}
@media (max-width:820px){
 .clay .stage{flex-basis:40%}
 .clay .deck{grid-template-columns:1fr 1fr;grid-template-rows:auto auto 1fr;gap:8px;padding:8px 8px calc(8px + env(safe-area-inset-bottom))}
 .clay .left{grid-column:1/3;display:grid;grid-template-columns:1fr;gap:6px}
 .clay .rail{grid-column:1/3;grid-row:2;flex-direction:row;align-items:stretch}.clay .nav{flex-direction:row;flex-wrap:wrap;flex:1}.clay .navb{padding:7px 9px;font-size:12px;text-align:center;flex:1}
 .clay .gauge{flex:0 0 auto;min-height:0;padding:6px 8px}.clay .tube{width:16px;min-height:44px}.clay .gl{font-size:10px}.clay .gl b{font-size:14px}
 .clay .mid{grid-column:1/3;grid-row:3}
 .clay .read{padding:6px 12px 8px}.clay .read .big{font-size:34px}.clay .u-ic{width:40px;height:40px}.clay .plaque{font-size:14px;padding:5px 12px;left:8px;top:8px}
 .clay .hero{height:50%}
}
`);

export function mount(E, root) {
  root.className = 'clay'; root.innerHTML = '';
  const stage = h('div', 'stage'), deck = h('div', 'deck'); root.append(stage, deck);
  // plates (two-layer crossfade per era)
  const plates = ERA_NAMES.map((_, i) => { const im = h('img', 'plate', '', { src: `${ASSET}clay_e${i}_${['money', 'dirt', 'ore', 'si', 'chip', 'comp', 'ai', 'space'][i]}.jpg`, alt: '', draggable: 'false' }); stage.appendChild(im); return im; });
  stage.append(h('div', 'glow'), h('div', 'tilt t'), h('div', 'tilt b'), h('div', 'vig'));
  const folkLayer = h('div', 'folk-layer'); stage.appendChild(folkLayer);
  const hero = h('button', 'hero', `<img alt="Dig" draggable="false"><span class="tap">tap to work</span>`, { type: 'button', 'aria-label': 'Work' }); stage.appendChild(hero);
  const cv = h('canvas', 'fx'); stage.appendChild(cv); const fx = makeFX(cv);
  const plaque = h('div', 'plaque', `From Dirt to <em>AI</em>`); stage.appendChild(plaque);
  const topr = h('div', 'topr'); stage.appendChild(topr); demoPill(E, topr);
  const sfx = makeSfx('clay'); const snd = h('button', 'snd', '🔇', { type: 'button', title: 'Sound (off by default)' }); snd.onclick = e => { e.stopPropagation(); snd.textContent = sfx.toggle() ? '🔊' : '🔇'; }; topr.appendChild(snd);
  const toasts = h('div', 'toasts'); stage.appendChild(toasts);
  const banner = h('div', 'banner'); stage.appendChild(banner);

  // deck
  const left = h('div', 'left'); const read = h('div', 'read slab', `<div class="cur"></div><div class="big">0</div><div class="rate"></div><div class="sub"></div><div class="eras"></div>`); left.appendChild(read); deck.appendChild(left);
  const eras = $('.eras', read); const eraB = ERA_NAMES.map((n, i) => { const b = h('button', 'era lock', `<img alt="${n}" src="${ASSET}hd/clay_${HERO[i]}.webp">`, { type: 'button', title: n }); b.onclick = () => { E.manual(); E.setView(i); }; eras.appendChild(b); return b; });
  const mid = h('div', 'mid'); deck.appendChild(mid);
  const pn = makePanels(E, mid, { chain: i => `${ASSET}hd/clay_${HERO[i]}.webp`, icon: (i, k) => `${ASSET}hd/clay_${k % 3 === 1 ? HERO[i] : FOLK[i]}@1x.webp` });
  const rail = h('div', 'rail'); deck.appendChild(rail); const nav = h('div', 'nav'); rail.appendChild(nav);
  const navB = NAV.map(([id, label]) => { const b = h('button', 'navb', label, { type: 'button' }); b.onclick = () => { E.manual(); pn.show(id); sfx.click('click'); }; nav.appendChild(b); return b; });
  E.on('panel', ({ id }) => NAV.forEach(([k], i) => navB[i].classList.toggle('on', k === id)));
  const gauge = h('div', 'gauge slab', `<div class="tube"><i style="height:100%"></i></div><div class="gl"><span>Supply chain</span><b>100%</b><span class="gw">healthy</span></div>`); rail.appendChild(gauge);
  navB[NAV.findIndex(([k]) => k === E.panel)]?.classList.add('on');

  // ---------- reactions ----------
  const heroRect = () => { const r = hero.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height * .55, w: r.width, h: r.height }; };
  let curPlate = -1;
  function setEra(i) { if (i === curPlate) return; curPlate = i; plates.forEach((p, k) => p.classList.toggle('on', k === i)); $('img', hero).src = `${ASSET}hd/clay_${HERO[i]}.webp`; }
  let lastSq = 0; function squash() { const nw = performance.now(); if (nw - lastSq < 450) return; lastSq = nw; if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const im = $('img', hero); im.getAnimations().forEach(a => { if (a.id === 'sq') a.cancel(); }); const a = im.animate([{ transform: 'scale(1.045,.94)' }, { transform: 'scale(.99,1.012)', offset: .6 }, { transform: 'scale(1,1)' }], { duration: 320, easing: 'cubic-bezier(.22,.8,.26,1)' }); a.id = 'sq'; }
  function hit(i, gain, starved) {
    const r = heroRect();
    if (starved) { floater(stage, r.x, r.y - r.h * .3, 'needs ' + ERA_NAMES[i - 1], ''); sfx.deny(); return; }
    squash();
    fx.burst(r.x + rnd(-r.w * .1, r.w * .1), r.y, KIND[i], 9, DUST[i]); fx.burst(r.x, r.y, 'dust', 7, ['#e3c58f', '#c9a368']);
    if (starved) floater(stage, r.x, r.y - r.h * .3, 'needs ' + ERA_NAMES[i - 1], ''); else floater(stage, r.x + rnd(-30, 30), r.y - r.h * .35, '+' + fmt(gain), ''); starved ? sfx.deny() : sfx.click('wood');
  }
  E.on('click', ({ i, gain, starved }) => { if (i === E.view) hit(i, gain, starved); });
  hero.addEventListener('pointerdown', e => { e.preventDefault(); E.manual(); E.handwork(E.view); });
  // folk crowd for the viewed tab
  const folkEls = [];
  function syncFolk() {
    const s = E.s, i = E.view; let tot = 0; for (let k = 0; k < G.TIERS; k++) tot += G.D(s.units[i][k]).toNumber();
    const want = Math.min(SLOTS.length, tot < 1 ? 0 : Math.floor(1.7 * Math.log10(1 + tot)) + 1);
    if (folkEls.i !== i) { folkLayer.innerHTML = ''; folkEls.length = 0; folkEls.i = i; }
    while (folkEls.length < want) { const n = folkEls.length, [x, y] = SLOTS[n]; const f = h('div', 'folk', `<img alt="" draggable="false" src="${ASSET}hd/clay_${FOLK[i]}.webp">`); f.style.left = x + '%'; f.style.top = y + '%'; f.style.setProperty('--d', (-Math.random() * 2.4).toFixed(2) + 's'); f.style.zIndex = Math.round(y); folkLayer.appendChild(f); folkEls.push(f); const hp = { x: stage.clientWidth * x / 100, y: stage.clientHeight * y / 100 }; fx.burst(hp.x, hp.y - 10, 'dust', 8, ['#e3c58f', '#c9a368']); sfx.buy(); }
    while (folkEls.length > want) folkEls.pop().remove();
  }
  let nf = 0; E.on('frame', () => { if (++nf % 10 === 0) syncFolk(); });
  E.on('buy', () => { syncFolk(); }); E.on('dir', e => { if (e.kind === 'buy') syncFolk(); });
  function showBanner(t, sub) { banner.innerHTML = `${t}${sub ? `<small>${sub}</small>` : ''}`; banner.classList.add('in'); clearTimeout(banner._t); banner._t = setTimeout(() => banner.classList.remove('in'), 2600); }
  E.on('unlock', ({ i }) => { if (i == null) return; showBanner(`${ERA_NAMES[i]} era unlocked`, G.TABS[i].units[0] + ' arrive on the table'); const r = heroRect(); fx.burst(r.x, r.y - r.h * .2, 'star', 26, ['#ffd36a', '#fff3c8', '#ff9a5a']); sfx.unlock(); setEra(E.view); syncFolk(); });
  E.on('view', () => { setEra(E.view); syncFolk(); });
  E.on('era', ({ i, up }) => { if (E.follow) setEra(E.view); });
  E.on('tier', ({ i, k }) => { if (i === E.view) { const r = heroRect(); fx.burst(r.x, r.y, 'star', 10, ['#ffd36a', '#fff3c8']); toast(toasts, `<b>New: ${G.TABS[i].units[k]}</b><small>unlocked in ${ERA_NAMES[i]}</small>`); } });
  E.on('breakthrough', () => { const r = heroRect(); fx.burst(r.x, r.y - r.h * .3, 'paper', 24, ['#fff3c8', '#ffd9a0', '#ffffff']); const b = (E.s.history || [])[0]; toast(toasts, `<b>⚡ Breakthrough #${E.s.research}</b><small>${b || ''}</small>`); sfx.big(); });
  E.on('ability', ({ id }) => { const r = heroRect(); fx.burst(r.x, r.y, 'spark', 40, ['#ffd36a', '#ff9a5a', '#ffffff']); showBanner(G.ABILITIES.find(a => a.id === id)?.name || 'Ability', 'power surge'); sfx.ability(); });
  E.on('planet', ({ n }) => { showBanner(`Planet #${n} colonised`, '+100% land income'); fx.burst(stage.clientWidth / 2, stage.clientHeight * .4, 'star', 30, ['#9fd0ff', '#ffffff', '#ffd36a']); sfx.big(); });
  E.on('prestige', () => { showBanner('Singularity', 'a new run begins — Legacy kept'); fx.burst(stage.clientWidth / 2, stage.clientHeight / 2, 'star', 60, ['#fff3c8', '#ffd36a', '#c9a0ff']); sfx.prestige(); setEra(0); });
  E.on('ach', ({ a }) => { toast(toasts, `<b>🏆 ${a.name}</b><small>${a.desc}</small>`); sfx.unlock(); });
  E.on('land', () => sfx.click('click')); E.on('upgrade', () => sfx.buy());
  E.on('reset', () => { folkEls.i = -1; setEra(0); syncFolk(); });
  E.on('seeded', () => { setEra(E.view); folkEls.i = -1; syncFolk(); });
  E.on('offline', ({ secs, gain, dirt }) => { const m = Math.round(secs / 60); const w = h('div', 'welcome', `<div class="card">Welcome back!<small>You were away ${m >= 60 ? (m / 60).toFixed(1) + ' h' : m + ' min'} — your workers made $${fmt(gain)}${dirt ? ' and ' + fmt(dirt) + ' Dirt' : ''} while you slept.</small><button class="pn-btn" type="button">Collect</button></div>`); $('button', w).onclick = () => { w.remove(); sfx.unlock(); fx.burst(stage.clientWidth / 2, stage.clientHeight / 2, 'coin', 30, ['#f2d27a', '#e0a93a']); }; stage.appendChild(w); setTimeout(() => w.remove(), 9000); });

  // live readout
  let lastTxt = '';
  E.on('frame', () => {
    const s = E.s, i = E.view, net = G.curNet(s, i), txt = fmt(s.cur[i]);
    setText($('.cur', read), `${G.TABS[i].cur}${i ? '' : ' · $'}`); const big = $('.big', read); if (txt !== big._t) { big._t = txt; big.textContent = txt; if (txt.length !== lastTxt.length || Math.random() < .05) { big.classList.remove('pop'); void big.offsetWidth; big.classList.add('pop'); } lastTxt = txt; }
    setText($('.rate', read), `${net.gte(0) ? '+' : ''}${fmt(net)}/s`);
    setText($('.sub', read), `$${fmt(s.cur[0])} · land ${fmt(s.land)} acres${s.planets ? ` · ${s.planets} planets` : ''}`);
    eraB.forEach((b, k) => { const v = G.tabVisible(s, k); b.classList.toggle('lock', !v); b.classList.toggle('cur', k === i); });
    // supply-chain gauge: lowest conversion efficiency among live converter tabs
    let low = 1, who = -1; for (let k = 2; k < G.NT; k++) if (G.tabVisible(s, k)) { const e = (s.effS && s.effS[k] != null ? s.effS[k] : s.eff && s.eff[k] != null ? s.eff[k] : 1); if (e < low) { low = e; who = k; } }
    const t = $('.tube', gauge); $('i', t).style.height = clamp(low * 100, 4, 100) + '%'; t.classList.toggle('low', low < .85);
    setText($('b', gauge), Math.round(low * 100) + '%'); setText($('.gw', gauge), who >= 0 && low < .98 ? `${G.TABS[who].cur} starved` : 'healthy');
  });
  setEra(E.view); syncFolk();
}
