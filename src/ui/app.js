// From Dirt to AI — game-screen UI. Mechanics are src/game.js (Harsha's, untouched); this file only draws and calls it.
// Save key / metrics / ads wiring match src/main.js, so a player's classic save continues here.
import * as G from '../game.js';
import * as Ads from '../ads.js';
import { fmt, clock, secs, KEY, OLD_KEY } from './util.js';
import { SKINS, SKIN_ORDER } from './skins.js';
import { h, $, makeFX, floater, makeSfx, rnd, clamp, RM, artURL, setSrc } from './fxkit.js';

const Q = new URLSearchParams(location.search);
const SPEED = clamp(+Q.get('speed') || 1, 1, 25), AUTO = Q.get('auto') === '1', DEV = Q.get('dev') === '1';
const fresh = location.hash === '#reset';
const tabName = t => (t.id === 'space' ? 'Space' : t.cur);
const A1 = p => (p.startsWith('units/') ? p + '.webp' : p + '@1x.webp');
const bestTier = i => { for (let k = G.TIERS - 1; k >= 0; k--) if (s.units[i][k].gte(1)) return k; return 0; };
const POWER_OF = Object.fromEntries(Object.entries(G.POWERS).map(([id, p]) => [p.tab, id]));
const setText = (el, t) => { if (el._t !== t) { el._t = t; el.textContent = t; } };
const setDis = (el, v) => { if (el.disabled !== v) el.disabled = v; };
const setCls = (el, c, v) => { if (el.classList.contains(c) !== !!v) el.classList.toggle(c, !!v); };

// ---------------- state ----------------
let s = G.newState();
if (!fresh) {
  const raw = localStorage.getItem(KEY), old = localStorage.getItem(OLD_KEY);
  try { s = raw ? G.load(JSON.parse(raw)) : old ? G.migrate(JSON.parse(old)) : G.newState(); }
  catch (e) { console.error(e); if (raw) localStorage.setItem(KEY + '-corrupt', raw); s = G.newState(); }
}
if (fresh) history.replaceState(null, '', location.pathname + location.search);
G.catchUp(s);
let tab = 0, skinId = SKINS[Q.get('skin')] ? Q.get('skin') : SKINS[localStorage.getItem('dta-skin')] ? localStorage.getItem('dta-skin') : 'clay';
let mode = localStorage.getItem('dta-buymode') || '1';
const save = () => { s.t = Date.now(); localStorage.setItem(KEY, G.serialize(s)); };
const act = f => () => { f(); update(); save(); };

// ---------------- anonymous metrics (same events as the classic page) ----------------
const pid = localStorage.getItem('dta-pid') || (localStorage.setItem('dta-pid', crypto.randomUUID()), localStorage.getItem('dta-pid'));
const sid = crypto.randomUUID();
const track = (type, extra = {}) => { try { navigator.sendBeacon('/e', JSON.stringify({ pid, sid, type, ...extra })); } catch {} };
track('start'); Ads.setTracker(track);
let lastInput = Date.now(); ['click', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true }));
setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastInput < 300000) track('hb', { sec: 30 }); }, 30000);
let maxTab = -1;

// ---------------- DOM skeleton ----------------
const root = $('#app');
const stage = h('div', 'stage');
const plates = G.TABS.map(() => h('img', 'plate', '', { alt: '', draggable: 'false' }));
const heroImg = h('img', '', '', { alt: 'Tap', draggable: 'false' });
const hero = h('button', 'hero', '<span class="hint">tap the crew</span>', { type: 'button', 'aria-label': 'Tap the crew' }); hero.prepend(heroImg);
const folkLayer = h('div', 'folk-layer');
const cv = h('canvas', 'fx');
const hud = h('div', 'hud', '<div class="cur">⚡ Energy</div><div class="big">0</div><div class="rate"></div>');
const topr = h('div', 'topr');
const sndB = h('button', 'rb', '🔇', { type: 'button', title: 'Sound', 'aria-label': 'Sound' });
const skinB = h('button', 'rb', '🎨', { type: 'button', title: 'Skin', 'aria-label': 'Choose skin' });
const mapB = h('button', 'rb', '🗺️', { type: 'button', title: 'Era map', 'aria-label': 'Era map' }), statB = h('button', 'rb', '📊', { type: 'button', title: 'Stats', 'aria-label': 'Stats' });
topr.append(mapB, statB, skinB, sndB);
const ticker = h('div', 'ticker', '<span></span>'), banner = h('div', 'banner'), toasts = h('div', 'toasts'), droneBuff = h('div', 'dronebuff');
stage.append(...plates, h('div', 'glow'), h('div', 'vig'), folkLayer, hero, cv, hud, topr, banner, droneBuff, ticker);
const tabsEl = h('nav', 'tabs');
const info = h('div', 'info', '<span class="l"></span><span class="r"></span>');
const list = h('div', 'list');
const dock = h('div', 'dock');
root.append(stage, tabsEl, info, list, dock, toasts);
const fx = makeFX(cv);
let sfx = makeSfx(SKINS[skinId].sfx), sndOn = false;

function mkBtn(parent, cls, onclick) {
  const b = h('button', 'btn ' + cls, '<span class="fill"></span><span class="l1"></span><span class="l2"></span>', { type: 'button' });
  b.fill = b.children[0]; b.l1 = b.children[1]; b.l2 = b.children[2]; if (onclick) b.onclick = onclick; if (parent) parent.appendChild(b);
  b.set = (a, c, pct) => { setText(b.l1, a); setText(b.l2, c ?? ''); if (pct != null) { const p = clamp(pct, 0, 100) / 100; if (b._p !== p) { b._p = p; b.fill.style.transform = `scaleX(${p})`; } } };
  return b;
}

// tabs
const tabB = G.TABS.map((t, i) => { const b = h('button', 'tab', '<img alt=""><b></b>', { type: 'button', 'aria-label': tabName(t) }); b.onclick = () => { if (G.tabUnlocked(s, i)) { setTab(i); sfx.click('click'); } else sfx.deny(); }; tabsEl.appendChild(b); return b; });

// panes: one per tab, 12 fixed-height rows each
const panes = G.TABS.map((t, i) => {
  const pane = h('div', 'pane', '', { style: 'display:none;flex-direction:column;gap:7px' }); list.appendChild(pane);
  const rows = t.units.map((u, k) => {
    const r = h('div', 'row', '<img class="ic" alt="" draggable="false"><div class="mid"><div class="nm"><span></span><i></i></div><div class="ds"></div><div class="cyc"><i></i><em></em></div></div>');
    const b = mkBtn(r, 'buy', act(() => { const n = G.buy(s, i, k, mode === 'max' ? Infinity : +mode); if (n) { sfx.buy(); const o = r.getBoundingClientRect(); fx.burst(stage.clientWidth * rnd(.3, .7), stage.clientHeight * .78, SKINS[skinId].kind[i], 5, SKINS[skinId].dust[i]); } else sfx.deny(); }));
    pane.appendChild(r);
    return { r, b, ic: r.querySelector('.ic'), nm: r.querySelector('.nm span'), cnt: r.querySelector('.nm i'), ds: r.querySelector('.ds'), cyi: r.querySelector('.cyc i'), cyt: r.querySelector('.cyc em'), cyc: r.querySelector('.cyc') };
  });
  return { pane, rows };
});
const SLOTS = [[6, 80], [14, 90], [24, 82], [31, 92], [70, 84], [78, 92], [87, 81], [94, 90], [44, 95], [56, 95]];

// dock
const r1 = h('div', 'r1'), r2 = h('div', 'r2'), r3 = h('div', 'r3'); dock.append(r1, r2, r3);
const modeB = ['1', '10', '100', 'max'].map(m => mkBtn(r1, '', () => { mode = m; localStorage.setItem('dta-buymode', m); sfx.click('click'); update(); }));
modeB.forEach((b, j) => b.set(['x1', 'x10', 'x100', 'Max'][j]));
const adB = mkBtn(r1, 'ad', () => watchAd('boost', () => G.addAdBoost(s)));
const trophyB = mkBtn(r1, '', () => openModal('ach')); const menuB = mkBtn(r1, '', () => openModal('menu'));
const b2a = mkBtn(r2, '', null), b2b = mkBtn(r2, '', null), b2c = mkBtn(r2, '', null);
const abB = G.ABILITIES.map(a => mkBtn(r3, 'ability act', act(() => { if (G.useAbility(s, a.id)) { sfx.ability(); const t = stage; fx.burst(t.clientWidth / 2, t.clientHeight * .6, 'spark', 30, ['#ffd36a', '#ff9a5a', '#ffffff']); showBanner(a.name, a.desc); } else sfx.deny(); })));
const drillB = mkBtn(r3, 'act', act(drill));

// ---------------- skin ----------------
function applySkin(id, first) {
  skinId = id; localStorage.setItem('dta-skin', id); const K = SKINS[id];
  document.documentElement.dataset.skin = id; document.body.dataset.skin = id; root.dataset.skin = id;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', K.theme);
  const wasOn = sndOn; if (!first) { try { sfx.toggle && sndOn && sfx.toggle(); } catch {} }
  sfx = makeSfx(K.sfx); sndOn = false; sndB.textContent = '🔇'; if (wasOn && !first) { sndOn = sfx.toggle(); sndB.textContent = sndOn ? '🔊' : '🔇'; }
  plates.forEach((p, i) => setSrc(p, K.plate(i)));
  G.TABS.forEach((t, i) => { setSrc(tabB[i].querySelector('img'), A1(K.tabIcon ? K.tabIcon(i) : K.hero(i))); panes[i].rows.forEach((o, k) => setSrc(o.ic, A1(K.unit(i, k)))); });
  curPlate = -1; heroK = ''; applyView(true); folkEls.i = -1;
}
let curPlate = -1;
let heroK = '';
function heroSet() { const K = SKINS[skinId], p = K.hero(tab, bestTier(tab)), k = skinId + p; if (k !== heroK) { heroK = k; setSrc(heroImg, p.startsWith('units/') ? p + '.webp' : p + '.webp'); if (!RM && heroImg.isConnected) heroImg.animate([{ opacity: .2, transform: 'scale(.92)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.22,.8,.26,1)' }); } }
function applyView(force) {
  const K = SKINS[skinId];
  if (force || curPlate !== tab) {
    curPlate = tab; plates.forEach((p, k) => p.classList.toggle('on', k === tab)); heroSet();
    panes.forEach((p, k) => { p.pane.style.display = k === tab ? 'flex' : 'none'; });
  }
}
function setTab(i) { tab = i; list.scrollTop = 0; applyView(); folkEls.i = -1; syncFolk(); update(); }

// crew figures (clay only: the art for them exists)
const folkEls = [];
function syncFolk() {
  const K = SKINS[skinId]; if (!K.folk) { if (folkEls.length) { folkLayer.innerHTML = ''; folkEls.length = 0; } return; }
  let tot = 0; for (let k = 0; k < G.TIERS; k++) tot += G.D(s.units[tab][k]).toNumber();
  const want = Math.min(SLOTS.length, tot < 1 ? 0 : Math.floor(1.7 * Math.log10(1 + tot)) + 1);
  if (folkEls.i !== tab) { folkLayer.innerHTML = ''; folkEls.length = 0; folkEls.i = tab; }
  while (folkEls.length < want) { const [x, y] = SLOTS[folkEls.length]; const f = h('div', 'folk', '<img alt="" draggable="false">'); setSrc(f.firstChild, `${K.folk(tab)}@1x.webp`); f.style.left = x + '%'; f.style.top = y + '%'; folkLayer.appendChild(f); folkEls.push(f); }
  while (folkEls.length > want) folkEls.pop().remove();
}

// ---------------- hero tap: pure feedback (game.js has no click rule; see PROPOSALS) ----------------
let lastSq = 0;
hero.addEventListener('pointerdown', e => {
  e.preventDefault(); lastInput = Date.now(); sfx.click('click');
  const nw = performance.now(); if (nw - lastSq > 260 && !RM) { lastSq = nw; heroImg.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.045,.94)', offset: .35 }, { transform: 'scale(1,1)' }], { duration: 320, easing: 'cubic-bezier(.22,.8,.26,1)' }); }
  const r = hero.getBoundingClientRect(), st = stage.getBoundingClientRect(); fx.burst(r.left - st.left + r.width / 2 + rnd(-r.width * .1, r.width * .1), r.top - st.top + r.height * .55, SKINS[skinId].kind[tab], 8, SKINS[skinId].dust[tab]);
});

// ---------------- news ticker (copy is UI; every number comes from game state) ----------------
const NEWS = [
  () => G.energyRate(s).gt(0) ? `Local grid hums along at ${fmt(G.energyRate(s))}⚡ a second` : 'Local grid is quiet. Somebody should tap something', () => `Experts agree: ${G.TABS[tab].units[0].toLowerCase()} remain "a solid start"`,
  () => `${G.TABS.filter((_, j) => G.tabUnlocked(s, j)).length} of ${G.NT} eras reached, ${fmt(s.earned[G.ENERGY])}⚡ earned this run`, () => `Breakthroughs filed so far: ${s.research}. Coffee consumption: unrelated`,
  () => `Report: ${G.TABS[tab].units[Math.min(G.TIERS - 1, bestTier(tab) + 1)].toLowerCase()} spotted in the distance`, () => `Legacy so far: ${fmt(s.legacyTotal)}. The future is watching`,
  () => `Local ${G.TABS[tab].cur.toLowerCase()} prices unchanged. Nobody is buying a refund`, () => `Citizen asks "is it done yet". It is not. Please keep tapping`,
];
let newsN = 0; const tickSp = ticker.firstChild; const sizeTick = () => ticker.style.setProperty('--sw', stage.clientWidth + 'px'); new ResizeObserver(sizeTick).observe(stage);
function tickerNext() { tickSp.textContent = NEWS[newsN++ % NEWS.length](); tickSp.style.animation = 'none'; void tickSp.offsetWidth; tickSp.style.animation = ''; }
tickSp.addEventListener('animationend', tickerNext);
const tickerUpd = () => { if (!tickSp.textContent) tickerNext(); };

// ---------------- first-run tour: 3 coach marks, each points at the real control ----------------
function reveal(gain, m0, m1) {
  const bg = h('div', 'reveal', `<div class="rv"><small>SINGULARITY</small><b class="n">+0</b><span>Legacy</span><p>all production <i>x${fmt(m0)}</i> → <i class="hi">x${fmt(m1)}</i></p><em>tap to begin a new run</em></div>`); root.appendChild(bg);
  const n = bg.querySelector('.n'), t0 = performance.now(), g = +gain.toNumber();
  const step = t => { const p = clamp((t - t0) / 1700, 0, 1), e = 1 - (1 - p) ** 3; n.textContent = '+' + fmt(G.D(Math.floor(g * e))); if (p < 1 && bg.isConnected) requestAnimationFrame(step); }; requestAnimationFrame(step);
  fx.burst(stage.clientWidth / 2, stage.clientHeight / 2, 'star', 60, ['#fff3c8', '#ffd36a', '#ffffff']);
  bg.onclick = () => { bg.classList.add('out'); setTimeout(() => bg.remove(), 360); };
}
let tour = null;
function startTour() {
  if (localStorage.getItem('dta-tut') || tour) return;
  const steps = [[() => hero, 'Tap the crew', 'Tapping cheers them on. The real work happens in the store below.'], [() => panes[0].rows[0].b, 'Buy your first unit', 'Units earn ⚡ on their own, even when you look away.'], [() => tabsEl, 'Eras unlock as you grow', 'Each tab is a bigger era. Tap 🗺️ any time to see the path.']];
  const ring = h('div', 'ring'), card = h('div', 'coach', '<b></b><p></p><button type="button" class="btn gold"><span class="l1"></span></button>'); root.append(ring, card); tour = { ring, card }; let n = 0;
  const show = () => { const [get, t, d] = steps[n], r = get().getBoundingClientRect(), rr = root.getBoundingClientRect(); Object.assign(ring.style, { left: r.left - rr.left - 6 + 'px', top: r.top - rr.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
    card.querySelector('b').textContent = t; card.querySelector('p').textContent = d; card.querySelector('.l1').textContent = n < steps.length - 1 ? 'Next' : 'Got it'; card.classList.toggle('top', r.top - rr.top > rr.height * .55); };
  card.querySelector('button').onclick = () => { sfx.click('click'); if (++n < steps.length) show(); else { localStorage.setItem('dta-tut', '1'); ring.remove(); card.remove(); tour = null; } };
  show();
}

// ---------------- toasts / banner / modals ----------------
function note(title, body, ms = 4000) {
  while (toasts.children.length > 0) toasts.firstChild.remove();
  const d = h('div', 'toast', `<b>${title}</b><small>${body}</small>`); toasts.appendChild(d); requestAnimationFrame(() => d.classList.add('in'));
  setTimeout(() => { d.classList.remove('in'); setTimeout(() => d.remove(), 400); }, ms);
}
let bannerT = 0; function showBanner(t, sub) { banner.innerHTML = `${t}${sub ? `<small>${sub}</small>` : ''}`; banner.classList.add('in'); clearTimeout(bannerT); bannerT = setTimeout(() => banner.classList.remove('in'), 3200); }
function drill() {
  const i = tab, cur = G.TABS[i].cur, b0 = s.cur[i], c = G.drillCost(s);
  if (G.cooldownLeft(s, 'drill') > 0) return note('🔩 Steel Drill', `Cooling down: ${clock(G.cooldownLeft(s, 'drill'))}`);
  if (s.cur[G.ORE].lt(c)) return note('🔩 Steel Drill', `Need ${fmt(c)} Ore`);
  if (!G.useDrill(s, i)) return note('🔩 Steel Drill', "Can't warp this tab");
  sfx.big(); note(`🔩 Warped ${G.TABS[i].id === 'energy' ? 'Energy' : cur} ${Math.round(G.drillSec(s) / 60)} min`, `+${fmt(s.cur[i].sub(b0).max(0))} ${i === G.ENERGY ? '⚡' : cur}`);
}
let modal = null, modalName = '', modalUpd = null;
function closeModal() { if (modal) { modal.remove(); modal = null; modalUpd = null; modalName = ''; } }
function sheet(title, body) {
  closeModal(); const bg = h('div', 'modal-bg'), m = h('div', 'modal', `<button class="x" aria-label="Close">✕</button><h2>${title}</h2>`); m.appendChild(body); bg.appendChild(m); root.appendChild(bg);
  bg.addEventListener('pointerdown', e => { if (e.target === bg) closeModal(); }); m.querySelector('.x').onclick = closeModal; modal = bg; return m;
}
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
function dialog(html, buttons) {
  return new Promise(resolve => {
    const bg = h('div', 'modal-bg'); const m = h('div', 'modal', html); const st = h('div', 'stack'); m.appendChild(st); bg.appendChild(m); root.appendChild(bg);
    const done = k => { bg.remove(); resolve(k); };
    for (const b of buttons) { const bt = mkBtn(st, b.cls || '', () => done(b.key)); bt.set(b.label); bt.disabled = !!b.disabled; }
  });
}
function openModal(name) {
  modalName = name; const body = h('div');
  if (name === 'ach') {
    const hh = h('p', '', ''); const g = h('div', 'grid'); body.append(hh, g);
    modalUpd = () => { const got = G.ACHIEVEMENTS.filter(a => s.ach && s.ach[a.id]).length; setText(hh, `${got}/${G.ACHIEVEMENTS.length} · x${G.achMult(s).toNumber().toFixed(2)} all production`);
      const html = G.ACHIEVEMENTS.map(a => { const o = s.ach && s.ach[a.id]; return `<div class="cell ${o ? 'got' : ''}"><b>${o ? a.name : '🔒 ' + a.name.replace(/^\S+\s/, '')}</b>${a.desc}</div>`; }).join(''); if (g._h !== html) { g._h = html; g.innerHTML = html; } };
    sheet('🏆 Achievements', body);
  } else if (name === 'ms') {
    const g = h('div', 'grid'); body.appendChild(g);
    modalUpd = () => { const html = G.MILESTONES.map(m => { const ok = G.msReached(s, m), seen = G.tabUnlocked(s, m.i), have = s.earned[m.i]; return `<div class="cell ${ok ? 'got' : ''}"><b>${ok ? '✓' : seen ? G.TABS[m.i].icon : '🔒'} ${seen ? m.name : '???'}</b>${seen ? m.desc + `<br>${fmt(have.min(m.at))} / ${fmt(m.at)}` : 'Locked'}</div>`; }).join(''); if (g._h !== html) { g._h = html; g.innerHTML = html; } };
    sheet('🏁 Milestone bonuses', body);
  } else if (name === 'sensors') {
    const tx = h('p'); const st = h('div', 'stack'); body.append(tx, st);
    const bs = G.TABS.map((tb, j) => mkBtn(st, '', act(() => (s.sensor[j] ? G.toggleSensor(s, j) : G.buySensor(s, j)))));
    modalUpd = () => { tx.innerHTML = `Auto-buy the cheapest unit of a tab once per second, using at most 10% of ⚡.<br>Next sensor: <b>${fmt(G.sensorCost(s))} Silicon</b>`;
      G.TABS.forEach((tb, j) => { const v = G.tabUnlocked(s, j), own = s.sensor[j], b = bs[j]; b.style.display = v ? '' : 'none'; setCls(b, 'on', own && s.sensorOn[j]); b.set(`${tb.icon} ${tabName(tb)}: ${own ? (s.sensorOn[j] ? 'ON' : 'off') : 'buy'}`); setDis(b, !own && s.cur[G.SI].lt(G.sensorCost(s))); }); };
    sheet('📡 Sensors', body);
  } else if (name === 'skins') {
    const g = h('div', 'skins'); body.appendChild(g);
    SKIN_ORDER.forEach(id => { const K = SKINS[id], c = h('button', 'skin', `<img alt=""><span>${K.name}<small>${K.blurb}</small></span>`, { type: 'button' }); setSrc(c.firstChild, K.thumb); c.onclick = () => { applySkin(id); update(); g.querySelectorAll('.skin').forEach((e, j) => e.classList.toggle('on', SKIN_ORDER[j] === id)); }; c.classList.toggle('on', id === skinId); g.appendChild(c); });
    sheet('🎨 Skin', body);
  } else if (name === 'stats') {
    const st = h('div', 'stats'), tt = h('div', 'stats one'); body.append(st, h('h3', '', 'Per tab'), tt);
    modalUpd = () => { const units = s.units.flat().reduce((x, y) => x.add(y.floor()), G.D(0)), got = G.ACHIEVEMENTS.filter(o => s.ach && s.ach[o.id]).length;
      const rows = [['Time this run', clock(s.clock || 0)], ['⚡ this run', fmt(s.earned[G.ENERGY])], ['⚡/s', fmt(G.energyRate(s))], ['Units owned', fmt(units)], ['Tabs', `${G.TABS.filter((_, j) => G.tabUnlocked(s, j)).length}/${G.NT}`], ['Breakthroughs', s.research], ['Abilities used', s.abilitiesUsed || 0], ['Achievements', `${got}/${G.ACHIEVEMENTS.length}`], ['Singularities', s.prestiges || 0], ['All-time Legacy', fmt(s.legacyTotal)]];
      const f = r => r.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
      const h1 = f(rows), h2 = f(G.TABS.map((tb, j) => G.tabUnlocked(s, j) ? [`${tb.icon} ${tabName(tb)}`, `${fmt(s.earned[j])} · +${fmt(j ? G.resRate(s, j) : G.energyRate(s))}/s`] : [`🔒 ${tabName(tb)}`, '—']));
      if (st._h !== h1) { st._h = h1; st.innerHTML = h1; } if (tt._h !== h2) { tt._h = h2; tt.innerHTML = h2; } };
    sheet('📊 Stats', body);
  } else if (name === 'era') {
    const path = h('div', 'era'); body.appendChild(path);
    modalUpd = () => { const html = G.TABS.map((tb, j) => { const v = G.tabUnlocked(s, j), nx = G.nextTab(s) === j; return `<button type="button" class="node ${v ? 'open' : nx ? 'next' : ''} ${tab === j ? 'here' : ''}" data-j="${j}"><i><img alt="" data-p="${A1(SKINS[skinId].tabIcon ? SKINS[skinId].tabIcon(j) : SKINS[skinId].hero(j))}"></i><b>${v ? tabName(tb) : nx ? tabName(tb) : '???'}</b><small>${v ? `${fmt(s.cur[j])} · ${tb.units[bestTier(j)]}` : nx ? 'Needs ' + tabReqShort(j) : 'Locked'}</small></button>`; }).join('');
      if (path._h !== html) { path._h = html; path.innerHTML = html; path.querySelectorAll('img').forEach(im => setSrc(im, im.dataset.p)); } };
    path.onclick = e => { const b = e.target.closest('.node.open'); if (b) { closeModal(); setTab(+b.dataset.j); sfx.click('click'); } };
    sheet('🗺️ Eras', body);
  } else if (name === 'opts') {
    const st = h('div', 'stack'); body.appendChild(st);
    const snd = mkBtn(st, '', () => { sndB.onclick(); }), skn = mkBtn(st, '', () => openModal('skins')), exp = mkBtn(st, '', () => { const t = G.serialize(s); navigator.clipboard?.writeText(t).then(() => note('Save copied', 'Paste it into Import on any device'), () => prompt('Copy your save', t)); });
    const imp = mkBtn(st, '', () => { const t = prompt('Paste a save string'); if (!t) return; try { s = G.load(JSON.parse(t)); G.catchUp(s); setTab(0); save(); update(); closeModal(); note('Save loaded', 'Welcome back'); } catch { note('Import failed', 'That is not a valid save'); } });
    const wipe = mkBtn(st, 'danger', async () => { const k = await dialog('<h2>Wipe save?</h2><p>This deletes your progress on this device.</p>', [{ key: 'y', label: 'Wipe it', cls: 'danger' }, { key: 'n', label: 'Keep playing' }]); if (k === 'y') { s = G.newState(); setTab(0); save(); closeModal(); update(); } });
    exp.set('📋 Export save'); imp.set('📥 Import save'); wipe.set('Wipe save and start over');
    const tut = mkBtn(st, '', () => { localStorage.removeItem('dta-tut'); closeModal(); startTour(); }); tut.set('❓ Show the tour again');
    modalUpd = () => { snd.set(sndOn ? '🔊 Sound: on' : '🔇 Sound: off'); skn.set('🎨 Skin', SKINS[skinId].name); };
    sheet('⚙️ Options', body);
  } else if (name === 'menu') {
    const lt = h('p'), tree = h('div', 'stack'), scr = h('div', 'stack'), dev = h('p');
    for (const [lbl, nm] of [['📊 Stats', 'stats'], ['🗺️ Era map', 'era'], ['🏆 Achievements', 'ach'], ['⚙️ Options', 'opts']]) { const b = mkBtn(scr, '', () => openModal(nm)); b.set(lbl); }
    const treeAll = mkBtn(tree, 'gold', act(() => G.buyAllTree(s))), trB = G.TREE.map(n => mkBtn(tree, '', act(() => G.buyTree(s, n.id))));
    const pre = mkBtn(null, 'gold', async () => { const g = G.prestigeGain(s); if (g.gte(1)) { const k = await dialog(`<h2>♾️ Singularity</h2><p>Reset everything for <b>+${fmt(g)} Legacy</b>. All-time Legacy multiplies all production, permanently.</p>`, [{ key: 'go', label: 'Do it', cls: 'gold' }, { key: 'no', label: 'Not yet' }]); if (k === 'go') { const m0 = G.prestigeMult(s); G.prestige(s); track('prestige', { n: s.prestiges }); sfx.prestige(); reveal(g, m0, G.prestigeMult(s)); fx.burst(stage.clientWidth / 2, stage.clientHeight / 2, 'star', 60, ['#fff3c8', '#ffd36a', '#c9a0ff']); setTab(0); save(); closeModal(); update(); } } });
    const skinsB = mkBtn(null, '', () => openModal('skins')); skinsB.set('🎨 Change skin', SKINS[skinId].name);
    const reset = mkBtn(null, 'danger', async () => { const k = await dialog('<h2>Wipe save?</h2><p>This deletes your progress on this device.</p>', [{ key: 'y', label: 'Wipe it', cls: 'danger' }, { key: 'n', label: 'Keep playing' }]); if (k === 'y') { s = G.newState(); setTab(0); save(); closeModal(); update(); } });
    reset.set('Wipe save and start over');
    const wrap = (t, ...els) => { const d = h('div'); d.appendChild(h('h3', '', t)); els.forEach(e => d.appendChild(e)); return d; };
    const pst = h('div', 'stack'); pst.appendChild(pre);
    const sk = h('div', 'stack'); sk.appendChild(skinsB); const rs = h('div', 'stack'); rs.appendChild(reset);
    body.append(wrap('Look', sk), wrap('🌳 Legacy tree', lt, tree), wrap('♾️ Prestige', pst), wrap('Screens', scr), wrap('🗑️ Reset', rs), wrap('📺 Ads', dev));
    modalUpd = () => {
      lt.textContent = `Legacy: ${fmt(s.legacy || 0)} to spend (all-time ${fmt(s.legacyTotal)} = x${fmt(G.prestigeMult(s))} production)`;
      treeAll.set('⬆ Buy all affordable (cheapest first)'); setDis(treeAll, !G.TREE.some(n => G.treeLvl(s, n.id) < n.max && s.legacy.gte(G.treeCost(s, n.id))));
      G.TREE.forEach((n, j) => { const l = G.treeLvl(s, n.id), b = trB[j]; b.set(l >= n.max ? `✓ ${n.name} (max)` : `${n.name} L${l}/${n.max === Infinity ? '∞' : n.max} — ${fmt(G.treeCost(s, n.id))}`, n.desc); setDis(b, l >= n.max || s.legacy.lt(G.treeCost(s, n.id))); b.style.height = '48px'; });
      const pg = G.prestigeGain(s); pre.set(pg.gte(1) ? `♾️ Singularity: +${fmt(pg)} Legacy` : '♾️ Singularity', pg.gte(1) ? 'ready' : `needs more Intelligence (${fmt(G.D(s.earned[G.AI]))} this run; first at 10K)`); setDis(pre, pg.lt(1)); pre.style.height = '48px';
      dev.textContent = `Ad provider: ${Ads.provider}${DEV ? ' (dev: 5s ads)' : ''}. Options: ?ads=sim|off, ?skin=clay|atelier|world, ?dev=1, #reset. Mechanics: src/game.js (upstream).`; };
    sheet('☰ Settings', body);
  }
  modalUpd && modalUpd();
}

// sound toggle + skin button
sndB.onclick = () => { sndOn = sfx.toggle(); sndB.textContent = sndOn ? '🔊' : '🔇'; };
skinB.onclick = () => openModal('skins'); mapB.onclick = () => openModal('era'); statB.onclick = () => openModal('stats');

// ---------------- rewarded ads (same rules as classic; limits live in game.js) ----------------
const offered = new Set(); const offerOnce = pl => { if (!offered.has(pl)) { offered.add(pl); track('ad_offer', { pl }); } };
const adOk = () => Ads.isAvailable() && G.adReady(s);
async function watchAd(pl, reward) {
  if (!adOk() || !G.markAd(s)) return false; save();
  const { rewarded } = await simAdUI(pl);
  if (rewarded) reward(); update(); save(); return rewarded;
}
// The provider shows its own full-screen modal appended to <body>; keep it inside the 560px column on desktop.
function simAdUI(pl) { return Ads.showRewarded(pl); }
async function welcomeBack() {
  const o = s.offline; if (!o) return; const can = adOk(); if (can) track('ad_offer', { pl: 'offline' });
  const k = await dialog(`<h2>Welcome back!</h2><p>While you were away (${clock(o.sec)}) you produced <b>${fmt(o.gain)} ⚡</b>.</p>`,
    [{ key: 'collect', label: 'Collect', cls: 'gold' }, ...(can ? [{ key: 'ad', label: `📺 Watch ad: x3 (+${fmt(o.gain.mul(2))} ⚡)`, cls: 'ad' }] : [])]);
  if (!(k === 'ad' && await watchAd('offline', () => G.claimOffline(s, true)))) G.claimOffline(s, false);
  update(); save();
}
const scheduleDrone = () => setTimeout(spawnDrone, (DEV ? 10 + Math.random() * 10 : 180 + Math.random() * 120) * 1000);
function spawnDrone() {
  if (modal || document.querySelector('.modal-bg') || document.visibilityState !== 'visible') return scheduleDrone();
  const d = h('button', 'drone', '<span>⚡</span>', { type: 'button', title: 'Catch the energy drone!' }); d.style.top = (14 + Math.random() * 18) + 'vh';
  d.onclick = () => { d.remove(); droneChoice(); };
  d.addEventListener('animationend', e => { if (e.animationName === 'drone-fly') { d.remove(); scheduleDrone(); } }); root.appendChild(d);
}
async function droneChoice() {
  const can = adOk(); if (can) track('ad_offer', { pl: 'drone' }); const cd = Math.ceil(G.adCooldown(s) / 1000);
  const k = await dialog('<h2>⚡ Energy drone caught!</h2><p>Pick a boost for all production.</p>', [
    { key: 'ad', label: can ? '📺 Watch ad: x5 for 10 min' : `📺 Ad not ready${cd ? ` (${cd}s)` : ''}`, disabled: !can, cls: 'ad' }, { key: 'free', label: 'Free: x2 for 1 min', cls: 'gold' }]);
  if (k === 'ad') { if (!await watchAd('drone', () => G.droneReward(s, 'ad'))) G.droneReward(s, 'free'); } else if (k === 'free') G.droneReward(s, 'free');
  update(); save(); scheduleDrone();
}

// ---------------- the per-tick draw: only text / classes / transforms change, never geometry ----------------
const reqText = r => !G.reqKnown(s, r) ? '🔒 Locked' : r.tab != null ? `🔒 Needs the ${tabName(G.TABS[r.tab])} tab` : `🔒 Needs ${fmt(r.n)} ${G.TABS[r.i].units[r.k]} (${fmt(s.units[r.i][r.k].min(r.n).floor())}/${fmt(r.n)})`;
const tabReqShort = i => i === G.SPACE ? 'Research' : fmt(G.TAB_AT[i]) + '⚡/s';
const pctOf = (have, cost) => { have = G.D(have); cost = G.D(cost); return cost.gt(0) ? Math.min(100, 100 * have.div(cost).toNumber()) : 100; };
const waitOf = (have, cost, per) => { have = G.D(have); cost = G.D(cost); per = G.D(per); return have.gte(cost) ? '' : per.gt(0) ? ' · ' + clock(cost.sub(have).div(per).toNumber()) : ''; };
let lastBig = '';
function update() { try { updateInner(); } catch (e) { console.error(e); } }
function updateInner() {
  while (s.toasts && s.toasts.length) { const id = s.toasts.shift(), a = G.ACHIEVEMENTS.find(x => x.id === id); if (a) { note(`🏆 ${a.name}`, `${a.desc} · +2% all production`, 5000); sfx.unlock(); track('ach', { id }); } }
  for (let i = maxTab + 1; i < G.NT; i++) if (G.tabUnlocked(s, i)) { if (maxTab >= 0) { showBanner(`${tabName(G.TABS[i])} unlocked`, G.TABS[i].units[0] + ' arrive'); sfx.unlock(); fx.burst(stage.clientWidth / 2, stage.clientHeight * .5, 'star', 20, SKINS[skinId].dust[i]); tabB[i].classList.add('dot'); } maxTab = i; track('tab', { tab: i }); }
  if (!G.tabUnlocked(s, tab)) setTab(0);
  const eRate = G.energyRate(s), i = tab, t = G.TABS[i], K = SKINS[skinId];
  // HUD: ⚡ is what everything is bought with
  const big = fmt(s.cur[G.ENERGY]); const bg = hud.querySelector('.big'); if (big !== bg._t) { bg._t = big; bg.textContent = big; if (!RM && big.length !== lastBig.length) { bg.classList.remove('pop'); void bg.offsetWidth; bg.classList.add('pop'); } lastBig = big; }
  setText(hud.querySelector('.rate'), `+${fmt(eRate)}/s`);
  // tabs
  G.TABS.forEach((tb, j) => { const v = G.tabUnlocked(s, j), b = tabB[j], nx = G.nextTab(s) === j; setCls(b, 'locked', !v); setCls(b, 'next', nx); setCls(b, 'on', tab === j); if (tab === j) b.classList.remove('dot');
    setText(b.querySelector('b'), v ? fmt(s.cur[j]).replace(' ', '') : nx ? tabReqShort(j) : '🔒'); b.title = v ? `${tabName(tb)}: ${fmt(s.cur[j])}` : nx ? `${tabName(tb)} unlocks at ${tabReqShort(j)}` : 'Locked'; });
  // info strip
  const pv = G.tabUnlocked(s, G.COMP), dv = G.tabUnlocked(s, G.ORE), now = Date.now();
  setText(info.firstChild, i === G.ENERGY ? `⚡ production x${fmt(G.energyMult(s))}` : `${t.icon} ${t.cur} ${fmt(s.cur[i])} · +${fmt(G.resRate(s, i))}/s`);
  setText(info.lastChild, pv ? `🔋 ${Math.floor(s.power || 0)}/${G.powerCap(s)} +${G.powerRate(s).toFixed(2)}/s` : '');
  const dl = G.droneLeft(s); setText(droneBuff, dl > 0 ? `🛸 Drone x${s.droneMult} · ${clock(dl)}` : '');
  // dock r1
  modeB.forEach((b, j) => setCls(b, 'on', mode === ['1', '10', '100', 'max'][j]));
  const avail = Ads.isAvailable(), adCd = G.adCooldown(s, now), bl = G.adBoostLeft(s);
  adB.style.display = Ads.provider === 'off' ? 'none' : ''; adB.set('📺 x2', bl > 0 ? clock(bl) : adCd && avail ? Math.ceil(adCd / 1000) + 's' : '+4h'); setDis(adB, !avail || adCd > 0 || bl > G.AD_BOOST_CAP - 60); if (!adB.disabled) offerOnce('boost');
  trophyB.set('🏆', `${G.ACHIEVEMENTS.filter(a => s.ach && s.ach[a.id]).length}`); menuB.set('☰');
  // dock r2: this tab's energy upgrade + power / research / sensors + extras
  const r = G.resRate(s, i);
  if (i === G.ENERGY) {
    b2a.set('🏁 Milestones', `${G.MILESTONES.filter(m => G.msReached(s, m)).length}/${G.MILESTONES.length}`, 0); b2a.onclick = () => openModal('ms'); setDis(b2a, false);
    b2b.set('⚡ x' + fmt(G.energyMult(s)), 'all production', 0); setDis(b2b, true); b2b.onclick = null; b2c.set('📜', 'Boosting this tab', 0); b2c.style.display = 'none';
    setCls(b2c, 'hide', true);
  } else {
    setCls(b2c, 'hide', false); b2c.style.display = '';
    const ec = G.eupCost(s, i); b2a.set(`🔌 Boost #${s.eup[i] + 1}`, `⚡x2 · ${fmt(ec)}`, pctOf(s.cur[i], ec)); setDis(b2a, s.cur[i].lt(ec)); b2a.onclick = act(() => { if (G.buyEup(s, i)) sfx.buy(); else sfx.deny(); });
    const pw = POWER_OF[i];
    if (pw) { const P = G.POWERS[pw], l = G.powerLvl(s, pw), eff = { brick: () => `costs x${G.brickMult(s).toNumber().toFixed(2)}`, drill: () => `warp ${Math.round(G.drillSec(s) / 60)}m`, micro: () => `${Math.round(100 * G.luckyChance(s))}% lucky`, dc: () => `Power x${G.dcMult(s).toFixed(2)}` }[pw]();
      if (l >= P.max) { b2b.set(`${P.icon} ${P.name}`, `L${l} max`, 100); setDis(b2b, true); } else { const c = G.powerCost(s, pw); b2b.set(`${P.icon} ${P.name}`, `L${l}→${l + 1} · ${fmt(c)}`, pctOf(s.cur[i], c)); setDis(b2b, s.cur[i].lt(c)); } b2b.onclick = act(() => { if (G.buyPower(s, pw)) sfx.buy(); else sfx.deny(); }); b2b.title = P.desc; b2b.style.visibility = '';
      b2c.set('🏁 Milestones', `${G.MILESTONES.filter(m => G.msReached(s, m)).length}/${G.MILESTONES.length}`, 0); setDis(b2c, false); b2c.onclick = () => openModal('ms');
    } else if (i === G.SI) { b2b.set('📡 Sensors', `${G.sensorCount(s)} owned · next ${fmt(G.sensorCost(s))}`, pctOf(s.cur[i], G.sensorCost(s))); setDis(b2b, false); b2b.onclick = () => openModal('sensors'); b2b.style.visibility = '';
      b2c.set('🏁 Milestones', `${G.MILESTONES.filter(m => G.msReached(s, m)).length}/${G.MILESTONES.length}`, 0); setDis(b2c, false); b2c.onclick = () => openModal('ms');
    } else if (i === G.AI) { const rc = G.researchCost(s); b2b.set(`🔬 Research #${s.research + 1}`, `${fmt(rc)} Int.` + waitOf(s.cur[i], rc, r), pctOf(s.cur[i], rc)); setDis(b2b, s.cur[i].lt(rc)); b2b.onclick = act(() => { const b = G.research(s); if (b) { sfx.big(); fx.burst(stage.clientWidth / 2, stage.clientHeight * .5, 'paper', 24, ['#fff3c8', '#ffd9a0', '#ffffff']); note(`🔬 Breakthrough #${s.research}`, (s.history || [''])[0]); } else sfx.deny(); }); b2b.style.visibility = '';
      const fl = G.freeResearchLeft(s, now); const off = Ads.provider === 'off';
      if (off) { b2c.set('🏁 Milestones', `${G.MILESTONES.filter(m => G.msReached(s, m)).length}/${G.MILESTONES.length}`, 0); setDis(b2c, false); b2c.onclick = () => openModal('ms'); setCls(b2c, 'ad', false); }
      else { setCls(b2c, 'ad', true); b2c.set('📺 Free research', fl > 0 ? 'again in ' + clock(fl / 1000) : avail && adCd ? 'ad in ' + Math.ceil(adCd / 1000) + 's' : 'watch an ad', 0); setDis(b2c, fl > 0 || adCd > 0 || !avail); b2c.onclick = () => watchAd('research', () => G.freeResearch(s)); if (!b2c.disabled) offerOnce('research'); }
    } else { b2b.set('—', 'no power here', 0); setDis(b2b, true); b2b.style.visibility = 'hidden';
      b2c.set('🏁 Milestones', `${G.MILESTONES.filter(m => G.msReached(s, m)).length}/${G.MILESTONES.length}`, 0); setDis(b2c, false); b2c.onclick = () => openModal('ms'); }
    if (i !== G.AI) setCls(b2c, 'ad', false);
  }
  if (i === G.ENERGY) { b2b.style.visibility = ''; }
  // dock r3: abilities (Compute) + Steel Drill (Ore) — always reserved, locked until earned
  G.ABILITIES.forEach((a, j) => { const b = abB[j], left = G.buffLeft(s, a.id), cdl = G.cooldownLeft(s, a.id);
    b.title = a.desc; b.set((pv ? '' : '🔒 ') + a.name.split(' ')[0], !pv ? 'Compute' : left > 0 ? `on ${Math.ceil(left)}s` : cdl > 0 ? `${Math.ceil(cdl)}s` : `${a.cost}🔋`); setDis(b, !pv || (s.power || 0) < a.cost || cdl > 0); setCls(b, 'active', left > 0); });
  { const cdl = G.cooldownLeft(s, 'drill'), c = G.drillCost(s); drillB.title = 'Steel Drill: instantly simulate production for the current tab only';
    drillB.set(dv ? '🔩 Drill' : '🔒 Drill', !dv ? 'Ore' : cdl > 0 ? clock(cdl) : `${Math.round(G.drillSec(s) / 60)}m·${fmt(c)}`, dv && cdl <= 0 ? pctOf(s.cur[G.ORE], c) : 0); setDis(drillB, !dv || cdl > 0 || s.cur[G.ORE].lt(c)); }
  // pane rows
  const eHave = s.cur[G.ENERGY];
  t.units.forEach((u, k) => {
    const o = panes[i].rows[k], vis = G.unitVisible(s, i, k); if (o.r.style.display !== (vis ? '' : 'none')) o.r.style.display = vis ? '' : 'none'; if (!vis) return;
    const open = G.unitUnlocked(s, i, k); setCls(o.r, 'lock', !open);
    setText(o.nm, u); setText(o.cnt, open ? 'x' + fmt(G.D(s.units[i][k]).floor()) : '');
    const what = k === 0 ? (i === G.ENERGY ? '⚡' : t.cur) : t.units[k - 1];
    if (!open) { setText(o.ds, reqText(G.unitReq(i, k))); o.cyc.style.visibility = 'hidden'; o.b.set('Locked', '', 0); setDis(o.b, true); return; }
    o.cyc.style.visibility = '';
    const mult = G.unitMult(s, i, k), lvl = G.speedLevel(s, i, k), cyc = G.cycleTime(s, i, k), per = s.units[i][k].mul(mult), has = s.units[i][k].gt(0);
    setText(o.ds, `x${fmt(mult)}${lvl ? ` · ⏩x${fmt(G.Decimal.pow(2, lvl))}` : ''} · x2 at ${fmt(G.nextMilestone(s, i, k))}`);
    let w, tx; if (!has) { w = 0; tx = `${secs(cyc)} cycle`; } else if (cyc < 0.5) { w = 1; tx = `+${fmt(G.ratePerSec(s, i, k, mult))} ${what}/s`; } else { const p = s.prog[i][k] || 0; w = p; tx = `+${fmt(per)} ${what} in ${secs(cyc * (1 - p))}`; }
    setText(o.cyt, tx); if (o.cyi._w !== w) { o.cyi._w = w; o.cyi.style.transform = `scaleX(${w.toFixed(3)})`; }
    if (mode === 'max') { const n = G.maxAfford(s, i, k); if (n > 0) { o.b.set(`Buy max ${fmt(n)}`, `${fmt(G.costN(s, i, k, n))} ⚡`, 100); setDis(o.b, false); } else { const c = G.unitCost(s, i, k); o.b.set('Buy 1', `${fmt(c)} ⚡`, pctOf(eHave, c)); setDis(o.b, true); } }
    else { const n = +mode, c = G.costN(s, i, k, n), ok = eHave.gte(c); o.b.set(`Buy x${n}`, `${fmt(c)} ⚡`, pctOf(eHave, c)); setDis(o.b, !ok); }
  });
  heroSet(); tickerUpd(); if (modalUpd) modalUpd();
}
// QA aid: ?auto=1 plays by itself (buys, upgrades, abilities) so layout can be sampled while numbers churn. Calls only game.js functions.
function autoPlay() {
  for (let i = G.NT - 1; i >= 0; i--) if (G.tabUnlocked(s, i)) for (let k = G.TIERS - 1; k >= 0; k--) if (G.unitUnlocked(s, i, k)) { try { G.buy(s, i, k, Infinity); } catch {} }
  for (let i = 1; i < G.NT; i++) if (G.tabUnlocked(s, i)) { try { G.buyEup(s, i); } catch {} }
  for (const a of G.ABILITIES) try { G.useAbility(s, a.id); } catch {}
  try { if (G.tabUnlocked(s, G.AI)) G.research(s); } catch {}
}

// ---------------- loop ----------------
let last = performance.now(), acc = 0;
setInterval(() => { const n = performance.now(); try { G.tick(s, ((n - last) / 1000) * SPEED); } catch (e) { console.error(e); } last = n; if (AUTO && ++acc % 10 === 0) autoPlay(); update(); if (acc % 8 === 0) syncFolk(); }, 100);
setInterval(save, 5000); addEventListener('beforeunload', save);
window.__game = { G, Ads, autoPlay, get s() { return s; }, setTab, openModal, closeModal, get skin() { return skinId; }, applySkin, fx };
artURL('tex_paper.jpg').then(u => { if (u) list.style.backgroundImage = `linear-gradient(rgba(243,227,188,.93),rgba(226,201,150,.93)),url(${u})`; });
applySkin(skinId, true); applyView(true); update(); syncFolk();
for (const m of ['click', 'pointerdown']) hero.addEventListener(m, () => {}, { passive: true });
welcomeBack(); scheduleDrone();
if (!fresh && !s.offline && s.clock < 60 && s.units.flat().every(u => u.lt(1))) setTimeout(startTour, 700); else if (fresh) setTimeout(startTour, 700);
