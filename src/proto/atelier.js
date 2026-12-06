// Pretotype 2 · ATELIER — matte stoneware, anodised aluminium, brass & amber. A live supply-chain flow machine (top) + precision control bench (bottom).
import { G, fmt } from './engine.js';
import { h, $, css, makeFX, floater, makeSfx, demoPill, makePanels, NAV, ERA_NAMES, ASSET, clamp, rnd, setText, toast } from './kit.js';

const ST = ['press', 'auger', 'crusher', 'furnace', 'chippress', 'rack', 'core', 'launcher'];
const RES = ['#d8b45a', '#9a6a3c', '#a9a39a', '#d9d5cc', '#6fa27a', '#c9c3b6', '#f0a53a', '#e8e2d4'];
const AMBER = '#ffb347';

css(`
.atelier{position:absolute;inset:0;display:flex;flex-direction:column;background:#26231f;color:#2a2620;font-family:"Helvetica Neue","Inter",system-ui,sans-serif;user-select:none}
.atelier *{box-sizing:border-box}
.atelier .top{position:relative;flex:0 0 55%;overflow:hidden;background:#2b2824 url(${ASSET}atelier_bg.jpg) center/cover}
.atelier .top::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(20,16,12,.25),rgba(20,16,12,.05) 40%,rgba(20,16,12,.35));pointer-events:none}
.atelier svg.rails{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}
.atelier .stn{position:absolute;z-index:3;width:9.2%;transform:translate(-50%,-50%);background:none;border:0;padding:0;cursor:pointer;touch-action:manipulation;transition:transform .25s var(--m-spring),filter .3s}
.atelier .stn img{width:100%;display:block;filter:drop-shadow(0 10px 8px rgba(0,0,0,.55));pointer-events:none}
.atelier .stn.lock{filter:grayscale(1) brightness(.5);opacity:.22;pointer-events:none}
.atelier .stn.cur{transform:translate(-50%,-54%) scale(1.1)}
.atelier .stn.hot{filter:drop-shadow(0 0 10px rgba(255,150,60,.55))}
@keyframes hot{50%{filter:drop-shadow(0 0 8px rgba(255,120,50,.55)) brightness(1.04)}}
.atelier .stn .lab{position:absolute;left:50%;top:100%;transform:translate(-50%,-4px);white-space:nowrap;font:700 10px/1 ui-monospace,"SF Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:#f1dfba;background:rgba(30,24,18,.75);padding:4px 7px;border-radius:4px}
.atelier .stn .cnt{position:absolute;left:50%;top:-4px;transform:translate(-50%,-100%);font:800 12px/1 ui-monospace,"SF Mono",monospace;color:${AMBER};background:rgba(20,16,10,.85);padding:3px 7px;border-radius:5px;white-space:nowrap;box-shadow:inset 0 0 0 1px rgba(255,179,71,.35)}
.atelier .stn.press{animation:prs .3s}
@keyframes prs{40%{transform:translate(-50%,-48%) scale(1.04,.95)}}
.atelier canvas.fx{position:absolute;inset:0;z-index:6;pointer-events:none}
.atelier .head{position:absolute;left:14px;top:10px;z-index:8;display:flex;flex-direction:column;gap:2px}
.atelier .head b{font:800 12px/1 ui-monospace,"SF Mono",monospace;letter-spacing:.28em;color:#f1dfba;text-transform:uppercase}
.atelier .head span{font:600 11px/1 ui-monospace,monospace;color:#c9b998;letter-spacing:.14em}
.atelier .topr{position:absolute;right:10px;top:8px;z-index:8;display:flex;gap:8px;align-items:center}
.atelier .demo-pill{background:rgba(30,26,20,.85);color:#f1dfba;border-radius:8px;box-shadow:inset 0 0 0 1px rgba(255,179,71,.3)}.atelier .dp-main,.atelier .dp-s{border-radius:6px}
.atelier .snd{width:32px;height:32px;border-radius:8px;border:0;cursor:pointer;background:rgba(30,26,20,.85);color:#f1dfba;box-shadow:inset 0 0 0 1px rgba(255,179,71,.3)}
.atelier .dots{position:absolute;left:14px;top:48px;z-index:8;display:flex;gap:6px}
.atelier .toasts{position:absolute;right:10px;top:54px;z-index:9;display:flex;flex-direction:column;gap:6px;align-items:flex-end}
.atelier .toast{padding:8px 12px;border-radius:6px;background:rgba(28,24,18,.92);color:#f1dfba;font:700 12px/1.3 ui-monospace,monospace;box-shadow:inset 0 0 0 1px rgba(255,179,71,.45),0 6px 14px rgba(0,0,0,.4);max-width:280px}.atelier .toast small{display:block;opacity:.7;font-weight:500}
.atelier .banner{position:absolute;left:50%;top:8%;z-index:10;transform:translate(-50%,-160%);padding:10px 24px;border-radius:8px;background:#1d1a16;color:${AMBER};font:800 clamp(14px,2.6vw,24px)/1.1 ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;box-shadow:inset 0 0 0 1px ${AMBER},0 10px 24px rgba(0,0,0,.5);transition:transform .6s cubic-bezier(.2,1.4,.4,1);pointer-events:none;text-align:center;opacity:0}
.atelier .banner.in{opacity:1;transform:translate(-50%,0)}.atelier .banner small{display:block;font-size:.5em;color:#d8c8a4;letter-spacing:.12em;margin-top:4px}
.atelier .float{color:${AMBER};font:800 clamp(14px,2vw,20px) ui-monospace,monospace;text-shadow:0 2px 6px #000}
.atelier .welcome{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.6);backdrop-filter:blur(3px)}
.atelier .welcome .card{padding:22px 28px;border-radius:10px;background:#d8d3c8;text-align:center;font-weight:800;font-size:20px;max-width:80%;box-shadow:0 20px 40px rgba(0,0,0,.5)}.atelier .welcome small{display:block;font-weight:600;font-size:.62em;margin-top:6px}.atelier .welcome button{margin-top:12px}
/* bench */
.atelier .bench{position:relative;flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(230px,300px) 1fr 132px;gap:12px;padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:url(${ASSET}tex_metal.jpg) 0 0/900px auto,linear-gradient(#d6d1c5,#c4bfb2);background-blend-mode:multiply,normal;box-shadow:inset 0 6px 14px rgba(0,0,0,.25),0 -6px 18px rgba(0,0,0,.4)}
.atelier .bench>*{min-height:0}
.atelier .lcd{border-radius:8px;padding:10px 14px;background:#1c1914;color:${AMBER};font-family:ui-monospace,"SF Mono",monospace;box-shadow:inset 0 3px 10px #000,inset 0 0 0 2px #3a342b,0 1px 0 #f4f1ea;display:flex;flex-direction:column;gap:4px;position:relative;overflow:hidden}
.atelier .lcd::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(transparent 0 2px,rgba(0,0,0,.18) 2px 3px);pointer-events:none}
.atelier .lcd .cur{font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#a8854a}
.atelier .lcd .big{font-size:clamp(30px,4.8vw,54px);font-weight:700;line-height:1;text-shadow:0 0 12px rgba(255,179,71,.55);font-variant-numeric:tabular-nums}
.atelier .lcd .rate{font-size:clamp(13px,1.6vw,17px);color:#e6c27a}.atelier .lcd .sub{font-size:11px;color:#8d7a54}
.atelier .meter{display:flex;gap:3px;margin-top:4px}.atelier .meter i{flex:1;height:8px;border-radius:2px;background:#2d2820;transition:background .3s,box-shadow .3s}.atelier .meter i.on{background:${AMBER};box-shadow:0 0 6px rgba(255,179,71,.7)}.atelier .meter.low i.on{background:#ff6a3a;box-shadow:0 0 6px rgba(255,90,40,.8)}
.atelier .mid{overflow:auto;padding:10px;border-radius:8px;background:#dcd8cd;box-shadow:inset 0 2px 6px rgba(0,0,0,.3),inset 0 0 0 1px #aaa497;scrollbar-width:thin}
.atelier .rail{display:flex;flex-direction:column;gap:6px}
.atelier .navb{border:0;cursor:pointer;padding:9px 10px;border-radius:6px;font:800 11px/1 ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:#2a2620;text-align:left;background:linear-gradient(#e8e4da,#c9c4b8);box-shadow:inset 0 1px 0 #fff,0 3px 0 #7d7769,0 4px 5px rgba(0,0,0,.3);transition:transform .08s,box-shadow .08s}
.atelier .navb:active{transform:translateY(3px);box-shadow:inset 0 1px 0 #fff,0 0 0 #7d7769}
.atelier .navb::after{content:"";float:right;width:7px;height:7px;border-radius:50%;margin-top:0;background:#8a8579;box-shadow:inset 0 1px 1px rgba(0,0,0,.5)}.atelier .navb.on::after{background:${AMBER};box-shadow:0 0 8px ${AMBER}}
.atelier .era-row{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin-top:2px}
.atelier .era{aspect-ratio:1;border:0;border-radius:4px;cursor:pointer;font:800 10px/1 ui-monospace,monospace;color:#d8c8a4;background:#2a2620;box-shadow:inset 0 0 0 1px #3d372c;padding:0}.atelier .era.cur{background:${AMBER};color:#2a2620}.atelier .era.lock{opacity:.3;pointer-events:none}
.atelier .pn-btn{border:0;border-radius:6px;padding:8px 10px;font:800 11px/1.15 ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;color:#2a2620;background:linear-gradient(#ece8de,#cbc6ba);box-shadow:inset 0 1px 0 #fff,0 3px 0 #7d7769,0 4px 5px rgba(0,0,0,.25);transition:transform .08s,box-shadow .08s}
.atelier .pn-btn:active:not(:disabled){transform:translateY(3px);box-shadow:inset 0 1px 0 #fff,0 0 0 #7d7769}
.atelier .pn-btn:disabled{color:#8a8579;background:#d0ccc0;box-shadow:inset 0 1px 0 #f4f1ea,0 2px 0 #aaa497}
.atelier .pn-btn.buy1{background:linear-gradient(#ffcd7a,#e29a2e);box-shadow:inset 0 1px 0 #fff0c8,0 3px 0 #8a5a12}.atelier .pn-btn.buy1:disabled{background:#d0ccc0;box-shadow:inset 0 1px 0 #f4f1ea,0 2px 0 #aaa497}
.atelier .pn-btn.ab small{text-transform:none;letter-spacing:0;font-family:system-ui}.atelier .pn-btn.ab.active{background:linear-gradient(#ffcd7a,#e29a2e)}.atelier .pn-btn.sm.off{opacity:.7}
.atelier .u{padding:8px 10px;border-radius:6px;background:#eceae1;box-shadow:inset 0 0 0 1px #bdb8aa,0 1px 0 #fff}
.atelier .u-name{font:800 13px ui-monospace,monospace;letter-spacing:.05em;text-transform:uppercase}.atelier .u-bar{background:#bdb8aa}.atelier .u-bar i{background:${AMBER}}
.atelier .pn-flow.warn{color:#b03a1a;font-weight:800}.atelier .pn-flow.ok{color:#3d6d3c;font-weight:700}
.atelier .pn-card{font-size:13px;font-weight:600}.atelier .ach{padding:6px;border-radius:4px;background:#eceae1;font-size:12px}.atelier .ach.got{background:#e8d9a8}
.atelier .u-ic{filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}
@media (max-width:820px){
 .atelier .top{flex-basis:40%}.atelier .stn .lab{display:none}.atelier .stn{width:13%}
 .atelier .bench{grid-template-columns:1fr;grid-template-rows:auto auto 1fr;gap:8px;padding:8px}.atelier .rail{grid-row:2;flex-direction:row;flex-wrap:wrap}.atelier .navb{flex:1;padding:8px 6px;text-align:center}.atelier .mid{grid-row:3}
 .atelier .lcd{padding:6px 12px}.atelier .lcd .big{font-size:32px}.atelier .u-ic{width:38px;height:38px}
}
`);

// station layout on a boustrophedon path: 4 on the upper rail, 4 on the lower, returning
const POS = [[8, 40], [20.5, 66], [33, 40], [45.5, 66], [58, 40], [70.5, 66], [83, 40], [93, 66]];

export function mount(E, root) {
  root.className = 'atelier'; root.innerHTML = '';
  const top = h('div', 'top'), bench = h('div', 'bench'); root.append(top, bench);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('class', 'rails'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); top.appendChild(svg);
  // conduits between consecutive stations; flow dashes animate with real throughput
  const pipes = [];
  for (let i = 0; i < 7; i++) {
    const [x0, y0] = POS[i], [x1, y1] = POS[i + 1]; let d;
    d = `M${x0} ${y0} C${x0 + 6} ${y0} ${x1 - 6} ${y1} ${x1} ${y1}`;
    const base = document.createElementNS(ns, 'path'); base.setAttribute('d', d); base.setAttribute('stroke', 'rgba(20,16,10,.78)'); base.setAttribute('stroke-width', '2.2'); base.setAttribute('fill', 'none'); base.setAttribute('stroke-linecap', 'round'); base.setAttribute('vector-effect', 'non-scaling-stroke'); base.style.strokeWidth = '9px';
    const brass = document.createElementNS(ns, 'path'); brass.setAttribute('d', d); brass.setAttribute('stroke', '#a98a52'); brass.setAttribute('fill', 'none'); brass.style.strokeWidth = '11px'; brass.setAttribute('stroke-linecap', 'round'); brass.style.opacity = '.0';
    const flow = document.createElementNS(ns, 'path'); flow.setAttribute('d', d); flow.setAttribute('fill', 'none'); flow.setAttribute('stroke', RES[i]); flow.setAttribute('stroke-linecap', 'round'); flow.setAttribute('vector-effect', 'non-scaling-stroke'); flow.style.strokeWidth = '4px'; flow.style.strokeDasharray = '1.6 5'; flow.style.opacity = '0';
    flow.setAttribute('pathLength', '100'); base.setAttribute('vector-effect', 'non-scaling-stroke'); brass.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.append(brass, base, flow); pipes.push({ flow, base, d, off: 0, rate: 0 });
  }
  const stns = ERA_NAMES.map((n, i) => { const b = h('button', 'stn lock', `<img alt="${n}" draggable="false" src="${ASSET}hd/atelier_${ST[i]}.webp"><span class="cnt"></span><span class="lab">${n}</span>`, { type: 'button', title: n }); b.style.left = POS[i][0] + '%'; b.style.top = POS[i][1] + '%'; top.appendChild(b); b.onclick = () => { E.manual(); E.setView(i); E.handwork(i); }; return b; });
  const cv = h('canvas', 'fx'); top.appendChild(cv); const fx = makeFX(cv);
  const head = h('div', 'head', `<b>From Dirt to AI</b><span>SUPPLY CHAIN · MODEL 8</span>`); top.appendChild(head);
  const topr = h('div', 'topr'); top.appendChild(topr); demoPill(E, topr);
  const sfx = makeSfx('atelier'); const snd = h('button', 'snd', '🔇', { type: 'button', title: 'Sound (off by default)' }); snd.onclick = e => { e.stopPropagation(); snd.textContent = sfx.toggle() ? '🔊' : '🔇'; }; topr.appendChild(snd);
  const toasts = h('div', 'toasts'); top.appendChild(toasts); const banner = h('div', 'banner'); top.appendChild(banner);

  const lcd = h('div', 'lcd', `<div class="cur"></div><div class="big">0</div><div class="rate"></div><div class="sub"></div><div class="meter"></div>`);
  const left = h('div', 'left'); left.style.display = 'flex'; left.style.flexDirection = 'column'; left.style.gap = '8px'; left.appendChild(lcd);
  const erow = h('div', 'era-row'); const eb = ERA_NAMES.map((n, i) => { const b = h('button', 'era lock', String(i + 1), { type: 'button', title: n }); b.onclick = () => { E.manual(); E.setView(i); }; erow.appendChild(b); return b; }); left.appendChild(erow);
  const meter = $('.meter', lcd); for (let i = 0; i < 20; i++) meter.appendChild(h('i'));
  bench.appendChild(left);
  const mid = h('div', 'mid'); bench.appendChild(mid); const pn = makePanels(E, mid, { chain: i => `${ASSET}hd/atelier_${ST[i]}.webp`, icon: (i, k) => `${ASSET}hd/atelier_${ST[i]}.webp` });
  const rail = h('div', 'rail'); bench.appendChild(rail);
  const navB = NAV.map(([id, label]) => { const b = h('button', 'navb', label, { type: 'button' }); b.onclick = () => { E.manual(); pn.show(id); sfx.click('click'); }; rail.appendChild(b); return b; });
  E.on('panel', ({ id }) => NAV.forEach(([k], i) => navB[i].classList.toggle('on', k === id))); navB[0].classList.add('on');

  const posPx = i => ({ x: top.clientWidth * POS[i][0] / 100, y: top.clientHeight * POS[i][1] / 100 });
  const KIND = ['coin', 'dust', 'dust', 'spark', 'chip', 'spark', 'bead', 'star'];
  E.on('click', ({ i, gain, starved }) => { if (i !== E.view) return; const p = posPx(i), st = stns[i]; if (starved) { floater(top, p.x, p.y - 30, 'needs ' + ERA_NAMES[i - 1]); sfx.deny(); return; } st.classList.remove('press'); void st.offsetWidth; st.classList.add('press'); fx.burst(p.x, p.y, KIND[i], 12, [RES[i], '#fff3c8']); floater(top, p.x, p.y - 30, starved ? 'needs ' + ERA_NAMES[i - 1] : '+' + fmt(gain)); starved ? sfx.deny() : sfx.click('click'); });
  function showBanner(t, sub) { banner.innerHTML = `${t}${sub ? `<small>${sub}</small>` : ''}`; banner.classList.add('in'); clearTimeout(banner._t); banner._t = setTimeout(() => banner.classList.remove('in'), 2600); }
  E.on('unlock', ({ i }) => { if (i == null) return; showBanner(`${ERA_NAMES[i]} online`, `${G.TABS[i].units[0]} · ${G.TABS[i].units[2]}`); const p = posPx(i); fx.burst(p.x, p.y, 'spark', 36, [AMBER, '#fff3c8']); sfx.unlock(); });
  E.on('tier', ({ i, k }) => toast(toasts, `<b>+ ${G.TABS[i].units[k]}</b><small>${ERA_NAMES[i]} · tier ${k + 1}</small>`));
  E.on('breakthrough', () => { const b = (E.s.history || [])[0]; toast(toasts, `<b>⚡ Breakthrough #${E.s.research}</b><small>${b || ''}</small>`); const p = posPx(6); fx.burst(p.x, p.y, 'spark', 30, [AMBER, '#fff']); sfx.big(); });
  E.on('ability', ({ id }) => { showBanner(G.ABILITIES.find(a => a.id === id)?.name || 'Ability', 'power surge'); for (const i of [0, 3, 6]) { const p = posPx(i); fx.burst(p.x, p.y, 'spark', 8, [AMBER]); } sfx.ability(); });
  E.on('planet', ({ n }) => { showBanner(`Planet #${n}`, '+100% land income'); sfx.big(); });
  E.on('prestige', () => { showBanner('Singularity', 'run reset · Legacy kept'); for (const i of [1, 4, 7]) { const p = posPx(i); fx.burst(p.x, p.y, 'star', 10, ['#fff3c8', AMBER]); } sfx.prestige(); });
  E.on('ach', ({ a }) => { toast(toasts, `<b>🏆 ${a.name}</b><small>${a.desc}</small>`); sfx.unlock(); });
  E.on('upgrade', () => sfx.buy()); E.on('land', () => sfx.click('click'));
  E.on('buy', ({ i }) => { const p = posPx(i); fx.burst(p.x, p.y + 10, 'bead', 6, [RES[i]]); });
  E.on('offline', ({ secs, gain, dirt }) => { const m = Math.round(secs / 60); const w = h('div', 'welcome', `<div class="card">Shift resumed<small>Away ${m >= 60 ? (m / 60).toFixed(1) + ' h' : m + ' min'} · the line produced $${fmt(gain)}${dirt ? ' and ' + fmt(dirt) + ' Dirt' : ''}.</small><button class="pn-btn" type="button">Collect</button></div>`); $('button', w).onclick = () => { w.remove(); sfx.unlock(); }; top.appendChild(w); setTimeout(() => w.remove(), 9000); });

  let t = 0;
  E.on('frame', ({ real }) => {
    t += real; const s = E.s, i = E.view, net = G.curNet(s, i);
    setText($('.cur', lcd), `${G.TABS[i].cur}${i ? '' : ' · USD'}`); setText($('.big', lcd), fmt(s.cur[i])); setText($('.rate', lcd), `${net.gte(0) ? '+' : ''}${fmt(net)} /s`); setText($('.sub', lcd), `$${fmt(s.cur[0])} · ${fmt(s.land)} ac${s.planets ? ` · ${s.planets} planets` : ''}`);
    let low = 1;
    for (let k = 0; k < 8; k++) {
      const v = G.tabVisible(s, k); stns[k].classList.toggle('lock', !v); stns[k].classList.toggle('cur', k === i); eb[k].classList.toggle('lock', !v); eb[k].classList.toggle('cur', k === i);
      const eff = k >= 2 ? (s.effS && s.effS[k] != null ? s.effS[k] : s.eff && s.eff[k] != null ? s.eff[k] : 1) : 1; const starved = v && k >= 2 && eff < .9; if (v && k >= 2 && eff < low) low = eff; stns[k].classList.toggle('hot', starved);
      setText($('.cnt', stns[k]), v ? fmt(s.cur[k]) : '');
    }
    for (let k = 0; k < 7; k++) { const p = pipes[k], on = G.tabVisible(s, k + 1), out = G.curNet(s, k + 1).abs(); const eff = k + 1 >= 2 ? (s.effS && s.effS[k + 1] != null ? s.effS[k + 1] : s.eff && s.eff[k + 1] != null ? s.eff[k + 1] : 1) : 1;
      const speed = on ? 10 + 18 * Math.min(1, Math.log10(1 + out.toNumber()) / 8) : 0; p.off -= speed * real * (E.speed > 1 ? Math.min(3, 1 + Math.log10(E.speed)) : 1); p.flow.style.strokeDashoffset = p.off; p.flow.style.opacity = on ? (eff < .9 ? .5 : 1) : 0; p.flow.setAttribute('stroke', eff < .9 ? '#ff6a3a' : RES[k]); p.flow.style.strokeDasharray = eff < .9 ? '0.8 6' : '1.6 4'; p.base.style.opacity = on ? 1 : .35; }
    const on = Math.round(20 * low); meter.classList.toggle('low', low < .9); [...meter.children].forEach((b, k) => b.classList.toggle('on', k < on));
  });
}
