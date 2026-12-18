import { illustratedUnit, showWorld } from './world.js?v=2';
import * as G from './game.js?v=58';
import * as Ads from './ads.js?v=54';
import { unitIcon, tabIcon, BOLT } from './icons.js?v=75';
const KEY = 'dirt-to-ai-v9', OLD_KEY = 'dirt-to-ai-v8';
const fresh = location.hash === '#reset';
// New economy = new save key. An old (Money/Land) save only donates achievements + Legacy + tree (G.migrate).
let s = G.newState();
if (!fresh) {
  const raw = localStorage.getItem(KEY), old = localStorage.getItem(OLD_KEY);
  try { s = raw ? G.load(JSON.parse(raw)) : old ? G.migrate(JSON.parse(old)) : G.newState(); }
  catch (e) { console.error(e); if (raw) localStorage.setItem(KEY + '-corrupt', raw); s = G.newState(); }
}
if (fresh) history.replaceState(null, '', location.pathname);
G.catchUp(s);
let tab = 0;
let mode = localStorage.getItem('dta-buymode') || '1'; // '1' | '10' | '100' | 'max'
// Buttons get redrawn 10x/s; if a redraw lands mid-click the browser drops the click.
// Only recover dropped mouse clicks. Touch browsers may deliver a delayed
// native click after pointerup, so a synthetic click would purchase twice.
{ let pressed = null, fired = false;
  document.addEventListener('pointerdown', e => { pressed = e.pointerType === 'mouse' ? e.target.closest('button') : null; fired = false; }, true);
  document.addEventListener('click', () => { fired = true; }, true);
  document.addEventListener('pointerup', e => { const b = pressed; pressed = null;
    if (!b || b.disabled) return; const r = b.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    setTimeout(() => { if (!fired) b.click(); }, 0); }, true); }
// ---- anonymous metrics: random player id, active-time heartbeats, milestones ----
let pid, sid;
import {studio} from './studio.js';
import {config} from './studio-config.js';
let report = () => {};
let optedIn = false;
if (config.enabled && ['fly','itch'].includes(config.channel)) {
  const opt = document.getElementById('studio-opt');
  const key = `metrics:${config.game}:${config.channel}`;
  opt.parentElement.hidden = false;
  opt.checked = localStorage.getItem(key) === 'yes';
  opt.onchange = () => { save(); localStorage.setItem(key,opt.checked?'yes':'no'); location.reload(); };
  optedIn = opt.checked;
  studio({...config,consent:optedIn}).then(send => {report = send;});
}
const track = (type, extra = {}) => {
  report(type, extra);
  if (optedIn && location.hostname === 'dirt-to-ai.fly.dev' && config.channel === 'fly') {
    try {
      if (!pid) { pid = localStorage.getItem('dta-pid') || crypto.randomUUID(); localStorage.setItem('dta-pid',pid); }
      sid ||= crypto.randomUUID();
      navigator.sendBeacon('/e', JSON.stringify({ pid, sid, type, ...extra }));
    } catch {}
  }
};
track('start');
Ads.setTracker(track);
if (Ads.provider === 'off') document.getElementById('devinfo').closest('details').style.display = 'none';
let lastInput = Date.now(); ['click', 'keydown', 'mousemove'].forEach(ev => addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true }));
// counts as active if the tab is visible and the player did something in the last 5 minutes
setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastInput < 300000) track('hb', { sec: 30 }); }, 30000);
let maxTab = -1;

// AdVenture Capitalist style: always 2 decimals + a word suffix, so numbers keep the same width.
// Suffixes run to 1e300 (NoNg); from 1e303 on it's mantissa + exponent (1.23e4512), forever.
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];
{ const U = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'], T = ['', 'Dc', 'Vg', 'Tg', 'Qag', 'Qig', 'Sxg', 'Spg', 'Ocg', 'Ng'];
  for (let m = 21; m < 100; m++) SUF.push(U[m % 10] + T[Math.floor(m / 10)]); } // m-illion = 1e(3m+3)
const fmt = x => {
  if (typeof x === 'number' && !isFinite(x)) return '∞';
  const n = G.D(x); if (!isFinite(n.mantissa) || !isFinite(n.exponent)) return '∞';
  const neg = n.lt(0) ? '-' : '', a = n.abs();
  if (a.lt(1000)) return neg + Math.floor(a.toNumber() + 1e-9).toString(); // whole numbers only under 1K
  if (a.exponent < 303) { const i = Math.floor(a.exponent / 3); return neg + (a.mantissa * 10 ** (a.exponent - 3 * i)).toFixed(2) + ' ' + SUF[i]; }
  let m = +a.mantissa.toFixed(2), e = a.exponent; if (m >= 10) { m /= 10; e++; }
  return neg + m.toFixed(2) + 'e' + e;
};
// Keep partial boosts visible without changing the whole-resource formatter.
const factor = x => G.D(x).lt(1000) ? String(+G.D(x).toNumber().toFixed(2)) : fmt(x);
const $ = id => document.getElementById(id);
const clock = t => (t > 359999 ? '>99h' : `${Math.floor(t / 3600) ? Math.floor(t / 3600) + ':' : ''}${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`);
const secs = t => (t >= 60 ? clock(t) : t.toFixed(t < 10 ? 2 : 1) + 's');
const tabName = t => (t.id === 'space' ? 'Space' : t.cur);
const ICON = G.TABS.map(t => t.icon);
function costBtn(btn, label, cost, have, perSec) {
  cost = G.D(cost); have = G.D(have); perSec = G.D(perSec);
  const ok = have.gte(cost), pct = cost.gt(0) ? Math.min(100, 100 * have.div(cost).toNumber()) : 100;
  const t = ok ? '' : perSec.gt(0) ? ' ' + clock(cost.sub(have).div(perSec).toNumber()) : '';
  // Keep the progress element in place so consecutive purchases can interpolate.
  if (!btn.lastElementChild?.classList.contains('pb')) {
    btn.innerHTML = '<span class="pb"><span></span><em></em></span>';
    btn.prepend(document.createTextNode(''));
  }
  btn.firstChild.data = ok ? label : "Can't buy: " + label;
  const bar = btn.lastElementChild;
  bar.firstChild.style.width = pct + '%';
  bar.lastChild.textContent = Math.floor(pct) + '%' + t;
  btn.disabled = !ok;
}
const save = () => { s.t = Date.now(); localStorage.setItem(KEY, G.serialize(s)); }; // Decimals -> strings
const act = f => () => { f(); render(); save(); };

const DEV = new URLSearchParams(location.search).get('dev') === '1';
if (DEV) setTimeout(() => { window.G = G; Object.defineProperty(window, 'S', { get: () => s }); window.R = render; }, 0); // dev console hooks
const el = (tag, props = {}, parent) => { const e = Object.assign(document.createElement(tag), props); if (parent) parent.appendChild(e); return e; };
const setHTML = (e, h) => { if (e._h !== h) { e._h = h; e.innerHTML = h; } };
function note(title, body) {
  const d = document.createElement('div'); d.className = 'toast';
  d.innerHTML = `<div class="tt">${title}</div><div class="td">${body}</div>`;
  $('toasts').appendChild(d); requestAnimationFrame(() => d.classList.add('in'));
  setTimeout(() => { d.classList.remove('in'); setTimeout(() => d.remove(), 500); }, 4000);
}
function drill() {
  const i = tab, cur = G.TABS[i].cur, b0 = s.cur[i], c = G.drillCost(s);
  if (G.cooldownLeft(s, 'drill') > 0) return note('🔩 Steel Drill', `Cooling down: ${clock(G.cooldownLeft(s, 'drill'))}`);
  if (s.cur[G.ORE].lt(c)) return note('🔩 Steel Drill', `Need ${fmt(c)} Ore`);
  if (!G.useDrill(s, i)) return note('🔩 Steel Drill', "Can't warp this tab");
  note(`🔩 Warped ${G.TABS[i].id === 'energy' ? 'Energy' : cur} ${Math.round(G.drillSec(s) / 60)} min`, `+${fmt(s.cur[i].sub(b0).max(0))} ${i === G.ENERGY ? '⚡' : cur}`);
}
// One live row per reward type, including rewards earned on adjacent ticks.
function rewardRow(kind, amount) {
  const host = $('toasts');
  const row = host.querySelector('.' + kind) || el('div', { className: 'toast ' + kind }, host);
  row.count = (row.count || 0) + amount;
  clearTimeout(row.expiry);
  row.expiry = setTimeout(() => row.remove(), 4000);
  requestAnimationFrame(() => row.classList.add('in'));
  return row;
}
function toast(a) {
  const row = rewardRow('achievement', 1);
  const details = row.count === 1
    ? `<div class="tt">🏆 Achievement unlocked</div><div class="tn">${a.name}</div><div class="td">${a.desc}</div>`
    : `<div class="tn">🏆 ${row.count} Achievements</div>`;
  row.innerHTML = details + `<div class="tb">+${2 * row.count}% all production</div>`;
}

// ---- header: ⚡ (jumps to Energy), tab bar, 📺 Boost, 🏆 achievements, ☰ settings ----
$('ebtn').onclick = () => { tab = G.ENERGY; render(); };
$('ebolt').innerHTML = BOLT;
G.TABS.forEach((t, i) => { el('button', { className: 'tab th-' + t.id, id: 'tab' + i, onclick: () => { if (G.tabUnlocked(s, i)) { tab = i; render(); } else if (G.canUnlock(s, i)) { const got = G.unlockTab(s, i); tab = i; save(); render(); if (got) revealCards(got, `${G.TABS[i].icon} ${G.TABS[i].cur} unlocked!`); } } }, $('tabs')); });
// popups: close with ✕, Escape or a click on the backdrop
const openModal = id => { $(id).hidden = false; render(); };
const closeModal = m => { m.hidden = true; };
for (const id of ['achmodal', 'setmodal', 'cardmodal']) { const m = $(id); m.querySelector('.modal-x').onclick = () => closeModal(m); m.addEventListener('click', e => { if (e.target === m) closeModal(m); }); }
addEventListener('keydown', e => { if (e.key === 'Escape') for (const m of document.querySelectorAll('#achmodal, #setmodal, #cardmodal')) closeModal(m); });
const achievementTiles = G.ACHIEVEMENTS.map(a => {
  const tile = el('div', { className: 'ach' }, $('achpanel'));
  const card = G.CARD[a.reward || (a.id === 'firekeeper' ? 'c0_0' : '')];
  if (card) el('img', { src: 'src/img/' + card.img, alt: '' }, tile);
  const title = el('b', {}, tile);
  el('small', { textContent: a.desc }, tile);
  if (!a.test.target) return { a, tile, title };
  const meter = el('progress', { max: a.test.target, value: 0 }, tile);
  meter.setAttribute('aria-label', a.name);
  return { a, tile, title, meter, count: el('small', { className: 'goal-count' }, tile) };
});
$('trophy').onclick = () => openModal('achmodal');
$('cardsbtn').onclick = () => { if (G.readyPulls(s)) { const got = G.openPulls(s); lastPull = s.pulls?.at(-1); save(); render(); revealCards(got); } else openModal('cardmodal'); };
// The game starts silent. Play one brief chord per pack, based on the highest rarity.
const tones = { common: 330, rare: 392, legendary: 494, epic: 587, mythic: 784 };
let audio, sounds = localStorage.getItem('dta-sounds') === 'on';
function showSoundSetting() {
  $('soundbtn').textContent = `Card sounds: ${sounds ? 'ON' : 'OFF'}`;
  $('soundbtn').setAttribute('aria-pressed', String(sounds));
}
$('soundbtn').onclick = () => {
  sounds = !sounds;
  localStorage.setItem('dta-sounds', sounds ? 'on' : 'off');
  showSoundSetting();
};
showSoundSetting();
function chime(got) {
  if (!sounds || !got.length || !window.AudioContext || document.hidden || fxLow()) return;
  try {
    audio ||= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const peak = Math.max(...got.map(g => tones[G.CARD[g.id].rarity]));
    for (const [i, hz] of [330, peak * 1.5].entries()) {
      const tone = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + i * .12;
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(.05, at + .01);
      gain.gain.exponentialRampToValueAtTime(.0001, at + .34);
      tone.connect(gain).connect(audio.destination);
      tone.start(at); tone.stop(at + .35);
    }
  } catch { /* Audio is optional in embedded browsers. */ }
}
// Show the cards together, merging copies only when a batch repeats an ID.
function revealCards(got, title) {
  if (!got.length && !title) return;
  hideTut();
  chime(got);
  const by = new Map(); for (const g of got) { const o = by.get(g.id); by.set(g.id, o ? { ...g, n: o.n + 1, up: o.up || g.up } : { ...g, n: 1 }); }
  const total = got.length; got = [...by.values()];
  const bg = el('div', { className: 'modal-bg reveal' }, document.body);
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="pull-title"><h2 id="pull-title">${title || `🃏 ${total} new card${total > 1 ? 's' : ''}!`}</h2><div class="flipgrid">${got.map((g, i) => `<div class="flip" style="--delay:${Math.min(i, 4) * 90}ms"><div class="front">${cardHtml(g.id, g.up ? ' up' : '')}${g.n > 1 ? `<span class="xn">×${g.n}</span>` : ''}${g.up ? `<p class="mult">${g.level === 1 && G.CARD[g.id].rarity === 'common' ? '⚙️ Now automated!' : `⬆ Level ${g.level}!`}</p>` : ''}</div></div>`).join('')}</div><button class="wide">Collect</button></div>`;
  const done = bg.querySelector('button');
  let resize;
  if (got.length > 1) {
    const grid = bg.querySelector('.flipgrid');
    const nav = el('div', {className:'deal-nav'});
    done.before(nav);
    const prev = el('button', {textContent:'‹'},nav);
    const count = el('output',{},nav);
    const next = el('button', {textContent:'›'},nav);
    const update = () => {
      const step = grid.children[1].offsetLeft - grid.children[0].offsetLeft;
      const index = Math.max(0,Math.min(got.length-1,Math.round(grid.scrollLeft / (step || 1))));
      count.textContent = (index+1)+' / '+got.length;
      for (const [button,n] of [[prev,index-1],[next,index+1]]) {
        button.disabled = !got[n];
        button.title = got[n] ? G.CARD[got[n].id].who : '';
        button.onclick = () => grid.scrollTo({left:n*step,behavior:fxLow()?'instant':'smooth'});
      }
    };
    grid.onscroll = update;
    resize = new ResizeObserver(update);
    resize.observe(grid);
    update();
  }
  const close = () => { resize?.disconnect(); bg.remove(); removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', esc);
  done.onclick = close;
  done.focus({ preventScroll: true });
  bg.onclick = e => { if (e.target === bg) close(); };
}
$('claimall').onclick = act(() => G.claimAllXP(s));
$('adpack').onclick = () => G.poolSize(s) && watchAd('pack', () => {
  const got = G.adPack(s);
  if (!got.length) return;
  lastPull = s.pulls?.at(-1);
  closeModal($('cardmodal'));
  revealCards(got);
});
const cardSubject = c => c.subject || (c.rarity === 'common' ? G.TABS[c.i].units[c.k] : `${G.TABS[c.i].cur} Logistics`);
const cardHtml = (id, extra = '') => { const c = G.CARD[id], L = G.cardLevel(s, id), n = (s.cards && s.cards[id]) || 0, g = c.rarity;
  const t = G.TABS[c.i], subject = cardSubject(c);
  return `<article class="gcard th-${t.id} ${c.rarity} g-${g}${extra}">
    <div class="frame"><img src="src/img/${c.img}" alt="" width="180" height="180"></div>
    <div class="card-meta"><span>${t.cur}</span><span>${g}</span></div>
    <b>${c.who}</b>${c.epithet ? `<small class="ep">${c.epithet}</small>` : ''}
    <strong class="card-subject">${subject}</strong><small class="ef">${c.desc}</small>
    ${c.flavor ? `<small class="flav">${c.flavor}</small>` : ''}<div class="card-progress"><span>Lv ${L}</span><span>${G.isMaxed(s, id) ? 'MAX' : `${n}/${G.copiesFor(L + 1)} copies`}</span></div>
  </article>`; };
// card index: every card, grouped by tab, with person -> unit and owned level
function cardIndex() {
  return G.TABS.map((t, i) => { const cs = G.CARDS.filter(c => c.i === i);
    return `<h4>${t.icon} ${t.cur}</h4><table class="cidx"><tr><th></th><th>Card</th><th>Effect</th><th>Owned</th></tr>${cs.map(c => { const L = G.cardLevel(s, c.id), n = s.cards[c.id] || 0;
      return `<tr class="${n ? 'own' : ''}"><td><img src="src/img/${c.img}" alt="" loading="lazy" width="36" height="36"></td><td>${c.who}<br><small class="ep">${c.rarity}</small></td><td>${c.desc}</td><td>${n ? `Lv${L} (${n})${c.rarity === 'common' ? ' · auto' : ''}` : '—'}</td></tr>`; }).join('')}</table>`; }).join(''); }
let lastPull, recentPull = null;
function pullToasts() {
  // History shifts at 200 entries, so length alone cannot identify new cards.
  const p = s.pulls || [], latest = p.at(-1);
  if (latest === lastPull) return;
  const fresh = p.slice(p.lastIndexOf(lastPull) + 1);
  lastPull = latest;
  if (!fresh.length) return;
  const row = rewardRow('ctoast', fresh.length);
  const c = G.CARD[latest.id];
  row.cards = (row.cards || []).concat(fresh).slice(-3);
  const portraits = row.cards.map(pull => {
    const card = G.CARD[pull.id];
    return `<img src="src/img/${card.img}" alt="${card.who}">`;
  }).join('');
  const label = row.count > 1 ? `<b>🃏 +${row.count} Cards</b>`
    : `<b>🃏 ${c.who}</b><br><small>${cardSubject(c)} · Lv${latest.level}${latest.up ? (latest.level === 1 && c.rarity === 'common' ? ' — now auto!' : ' ⬆') : ''}</small>`;
  row.innerHTML = `<div class="portraits">${portraits}</div><div>${label}</div>`;
}
$('menu').onclick = () => openModal('setmodal');

// ---- settings popup: Legacy tree, Singularity, stats, reset ----
$('prestige').onclick = () => {
  const g = G.prestigeGain(s);
  if (g.lt(1) || !confirm(`Reset this run for +${fmt(g)} Legacy? Keep cards, XP, unlocked tabs and sensors. Restart with one of each generator type you bought. They run automatically and faster.`)) return;
  G.claimAllXP(s);
  G.prestige(s);
  $('toasts').replaceChildren();
  track('prestige', { n: s.prestiges });
  closeModal($('setmodal'));
  setPowers(false);
  tab = 0;
  scrollTo(0, 0);
  save();
  render();
};
el('button', { id: 'treeall', className: 'wide', textContent: '⬆ Buy all affordable Legacy upgrades (cheapest first)', onclick: act(() => G.buyAllTree(s)) }, $('tree'));
for (const n of G.TREE) el('button', { id: 'tr_' + n.id, className: 'wide', onclick: act(() => G.buyTree(s, n.id)) }, $('tree'));
$('reset').onclick = () => { if (confirm('Wipe save?')) { $('toasts').replaceChildren(); s = G.newState(); tab = 0; tutDone = {}; tutSave(); save(); render(); } };

// ---- footer: the current tab's Energy upgrade + power, Power abilities, buy amount ----
const compact = matchMedia('(max-width:600px), (max-height:540px) and (orientation:landscape)');
function setPowers(open) {
  $('ftr').classList.toggle('powers-open',open);
  $('powerToggle').setAttribute('aria-expanded',String(open));
  $('powerToggle').textContent = open ? '⚡⌄' : '⚡⌃';
}
$('powerToggle').onclick = () => setPowers(!$('ftr').classList.contains('powers-open'));
compact.addEventListener('change', () => setPowers(false));
addEventListener('keydown', e => { if (e.key === 'Escape') setPowers(false); });

// The strip scrolls natively. Only a horizontal gesture on the game pane
// switches resources. Never invoke a locked tab's purchase handler.
const panes = $('panes');
let origin;
// A second finger can land outside the pane and must still cancel the swipe.
document.addEventListener('touchstart', e => {
  origin = compact.matches && e.touches.length === 1 && panes.contains(e.target)
    && !e.target.closest('input') ? e.touches[0] : null;
}, { capture:true, passive:true });
panes.addEventListener('touchcancel', () => { origin = null; });
panes.addEventListener('touchend', e => {
  const start = origin;
  origin = null;
  if (!start || e.touches.length || e.changedTouches.length !== 1) return;
  const dx = start.clientX - e.changedTouches[0].clientX;
  const dy = start.clientY - e.changedTouches[0].clientY;
  if (Math.abs(dx) < Math.max(54, Math.abs(dy)*1.8)) return;
  if (e.cancelable) e.preventDefault();
  const next = tab + Math.sign(dx);
  if (next >= 0 && next < G.NT && G.tabUnlocked(s,next)) {
    tab = next;
    render();
  }
}, { passive:false });
for (const a of G.ABILITIES) el('button', { id: 'ab_' + a.id, onclick: act(() => G.useAbility(s, a.id)) }, $('abilities'));
el('button', { id: 'drillgo', onclick: act(drill) }, $('abilities'));
for (const m of ['1', '10', '100', 'max']) el('button', { id: 'mode' + m, className: 'mode', textContent: m === 'max' ? 'Max' : 'x' + m,
  onclick: () => { mode = m; localStorage.setItem('dta-buymode', m); render(); } }, $('buymode'));
const POWER_OF = Object.fromEntries(Object.entries(G.POWERS).map(([id, p]) => [p.tab, id]));
G.TABS.forEach((t, i) => {
  const f = el('div', { id: 'fp' + i, className: 'fp' }, $('fpowers'));
  if (i === G.ENERGY) { el('p', { id: 'fhint', className: 'muted' }, f); return; }
  el('button', { id: 'eup' + i, onclick: act(() => G.buyEup(s, i)) }, f);
  const pid = POWER_OF[i];
  if (pid) el('button', { id: 'pw_' + pid, onclick: act(() => G.buyPower(s, pid)) }, f);
  if (i === G.SI) { const box = el('div', { id: 'sensors', className: 'sensors' }, f); el('div', { id: 'sensortxt' }, box);
    G.TABS.forEach((u, j) => el('button', { id: 'sn' + j, onclick: act(() => (s.sensor[j] ? G.toggleSensor(s, j) : G.buySensor(s, j))) }, box)); }
  if (i === G.AI) {
    el('button', { id: 'research', onclick: act(() => { const b = G.research(s); if (b) { note('🔬 ' + b.name, b.desc); pulse($('logbox'), 'tierup'); } }) }, f);
    el('button', { id: 'freeresearch', className: 'ad', onclick: () => watchAd('research', () => G.freeResearch(s)) }, f);
    el('div', { className: 'teaser', innerHTML: '🔒 🧬 <b>New Industries</b> (coming soon): Biotech, Space, Finance' }, f);
  }
});

const chapters = [
  ['The First Fire', 'From a single spark to a world on the grid.'],
  ['The Living Ground', 'Shape the terrain and uncover what lies beneath.'],
  ['The Age of Metal', 'Turn raw seams into the materials of industry.'],
  ['The Crystal Age', 'Refine the earth into the substrate of electronics.'],
  ['The Circuit Age', 'Etch more capability into less material.'],
  ['The Machine Room', 'Bring racks of computation online.'],
  ['The Learning Age', 'Make computation learn, reason, and discover.'],
  ['Beyond Earth', 'Build on a scale no single planet can contain.'],
];
// ---- panes: the current tab's unit cards ----
G.TABS.forEach((t, i) => {
  const pane = el('div', { id: 'pane' + i, className: 'pane th-' + t.id }, $('panes'));
  const goalBox = `<div class="goal" id="goal${i}"${i === G.ENERGY ? ' hidden' : ''}><b id="goalName${i}"></b><small></small><progress aria-labelledby="goalName${i}"></progress></div>`;
  const top = i === G.ENERGY ? `<p class="mult" id="emult"></p>${goalBox}<details id="msbox" class="card"><summary id="mssum"></summary><div class="msgrid" id="mslist"></div></details>` : goalBox;
  const log = i === G.AI ? `<details id="logbox" class="card"><summary id="logsum"></summary><ul id="log"></ul></details>` : '';
  pane.innerHTML = `<header class="era"><div><small>FROM DIRT TO AI <span> / </span> ERA ${String(i + 1).padStart(2, '0')}</small><h1>${chapters[i][0]}</h1><p>${chapters[i][1]}</p></div></header><p class="intro" id="intro${i}"></p>${top}<details class="bonus" id="bonus${i}" hidden><summary></summary><ul></ul></details>${log}<div class="units">` + t.units.map((u, k) => `
    <div class="row unit" id="c${i}_${k}">
      <div class="ico" id="r${i}_${k}"><span class="ie">${illustratedUnit(i, k) ?? unitIcon(i, k)}</span><span id="n${i}_${k}" class="cnt"></span></div>
      <div class="mid"><div class="top"><span id="h${i}_${k}" class="nm">${u}</span><small id="d${i}_${k}" class="sp"></small></div>
        <div class="cyc" id="cy${i}_${k}"><span id="cyf${i}_${k}"></span><em id="cyt${i}_${k}"></em></div>
        <div class="bot"><button id="b${i}_${k}" class="buy"></button><small class="mult" id="m${i}_${k}"></small></div>
        <span class="custom"><input id="q${i}_${k}" type="number" min="1" placeholder="qty"><button id="bq${i}_${k}">Buy qty</button></span></div></div>`).join('') + '</div>';
  t.units.forEach((u, k) => {
    $(`b${i}_${k}`).onclick = act(() => { if (G.buy(s, i, k, mode === 'max' ? Infinity : +mode) > 0) { pulse($(`b${i}_${k}`), 'pop'); pulse($(`r${i}_${k}`), 'pop'); } });
    $(`r${i}_${k}`).onclick = act(() => { if (G.pendingXP(s, i, k) ? G.claimXP(s, i, k) : G.startCycle(s, i, k)) pulse($(`r${i}_${k}`), 'pop'); });
    $(`cy${i}_${k}`).onclick = act(() => { if (G.startCycle(s, i, k)) pulse($(`r${i}_${k}`), 'pop'); });
    $(`bq${i}_${k}`).onclick = act(() => { const n = Math.floor(+$(`q${i}_${k}`).value); if (n > 0) G.buy(s, i, k, n); });
    $(`q${i}_${k}`).onkeydown = e => { if (e.key === 'Enter') $(`bq${i}_${k}`).click(); };
  });
});
// remember which panels are collapsed
for (const id of ['logbox', 'msbox']) { const d = document.getElementById(id), k = 'dta-open-' + id; if (localStorage.getItem(k) != null) d.open = localStorage.getItem(k) === '1'; d.addEventListener('toggle', () => localStorage.setItem(k, d.open ? '1' : '0')); }

const reqText = r => !G.reqKnown(s, r) ? '🔒 Locked' : r.tab != null ? `🔒 Needs the ${tabName(G.TABS[r.tab])} tab` : `🔒 Needs ${fmt(r.n)} ${G.TABS[r.i].units[r.k]} (${fmt(s.units[r.i][r.k].min(r.n).floor())}/${fmt(r.n)})`;
const tabReq = i => i === G.SPACE ? 'AI research: Space Travel, or 1M Intelligence' : `🃏 unlock pack: ${fmt(G.unlockCost(s, i))} ⚡ (click the tab)`;
const tabReqShort = i => i === G.SPACE ? '🔬 Space Travel' : `🃏 ${fmt(G.unlockCost(s, i))} ⚡`;

// ---- graphics: per-tab theme, floaters, pulses, reduced effects ----
let shownTab = -1, floaters = 0, msGot = null, lastGoal = null;
const clearFloaters = () => { for (const f of document.querySelectorAll('.fl')) f.remove(); floaters = 0; };
const FX_KEY = 'dta-fx', sysReduce = matchMedia('(prefers-reduced-motion: reduce)');
const fxLow = () => { const v = localStorage.getItem(FX_KEY); return v ? v === 'low' : sysReduce.matches; };
function applyFx() { const on = fxLow(); document.body.classList.toggle('fx-low', on); if (on) clearFloaters(); $('fxbtn').textContent = `Reduced effects: ${on ? 'ON' : 'OFF'}`; $('fxbtn').classList.toggle('on', on); }
$('fxbtn').onclick = () => { localStorage.setItem(FX_KEY, fxLow() ? 'full' : 'low'); applyFx(); };
if (sysReduce.addEventListener) sysReduce.addEventListener('change', applyFx);
applyFx();
// restart a one-shot CSS animation class
const pulse = (e, cls) => { if (!e) return; e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
const FX = {}; // per visible unit: last cycle progress, tier, last rate floater
function themeTo(i) {
  if (i === shownTab) return;
  const first = shownTab < 0, id = G.TABS[i].id; shownTab = i;
  for (const t of G.TABS) document.body.classList.remove('th-' + t.id);
  document.body.classList.add('th-' + id);
  for (const key in FX) delete FX[key];
  lastGoal = null;
  document.querySelector('.goal .earned')?.remove();
  clearFloaters(); // a hidden pane never fires animationend, so its floaters would leak
  if (!first) {
    if (compact.matches) {
      setPowers(false);
      scrollTo(0,0);
    }
    const strip = $('tabs'), active = $('tab'+i);
    strip.scrollLeft += active.getBoundingClientRect().left - strip.getBoundingClientRect().left - (strip.clientWidth-active.offsetWidth)/2;
  }
  if (!first && !fxLow()) pulse($('pane' + i), 'enter');
}
function floater(row, text, critical = false) {
  if (floaters >= 14 || fxLow() || document.hidden) return;
  const icon = row.querySelector('.ico');
  const prior = icon.querySelector('.fl');
  if (prior && !critical) return;
  if (prior) { prior.remove(); floaters--; }
  floaters++;
  const f = el('span', { className: critical ? 'fl critical' : 'fl', textContent: text }, icon);
  f.addEventListener('animationend', () => { f.remove(); floaters--; }, { once: true });
}
function render() { try { renderInner(); tutorial(); } catch (e) { console.error(e); } }
// ---- first-play helper: one tip at a time, pointing at the thing to do, shown when it first matters ----
const TUT_KEY = 'dta-tutorial';
let tutDone = (() => { try { return JSON.parse(localStorage.getItem(TUT_KEY)) || {}; } catch { return {}; } })();
const tutSave = () => localStorage.setItem(TUT_KEY, JSON.stringify(tutDone));
const anyCard = () => Object.keys(s.cards || {}).length > 0;
const firstClaim = () => document.querySelector('.pane:not([hidden]) .ico.claim') || document.querySelector('.ico.claim');
const TUTORIAL = [
  { id: 'buy', tab: 0, sel: () => $('b0_0'), when: () => s.units[0][0].lt(1), done: () => s.units[0][0].gte(1),
    text: '🔥 Welcome! Everything runs on ⚡ Energy. <b>Buy your first Campfire.</b>' },
  { id: 'tap', tab: 0, sel: () => $('cy0_0'), when: () => s.units[0][0].gte(1) && !G.isAuto(s, 0, 0), done: () => s.earned[0].gte(3) || G.isAuto(s, 0, 0),
    text: '👆 Units only work when you tap them, until you own their card. <b>Tap the bar</b> to run one cycle and make ⚡.' },
  { id: 'tier', sel: firstClaim, when: () => G.totalPending(s) > 0, done: () => (s.xp || 0) > 0 || (s.pullsTotal || 0) > 0,
    text: '⭐ The ring around a unit fills as you own more (25, 50, 100…). <b>Gold ring = a new tier: tap the orb to claim XP.</b>' },
  { id: 'pull', sel: () => $('cardsbtn'), when: () => G.readyPulls(s) > 0, done: () => (s.pullsTotal || 0) > 0,
    text: '🃏 Enough XP for a card pull! <b>Click here to open your pack.</b>' },
  { id: 'cards', sel: () => $('cardsbtn'), when: () => anyCard(), ack: true,
    text: '⚙️ <b>Common cards automate units.</b> Each level doubles their speed. Tap 🃏 to explore card effects and set bonuses.' },
  { id: 'tab', sel: () => $('tab' + G.nextTab(s)), when: () => G.nextTab(s) > 0 && G.nextTab(s) < G.SPACE && G.canUnlock(s, G.nextTab(s)), done: () => s.tabSeen[1],
    text: '🔓 You can afford a new resource! <b>Click the glowing tab</b> to unlock it (it comes with a card).' },
  { id: 'chain', sel: () => $('tab2'), when: () => s.tabSeen[2], ack: true,
    text: '⛓️ Resources chain: each Ore eats 2 Dirt, each Silicon eats 2 Ore, and so on. Keep the tab below stocked or output gets capped. Rare 🚚 logistics cards cut that cost.' },
  { id: 'eup', tab: 1, sel: () => $('eup1').offsetParent ? $('eup1') : $('powerToggle'), when: () => s.tabSeen[1] && s.cur[1].gte(G.eupCost(s, 1)), done: () => s.eup[1] > 0,
    text: '🔌 Spend a resource on an <b>Energy upgrade</b>: ⚡ x2. Each one costs a lot more than the last.' },
  { id: 'ceiling', sel: () => $('erate'), when: () => G.capped(s), ack: true,
    text: 'After a certain point, growth may start to feel slower. That is a good chance to prestige!' },
  { id: 'prestige', sel: () => $('menu'), when: () => G.prestigeGain(s).gte(1), ack: true,
    text: '♾️ <b>Singularity</b> (in ☰) resets this run for Legacy, a permanent production boost. Your cards and XP stay. Each run gets further.' },
];
let tutEl = null, tutTarget = null;
function tutorial() {
  if (document.querySelector('.modal-bg:not([hidden])') || tutDone.__skip) return hideTut();
  for (const t of TUTORIAL) if (!tutDone[t.id] && t.done && t.done()) { tutDone[t.id] = 1; tutSave(); }
  const step = TUTORIAL.find(t => !tutDone[t.id] && t.when());
  if (!step || (step.tab != null && tab !== step.tab)) return hideTut();
  const target = step.sel(); if (!target || !target.offsetParent) return hideTut();
  if (!tutEl) tutEl = el('div', { className: 'tut' }, document.body);
  if (tutEl.dataset.id !== step.id) {
    tutEl.dataset.id = step.id;
    tutEl.innerHTML = `<div class="tut-arrow"></div><p>${step.text}</p><div class="tut-btns">${step.ack ? '<button class="tut-ok">Got it</button>' : ''}<button class="tut-skip off">Skip tutorial</button></div>`;
    tutEl.querySelector('.tut-skip').onclick = () => { tutDone.__skip = 1; tutSave(); hideTut(); };
    const ok = tutEl.querySelector('.tut-ok'); if (ok) ok.onclick = () => { tutDone[step.id] = 1; tutSave(); render(); };
  }
  if (tutTarget !== target) { if (tutTarget) tutTarget.classList.remove('tut-hl'); tutTarget = target; target.classList.add('tut-hl'); }
  const r = target.getBoundingClientRect(), w = Math.min(340, innerWidth - 20);
  let bounds = r, below = r.top < innerHeight * 0.55;
  if (compact.matches) {
    const header = $('hdr').getBoundingClientRect(), footer = $('ftr').getBoundingClientRect();
    const inPane = panes.contains(target);
    const anchor = inPane ? target.closest('.row') || target : target;
    bounds = anchor.getBoundingClientRect();
    const top = inPane ? header.bottom : 0, bottom = inPane ? footer.top : innerHeight;
    tutEl.style.width = w+'px';
    const height = tutEl.offsetHeight + 16;
    const aboveFits = bounds.top - top >= height;
    below = bottom - bounds.bottom >= height && (inPane || !aboveFits);
    const clipped = r.left < 0 || r.right > innerWidth || r.top < top || r.bottom > bottom;
    tutEl.style.visibility = clipped || (!aboveFits && !below) ? 'hidden' : '';
    if (tutEl.style.visibility) return;
  } else tutEl.style.visibility = '';
  const left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2));
  Object.assign(tutEl.style, { width: w + 'px', left: left + 'px', top: below ? (bounds.bottom + 14) + 'px' : '', bottom: below ? '' : (innerHeight - bounds.top + 14) + 'px' });
  tutEl.classList.toggle('up', !below);
  tutEl.querySelector('.tut-arrow').style.left = Math.max(12, Math.min(w - 24, r.left + r.width / 2 - left - 8)) + 'px';
}
function hideTut() { if (tutEl) { tutEl.remove(); tutEl = null; } if (tutTarget) { tutTarget.classList.remove('tut-hl'); tutTarget = null; } }
// The economy still settles at 10 Hz. Paint only visible, running bars between
// ticks. A manual cycle fills once, while automated cycles wrap without rewinding.
const movingBars = [];
let frame = null;
function animateBars() {
  frame = null;
  if (!movingBars.length || document.hidden || Ads.isBusy()) return;
  const elapsed = (performance.now() - last) / 1000;
  for (const {fill, progress, seconds, auto} of movingBars) {
    const phase = progress + elapsed / seconds;
    fill.style.transform = `scaleX(${auto ? phase % 1 : Math.min(1, phase)})`;
  }
  frame = requestAnimationFrame(animateBars);
}
// A single tap earns one payout. Only automated units sustain a rate.
function passiveRate(i) {
  if (!G.isAuto(s,i,0) || G.isStarved(s,i)) return G.D(0);
  return i === G.ENERGY ? G.energyRate(s) : G.resRate(s,i);
}
function showGoal(i) {
  const goals = G.MILESTONES.filter(m => m.i === i);
  const next = goals.find(m => !G.msReached(s,m));
  const m = next || goals.at(-1);
  const box = $('goal'+i), bar = box.querySelector('progress');
  const have = s.earned[i].min(m.at);
  box.firstChild.textContent = (have.gte(m.at) ? '✓ ' : '🏁 ') + m.name + ' · ' + m.desc;
  box.querySelector('small').textContent = fmt(have) + ' / ' + fmt(m.at);
  bar.max = m.at;
  bar.value = have.toNumber();
  // Keep the new target in place underneath, so the controls never move for a receipt.
  if (next !== lastGoal) {
    box.querySelector('.earned')?.remove();
    if (lastGoal && next && next.at > lastGoal.at) {
      const won = goals[goals.indexOf(next)-1];
      const badge = el('span',{ className:'earned', role:'status', textContent:'✓ ' + won.name + ' · ' + won.desc },box);
      setTimeout(() => badge.remove(), 2000);
    }
    lastGoal = next;
  }
}
// Every milestone boosts Energy, so Energy points at the closest one among unlocked resources.
function showEnergyGoal() {
  const box = $('goal0'), bar = box.querySelector('progress');
  const open = G.MILESTONES.filter(m => G.tabUnlocked(s, m.i) && !G.msReached(s, m));
  box.hidden = !open.length;
  if (!open.length) return;
  const m = open.reduce((a, b) => s.earned[b.i].div(b.at).gt(s.earned[a.i].div(a.at)) ? b : a);
  box.firstChild.textContent = '🏁 ' + m.name + ' · ' + m.desc;
  box.querySelector('small').textContent = `${fmt(s.earned[m.i])} / ${fmt(m.at)} ${G.TABS[m.i].cur}`;
  bar.max = m.at;
  bar.value = s.earned[m.i].toNumber();
}
function showLines(list, lines) {
  if (list.childElementCount !== lines.length || lines.some((line,j) => list.children[j].textContent !== line)) {
    list.replaceChildren(...lines.map(textContent => el('li',{textContent})));
  }
}
function showBreakthroughs(i) {
  const mine = G.breakthroughsFor(s,i), box = $('bonus'+i);
  box.hidden = !mine.length;
  if (!mine.length) { box.open = false; return; }
  box.firstChild.textContent = `⚡ ${mine.length} breakthrough${mine.length > 1 ? 's' : ''} boosting this tab`;
  if (!box.open) return;
  const lines = mine.slice(-8).reverse().map(b => `#${b.n}: ${b.text}`);
  showLines(box.lastChild, lines);
}
function renderInner() {
  movingBars.length = 0;
  while (s.toasts && s.toasts.length) { const id = s.toasts.shift(); const a = G.ACHIEVEMENTS.find(x => x.id === id); if (a) { toast(a); track('ach', { id }); } }
  for (let i = maxTab + 1; i < G.NT; i++) if (G.tabUnlocked(s, i)) { maxTab = i; track('tab', { tab: i }); }
  if (!G.tabUnlocked(s, tab)) tab = 0;
  const eRate = passiveRate(G.ENERGY), i = tab, t = G.TABS[i];
  themeTo(i);
  // ---- header ----
  $('eamt').textContent = fmt(s.cur[G.ENERGY]); $('erate').textContent = `+${fmt(eRate)}/s`;
  $('ebtn').classList.toggle('on', tab === G.ENERGY);
  const next = G.nextTab(s);
  G.TABS.forEach((tb, j) => {
    const v = G.tabUnlocked(s, j), b = $('tab' + j); b.classList.toggle('canbuy', !v && G.canUnlock(s, j));
    b.classList.toggle('locked', !v); b.classList.toggle('on', tab === j);
    const nx = next === j;
    if (nx) {
      const paid = j === G.SPACE ? s.earned[G.AI].div(G.SPACE_INTEL) : s.cur[G.ENERGY].div(G.unlockCost(s,j));
      b.style.setProperty('--paid', paid.min(1).mul(100).toNumber() + '%');
    } else b.style.removeProperty('--paid');
    b.title = v ? `${tabName(tb)}: ${fmt(s.cur[j])}` : nx ? `🔒 ${tabName(tb)} unlocks at ${tabReq(j)}` : '🔒 Locked';
    setHTML(b, v ? `<span class="ti">${tabIcon(j)}</span><span class="tn">${tabName(tb)}</span><b>${fmt(s.cur[j])}</b>` : nx ? `<span class="ti">🔒</span><span class="tn">${tabName(tb)}</span><b class="req">${tabReqShort(j)}</b>` : `<span class="ti">🔒</span><span class="tn">???</span><b class="req">Locked</b>`);
    $('pane' + j).style.display = tab === j ? '' : 'none';
    $('fp' + j).style.display = tab === j ? '' : 'none';
  });
  // rewarded ads: 📺 Boost button + active drone buff
  const now = Date.now(), avail = Ads.isAvailable(), adCd = G.adCooldown(s, now), bl = G.adBoostLeft(s), dl = G.droneLeft(s);
  const ab = $('adboost'); ab.style.display = Ads.provider === 'off' ? 'none' : '';
  ab.innerHTML = `📺 Watch ad · 2×` + (bl > 0 ? ` <small>${clock(bl)}</small>` : ' <small>+4h</small>') + (avail && adCd ? ` <small>· ${Math.ceil(adCd / 1000)}s</small>` : '');
  ab.title = 'Watch ad · 2× production for 4h';
  if (!avail) ab.textContent = adStatus();
  ab.disabled = !avail || adCd > 0 || bl > G.AD_BOOST_CAP - 60;
  if (!ab.disabled) offerOnce('boost');
  $('dronebuff').textContent = dl > 0 ? `🛸 Drone x${s.droneMult} production · ${clock(dl)}` : '';
  const achGot = G.ACHIEVEMENTS.filter(a => s.ach && s.ach[a.id]).length;
  $('achn').textContent = `${achGot}/${G.ACHIEVEMENTS.length}`;

  // ---- footer: abilities (Compute) + Steel Drill warp (Ore) ----
  const pv = G.tabUnlocked(s, G.COMP), dv = G.tabUnlocked(s, G.ORE);
  $('fab').style.display = pv || dv ? '' : 'none';
  $('powertxt').style.display = pv ? '' : 'none';
  $('powertxt').innerHTML = `🔋 <b>${Math.floor(s.power || 0)}/${G.powerCap(s)}</b> <small class="muted">+${G.powerRate(s).toFixed(2)}/s</small>`;
  for (const a of G.ABILITIES) { const b = $('ab_' + a.id), left = G.buffLeft(s, a.id), cdl = G.cooldownLeft(s, a.id);
    b.style.display = pv ? '' : 'none'; b.title = a.desc;
    setHTML(b, `${a.name} (${a.cost}🔋)<br><small>${left > 0 ? `active ${Math.ceil(left)}s` : cdl > 0 ? `cooldown ${Math.ceil(cdl)}s` : 'ready'}</small>`);
    b.disabled = (s.power || 0) < a.cost || cdl > 0; b.classList.toggle('active', left > 0); }
  { const b = $('drillgo'), cdl = G.cooldownLeft(s, 'drill'), c = G.drillCost(s); b.style.display = dv ? '' : 'none';
    b.title = 'Steel Drill: instantly simulate production for the current tab only (10 min cooldown)';
    setHTML(b, `🔩 Steel Drill: warp ${tabName(t)} ${Math.round(G.drillSec(s) / 60)} min<br><small>${cdl > 0 ? `cooldown ${clock(cdl)}` : `${fmt(c)} Ore`}</small>`);
    b.disabled = cdl > 0 || s.cur[G.ORE].lt(c); }
  for (const m of ['1', '10', '100', 'max']) $('mode' + m).classList.toggle('on', mode === m);

  // ---- footer: this tab's Energy upgrade + power ----
  if (i === G.ENERGY) $('fhint').textContent = `⚡ production x${factor(G.energyMult(s))}. Every resource tab has its own power down here: Card pull, Steel Drill, Sensors, Microcontrollers, Data Centers.`;
  else {
    const r = passiveRate(i);
    costBtn($('eup' + i), `🔌 Energy upgrade #${s.eup[i] + 1}: ⚡ x2 — ${fmt(G.eupCost(s, i))} ${t.cur}`, G.eupCost(s, i), s.cur[i], r);
    const pid = POWER_OF[i];
    if (pid) { const P = G.POWERS[pid], l = G.powerLvl(s, pid), b = $('pw_' + pid), eff = {
        brick: () => `${G.powerLvl(s, 'brick')} pulled`, drill: () => `warp ${Math.round(G.drillSec(s) / 60)} min`,
        micro: () => `${Math.round(100 * G.luckyChance(s))}% lucky → output x${G.luckyMult(s).toNumber().toFixed(2)}`, dc: () => `Power x${G.dcMult(s).toFixed(2)}` }[pid]();
      b.title = P.desc;
      if (l >= P.max) { b.innerHTML = `${P.icon} ${P.name} L${l} (max): ${eff}`; b.disabled = true; }
      else costBtn(b, `${P.icon} ${P.name} L${l} (${eff}) → L${l + 1}: ${fmt(G.powerCost(s, pid))} ${t.cur}`, G.powerCost(s, pid), s.cur[i], r); }
    if (i === G.SI) {
      $('sensortxt').innerHTML = `📡 <b>Sensors</b>: auto-buy the cheapest unit of a tab once per second, using at most 10% of ⚡. Next sensor: <b>${fmt(G.sensorCost(s))} Silicon</b>`;
      G.TABS.forEach((tb, j) => { const b = $('sn' + j), v = G.tabUnlocked(s, j), own = s.sensor[j];
        b.style.display = v ? '' : 'none'; b.classList.toggle('active', own && s.sensorOn[j]);
        b.textContent = `${tb.icon} ${tabName(tb)}: ${own ? (s.sensorOn[j] ? 'ON' : 'off') : 'buy'}`;
        b.disabled = !own && s.cur[G.SI].lt(G.sensorCost(s)); });
    }
    if (i === G.AI) {
      costBtn($('research'), `🔬 AI Research → breakthrough #${s.research + 1}: ${fmt(G.researchCost(s))} Intelligence`, G.researchCost(s), s.cur[i], r);
      const fl = G.freeResearchLeft(s, now), fb = $('freeresearch'); fb.style.display = Ads.provider === 'off' ? 'none' : '';
      fb.textContent = fl > 0 ? `📺 Free research again in ${clock(fl / 1000)}` : avail && adCd ? `📺 Free research (watch ad) · next ad in ${Math.ceil(adCd / 1000)}s` : '📺 Free research (watch ad)';
      fb.disabled = fl > 0 || adCd > 0 || !avail;
      if (!fb.disabled) offerOnce('research');
    }
  }

  // ---- popups (only drawn while open) ----
  pullToasts();
  const tp = G.xpReward(s, G.totalPending(s)); $('claimall').hidden = !tp; $('claimall').textContent = `⭐ Claim ${tp} XP`;
  $('adpack').style.display = Ads.provider === 'off' ? 'none' : '';
  const pack = $('adpack');
  if (!$('cardmodal').hidden && Ads.provider !== 'off') {
    pack.disabled = !adOk() || !G.poolSize(s);
    pack.textContent = !G.poolSize(s) ? 'Every card in reach is maxed' : adStatus() || '📺 Watch ad for a card pack';
    if (!pack.disabled) offerOnce('pack');
  }
  const double = $('double-ad');
  if (double) {
    double.disabled = !adOk();
    double.textContent = adStatus() || '📺 Watch ad to double';
    if (!double.disabled) offerOnce('offline');
  }
  const rp = G.readyPulls(s), xpf = Math.min(1, (s.xp || 0) / G.pullCost(s));
  $('xpn').textContent = rp ? `${rp} pack${rp > 1 ? 's' : ''} ready!` : `${Math.floor(s.xp || 0)}/${G.pullCost(s)} XP`;
  $('cardsbtn').classList.toggle('ready', rp > 0); $('cardsbtn').style.setProperty('--xp', (100 * xpf).toFixed(1) + '%');
  if (!$('cardmodal').hidden) {
    const remaining = G.packsUntilLegendary(s);
    $('packgoal').hidden = remaining == null;
    if (remaining != null) $('packgoal').textContent = remaining === 1 ? 'Legendary or Mythic guaranteed next pack' : `Legendary or Mythic within ${remaining} packs`;
    const key = JSON.stringify(s.cards);
    if ($('collection').dataset.k !== key) {
      $('collection').dataset.k = key;
      $('cardindex').innerHTML = cardIndex();
      $('collection').innerHTML = G.CARDS.filter(c => s.cards[c.id]).map(c => cardHtml(c.id)).join('');
      $('cardsets').innerHTML = G.cardSets(s).map(set =>
        `<div class="${set.owned === set.total ? 'complete' : ''}"><b>${set.name} · ${set.owned}/${set.total}</b> ${set.desc}</div>`).join('');
    }
    if (recentPull !== s.pulls?.at(-1)) { recentPull = s.pulls?.at(-1); $('packres').innerHTML = (s.pulls || []).slice(-12).reverse().map(g => cardHtml(g.id, g.up ? ' up' : '')).join('') || '<p class="muted">No pulls yet this session.</p>'; }
    $('colsum').textContent = `Collection ${Object.keys(s.cards).length}/${G.CARDS.length} · XP ${Math.floor(s.xp || 0)}/${G.pullCost(s)} to next pull · ${s.pullsTotal || 0} pulls so far`;
  }
  if (!$('achmodal').hidden) {
    $('achsum').textContent = `🏆 Achievements ${achGot}/${G.ACHIEVEMENTS.length} (x${G.achMult(s).toNumber().toFixed(2)} all production)`;
    for (const { a, tile, title, meter, count } of achievementTiles) {
      const got = !!s.ach?.[a.id];
      tile.classList.toggle('got', got);
      title.textContent = (got ? '' : '🔒 ') + a.name;
      if (!meter) continue;
      const n = got ? meter.max : G.D(a.test.read(s)).min(meter.max).floor().toNumber();
      if (meter.value !== n || !count.textContent) {
        meter.value = n;
        count.textContent = fmt(n) + ' / ' + fmt(meter.max);
      }
    }
  }
  if (!$('setmodal').hidden) {
    $('legacytxt').textContent = `Legacy: ${fmt(s.legacy || 0)} to spend (all-time ${fmt(s.legacyTotal)} = x${factor(G.prestigeMult(s))} production)`;
    for (const n of G.TREE) { const b = $('tr_' + n.id), l = G.treeLvl(s, n.id);
      b.textContent = l >= n.max ? `✓ ${n.name} (max) — ${n.desc}` : `${n.name} L${l}/${n.max === Infinity ? '∞' : n.max}: ${n.desc} — ${fmt(G.treeCost(s, n.id))} Legacy`; b.disabled = l >= n.max || s.legacy.lt(G.treeCost(s, n.id)); }
    $('treeall').disabled = !G.TREE.some(n => G.treeLvl(s, n.id) < n.max && s.legacy.gte(G.treeCost(s, n.id)));
    const pg = G.prestigeGain(s);
    $('prestige').disabled = pg.lt(1);
    const ready = pg.gte(1);
    $('prestige').textContent = ready ? `♾️ Singularity: +${fmt(pg)} Legacy` : '♾️ Singularity';
    if (ready) {
      const next = G.prestigeMult({ legacyTotal: s.legacyTotal.add(pg) });
      setHTML($('legacy-progress'), `<b>x${factor(G.prestigeMult(s))} → x${factor(next)} production${tp ? ' · ⭐ +' + tp + ' XP' : ''}</b>`);
    } else {
      setHTML($('legacy-progress'), 'First Legacy · made this run' + [G.ENERGY, G.AI].map(i => {
        const target = G.firstLegacy[i], n = G.D(s.earned[i]).floor().toNumber();
        const show = x => x < 1e6 ? x.toLocaleString('en-US') : fmt(x);
        const current = n < target && show(n) === show(target) ? '&lt;' + show(target) : show(n);
        return `<label>${i === G.AI ? 'Intelligence' : '⚡'} ${current} / ${show(target)}<progress value="${n}" max="${target}"></progress></label>`;
      }).join(' or '));
    }
    const units = s.units.flat().reduce((a, b) => a.add(b.floor()), G.D(0));
    $('stats').innerHTML = [['Time this run', clock(s.clock || 0)], ['Offline limit', G.offlineHours(s) + 'h'], ['⚡ made this run', fmt(s.earned[G.ENERGY])], ['⚡/s', fmt(eRate)], ['Units owned', fmt(units)],
      ['Tabs unlocked', `${G.TABS.filter((_, j) => G.tabUnlocked(s, j)).length}/${G.NT}`], ['Breakthroughs', s.research], ['Abilities used', s.abilitiesUsed || 0],
      ['Achievements', `${achGot}/${G.ACHIEVEMENTS.length}`], ['Singularities', s.prestiges || 0], ['All-time Legacy', fmt(s.legacyTotal)]]
      .map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    $('devinfo').innerHTML = `Ad provider: <b>${Ads.provider}</b>${DEV ? ' (dev mode: 5s ads, fast drones)' : ''} · next ad ${adCd ? `in ${Math.ceil(adCd / 1000)}s` : 'ready'} · max 1 ad/min.<br>`
      + `Options: <code>?ads=sim|crazygames|poki|adsense|off</code>, <code>?dev=1</code>, <code>#reset</code> (fresh run). Build v45.`;
  }

  // ---- pane: the current tab ----
  showWorld($('pane'+i).querySelector('.era'), s, i);
  // ENG-3432: the crew and machines stand still while nothing in this era is producing.
  const pano = $('pane'+i).querySelector('.panorama');
  if (pano) pano.classList.toggle('idle', !t.units.some((u, k) => G.unitUnlocked(s, i, k) && s.units[i][k].gte(1) && G.isRunning(s, i, k)));
  if (i === G.ENERGY) {
    const P = G.energyParts(s);
    const parts = [P.milestones.gt(1) && `🏁 Milestones x${factor(P.milestones)}`, P.upgrades.gt(1) && `🔌 Energy upgrades x${factor(P.upgrades)}`, P.research.gt(1) && `🔬 Research x${factor(P.research)}`, P.surge.gt(1) && `⚡ Surge x5`].filter(Boolean);
    $('intro0').textContent = '';
    $('emult').innerHTML = `⚡ production multiplier: <b>x${factor(G.energyMult(s))}</b>${parts.length ? ' = ' + parts.join(' · ') : ''}` + (G.costMult(s).lt(1) ? ` · all costs x${G.costMult(s).toNumber().toFixed(2)}` : '');
    const got = G.MILESTONES.filter(m => G.msReached(s, m)).length;
    $('mssum').textContent = `🏁 Milestone bonuses ${got}/${G.MILESTONES.length}`;
    showEnergyGoal();
    if (msGot !== null && got > msGot) pulse($('msbox'), 'tierup'); msGot = got;
    if ($('msbox').open) $('mslist').innerHTML = G.MILESTONES.map(m => {
      const ok = G.msReached(s, m), have = s.earned[m.i], seen = G.tabUnlocked(s, m.i);
      const pct = ok ? 100 : 100 * have.div(m.at).toNumber();
      return `<div class="ms ${ok ? 'got' : ''}"><b>${ok ? '✓' : seen ? ICON[m.i] : '🔒'} ${seen ? m.name : '???'}</b>: ${seen ? m.desc : 'Locked'}<br><small>${seen ? `${fmt(have.min(m.at))} / ${fmt(m.at)} ${G.TABS[m.i].cur} made this run` : '🔒 Locked'}</small><span class="pb"><span style="width:${pct}%"></span></span></div>`; }).join('');
  } else {
    const src = G.chainSrc(i), need = src >= 0 ? ` · each uses ${+G.chainIn(s, i).toPrecision(3)} ${G.TABS[src].cur}${G.isStarved(s, i) ? ` — ⚠️ short on ${G.TABS[src].cur}, output capped` : ''}` : '';
    const rate = G.isStarved(s,i) ? '' : ` (+${fmt(passiveRate(i))}/s)`;
    $('intro' + i).textContent = `${t.cur}: ${fmt(s.cur[i])}${rate}${need}`;
    showGoal(i);
  }
  const chance = G.critChance(s, i), critical = G.takeCritical(s);
  if (chance > 0) $('intro' + i).textContent += ` ✦ ${+(100 * chance).toFixed(2)}% chance of ${G.critPower(s, i)}× ${t.cur}`;
  showBreakthroughs(i);
  if (i === G.AI) {
    const history = s.history || [];
    $('logsum').textContent = `📜 Breakthrough history (${history.length})`;
    if ($('logbox').open) showLines($('log'), history);
  }

  t.units.forEach((u, k) => {
    const id = `${i}_${k}`, vis = G.unitVisible(s, i, k);
    $('c' + id).style.display = vis ? '' : 'none';
    if (!vis) return;
    const open = G.unitUnlocked(s, i, k), card = $('c' + id);
    card.classList.toggle('locked', !open);
    card.classList.toggle('working', open && s.units[i][k].gte(1) && G.isRunning(s,i,k));
    $('h' + id).textContent = (open ? '' : '🔒 ') + u;
    $('n' + id).textContent = fmt(G.D(s.units[i][k]).floor());
    const what = k === 0 ? (i === G.ENERGY ? '⚡' : t.cur) : t.units[k - 1];
    if (!open) {
      $('d' + id).textContent = reqText(G.unitReq(i, k));
      $('cy' + id).style.display = $('m' + id).style.display = 'none';
    } else {
      $('cy' + id).style.display = $('m' + id).style.display = '';
      const P = G.rateParts(s, i, k), mult = G.unitMult(s, i, k), cyc = G.cycleTime(s, i, k);
      const rate = k === 0 && i === G.ENERGY ? G.energyRate(s) : G.ratePerSec(s,i,k,mult);
      const src = k === 0 ? G.chainSrc(i) : -1;
      const base = rate.mul(cyc).div(P.critical);
      const per = src < 0 ? base : base.min(s.cur[src].div(G.chainIn(s,i)).floor());
      const limited = src >= 0 && G.isStarved(s,i);
      const speed = 2 ** G.speedLevel(s, i, k) * G.speedFactor(s);
      const tl = G.tierLevel(s, i, k), cl = G.cardLevel(s, G.cardId(i, k));
      const px = G.xpReward(s, G.pendingXP(s, i, k)), ring = $('r' + id);
      $('d' + id).textContent = cl ? `🃏 Lv${cl} auto${speed > 1 ? ` · ⏩ x${factor(speed)}` : ''} · Tier ${tl}${px ? ` · ⭐ tap orb: +${px} XP` : ''} · next at ${fmt(G.nextMilestone(s, i, k))}`
        : `${s.mastered[i][k] ? `auto · ⏩ x${factor(speed)} · ` : ''}${$('n' + id).textContent}/10 owned · Unlock ${G.CARD[G.cardId(i, k)].who}${px ? ' · ⭐ Claim XP' : ''}`;
      ring.style.setProperty('--p', px ? '100%' : (100 * G.tierProgress(s, i, k)).toFixed(1) + '%'); ring.classList.toggle('claim', px > 0);
      ring.title = px ? `Tap to claim ${px} XP` : $('d' + id).textContent;
      const parts = [P.discovery.gt(1) && `Cards x${factor(P.discovery)}`, P.critical.gt(1) && `✦ Critical average x${factor(P.critical)}`, P.ach.gt(1) && `🏆 x${P.ach.toNumber().toFixed(2)}`, P.lucky.gt(1) && `🎲 Lucky x${P.lucky.toNumber().toFixed(2)}`, Ads.provider !== 'off' && P.ad.gt(1) && `📺 Ad x${factor(P.ad)}`, P.fork.gt(1) && 'Fork x3', P.energy.gt(1) && `⚡ x${factor(P.energy)}`, P.gen.gt(1) && `🏁 x${factor(P.gen)}`, P.unit.gt(1) && `🔬 Unit x${factor(P.unit)}`, P.tab.gt(1) && `🔬 Tab x${factor(P.tab)}`, P.all.gt(1) && `🔬 Global x${factor(P.all)}`, P.legacy.gt(1) && `Legacy x${factor(P.legacy)}`, P.tree.gt(1) && `🌳 Tree x${factor(P.tree)}`].filter(Boolean);
      $('m' + id).textContent = mult.gt(1) ? `x${factor(mult)}` : ''; $('m' + id).title = parts.join(' · ');
      // progress bar over the cycle; under 0.5s it would flicker, so show a solid bar with the rate instead
      const f = $('cyf' + id), tx = $('cyt' + id), has = s.units[i][k].gt(0);
      const manualIdle = has && !G.isRunning(s, i, k);
      $('c' + id).classList.toggle('manual', has && !G.isAuto(s, i, k)); $('c' + id).classList.toggle('idle', manualIdle);
      const progress = s.prog[i][k] || 0;
      if (has && !manualIdle && cyc >= .5 && !fxLow() && !Ads.isBusy()) {
        movingBars.push({fill:f, progress, seconds:cyc, auto:G.isAuto(s,i,k)});
        if (frame === null) frame = requestAnimationFrame(animateBars);
      } else {
        const value = !has || manualIdle ? 0 : cyc < .5 ? 1 : progress;
        f.style.transform = `scaleX(${value})`;
      }
      if (!has) { tx.textContent = `${secs(cyc)} cycle`; }
      else if (manualIdle) { tx.textContent = `▶ Tap to run: +${fmt(per)} ${what} in ${secs(cyc)} (get the card to automate)`; }
      else if (cyc < 0.5) { tx.textContent = limited ? `⚠️ short on ${G.TABS[src].cur}, output capped` : `+${fmt(rate)} ${what}/s`; }
      else { tx.textContent = `+${fmt(per)} ${what} in ${secs(cyc * (1 - progress))}`; }
      // juice: "+X" when a cycle completes (rate floaters for sub-0.5s cycles), glow pulse on a new tier
      const fx = FX[id] ||= { earned:s.earned[i], p:progress, tl, at: now - Math.random() * 1400, run: has && !manualIdle };
      if (tl > fx.tl) pulse(card, 'tierup'); fx.tl = tl;
      const running = has && !manualIdle;
      if (k === 0 && critical?.i === i) floater(card, `✦ CRITICAL +${fmt(critical.amount)} ${t.icon}`, true);
      else if (running && cyc < .5) {
        if (!limited && now - fx.at > 1400) { fx.at = now; floater(card, `+${fmt(rate)}/s`); }
      } else if (has && (running ? progress + .25 < fx.p : fx.run)) {
        // Use actual resource gains, including partial payouts when inputs run out.
        const gain = k === 0 ? s.earned[i].sub(fx.earned) : per;
        if (gain.gt(0)) floater(card, `+${fmt(gain)}`);
      }
      fx.earned = s.earned[i]; fx.p = progress; fx.run = running;
    }
    const b = $('b' + id), have = s.cur[G.ENERGY];
    if (!open) { b.textContent = 'Locked'; b.disabled = true; }
    else if (mode === 'max') { const n = G.maxAfford(s, i, k);
      if (n > 0) { b.textContent = `Buy max (${fmt(n)}): ${fmt(G.costN(s, i, k, n))} ⚡`; b.disabled = false; }
      else costBtn(b, `Buy 1: ${fmt(G.unitCost(s, i, k))} ⚡`, G.unitCost(s, i, k), have, eRate); }
    else { const n = +mode; costBtn(b, `Buy x${n}: ${fmt(G.costN(s, i, k, n))} ⚡`, G.costN(s, i, k, n), have, eRate); }
    const q = Math.floor(+$('q' + id).value), bq = $('bq' + id);
    bq.textContent = q > 0 ? `Buy ${fmt(q)}: ${fmt(G.costN(s, i, k, q))} ⚡` : 'Buy qty';
    bq.disabled = !open || !(q > 0) || have.lt(G.costN(s, i, k, q));
  });
}
// ---- rewarded ads: every placement is opt-in. Rewards/limits are game.js; the ad itself is ads.js. ----
const offered = new Set(); // persistent buttons count one offer per session
function offerOnce(pl) { if (!offered.has(pl)) { offered.add(pl); track('ad_offer', { pl }); } }
const adOk = () => Ads.isAvailable() && G.adReady(s);
function adStatus() {
  if (Ads.isLoading() || Ads.isBusy()) return 'Loading ad…';
  if (!Ads.isAvailable()) return 'Ad unavailable';
  const seconds = Math.ceil(G.adCooldown(s) / 1000);
  return seconds ? `📺 ${seconds}s` : '';
}
async function watchAd(pl, reward) {
  if (!adOk()) return false;
  save();
  const state = s;
  const blocker = el('div', { className: 'modal-bg', textContent: 'Loading ad…' }, document.body);
  const result = Ads.showRewarded(pl);
  render();
  const { rewarded, unavailable } = await result.finally(() => {
    blocker.remove();
    last = performance.now();
  });
  if (state !== s) return false;
  if (rewarded) {
    G.markAd(s);
    reward();
  } else {
    const notice = el('div', { className: 'ctoast ad-notice', textContent: unavailable ? 'Ad unavailable' : 'Ad skipped' }, document.body);
    setTimeout(() => notice.remove(), 2500);
  }
  render(); save();
  if (document.hidden) away = true;
  return rewarded;
}
$('adboost').onclick = () => watchAd('boost', () => G.addAdBoost(s));
// small modal; resolves with the clicked button's key, or null for ✕ / Escape
function dialog(html, buttons) {
  return new Promise(resolve => {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><button class="modal-x off" aria-label="Close">✕</button>${html}<div class="modal-btns"></div></div>`;
    const esc = e => { if (e.key === 'Escape') done(null); };
    const done = k => { removeEventListener('keydown', esc); bg.remove(); resolve(k); };
    for (const b of buttons) { const el = document.createElement('button'); if (b.id) el.id = b.id; el.textContent = b.label; el.disabled = !!b.disabled; el.onclick = () => done(b.key); bg.querySelector('.modal-btns').appendChild(el); }
    bg.querySelector('.modal-x').onclick = () => done(null);
    addEventListener('keydown', esc); document.body.appendChild(bg);
  });
}
// The base earnings are already in the wallet. Keep the offer on a skip or no-fill.
const awayAmount = x => x.lt(1e6) ? Math.floor(x.toNumber()+1e-9).toLocaleString('en-US') : fmt(x);
function awaySummary(offer) {
  const ads = Ads.provider !== 'off';
  const rows = offer.gains.map((gain, i) => {
    const t = G.TABS[i];
    return `<tr class="${gain.gt(0) ? 'earned' : ''}"><th scope="row">${t.icon} ${t.cur}</th><td>${awayAmount(gain)}</td>` +
      (ads ? `<td>+${awayAmount(gain)}</td><td>${awayAmount(gain.mul(2))}</td>` : '') + '</tr>';
  }).join('');
  return `<h2>Welcome back!</h2><p>You earned · ${clock(offer.sec)} · ${G.offlineHours(s)}h limit</p>
    <table class="away"><thead><tr><th></th><th>Keep</th>${ads ? '<th>+ Ad</th><th>2×</th>' : ''}</tr></thead><tbody>${rows}</tbody></table>`;
}
async function welcomeBack() {
  const offer = s.offline;
  if (!offer) return;
  const ads = Ads.provider !== 'off';
  while (s.offline === offer) {
    const choice = await dialog(`<div id="away-summary">${awaySummary(offer)}</div>`, [
      { key: 'collect', label: 'Keep' },
      ...(ads ? [{ key: 'ad', id: 'double-ad', label: adStatus() || '📺 Watch ad to double', disabled: !adOk() }] : []),
    ]);
    if (choice !== 'ad') { G.claimOffline(s, false); break; }
    if (await watchAd('offline', () => G.claimOffline(s, true))) break;
  }
  render(); save();
}
// (b) energy drone: drifts across every 3–5 min (10–20s with ?dev=1), stays ~15s
const scheduleDrone = () => setTimeout(spawnDrone, (DEV ? 10 + Math.random() * 10 : 180 + Math.random() * 120) * 1000);
function spawnDrone() {
  if (Ads.isBusy() || document.querySelector('.modal-bg:not([hidden])') || document.visibilityState !== 'visible') return scheduleDrone();
  const d = document.createElement('button'); d.className = 'drone'; d.title = 'Catch the energy drone!'; d.innerHTML = '<span>⚡</span>';
  d.style.top = (12 + Math.random() * 50) + 'vh';
  d.onclick = () => { d.remove(); droneChoice(); };
  d.addEventListener('animationend', e => { if (e.animationName === 'drone-fly') { d.remove(); scheduleDrone(); } });
  document.body.appendChild(d);
}
async function droneChoice() {
  const can = adOk(); if (can) track('ad_offer', { pl: 'drone' });
  const cd = Math.ceil(G.adCooldown(s) / 1000);
  const k = Ads.provider === 'off' ? await dialog('<h2>⚡ Energy drone caught!</h2>', [{ key: 'free', label: 'Claim x2 production for 1 min' }]) : await dialog(`<h2>⚡ Energy drone caught!</h2><p>Pick a boost for all production.</p>`, [
    { key: 'ad', label: can ? '📺 Watch ad: x5 production for 10 min' : `📺 Ad not ready${cd ? ` (${cd}s)` : ''}`, disabled: !can },
    { key: 'free', label: 'Free: x2 for 1 min' }]);
  if (k === 'ad') { if (!await watchAd('drone', () => G.droneReward(s, 'ad'))) G.droneReward(s, 'free'); } // skipped ad still gets the free one
  else if (k === 'free') G.droneReward(s, 'free');
  render(); save(); scheduleDrone();
}

let last = performance.now(), away = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (!Ads.isBusy()) Ads.setGameplay(false);
    if (Ads.isBusy() || away) return;
    save();
    away = true;
  } else if (away) {
    away = false;
    Ads.setGameplay(true);
    last = performance.now();
    const pending = s.offline;
    G.catchUp(s);
    if (pending) {
      if (s.offline) {
        pending.sec += s.offline.sec;
        pending.gains = pending.gains.map((gain, i) => gain.add(s.offline.gains[i]));
        $('away-summary').innerHTML = awaySummary(pending);
      }
      s.offline = pending;
    } else welcomeBack();
    save();
    render();
  }
});
setInterval(() => {
  if (away || Ads.isBusy()) return;
  const n = performance.now();
  try { G.tick(s, (n - last) / 1000); } catch (e) { console.error(e); }
  last = n;
  render();
}, 100);
const saveVisible = () => { if (!away) save(); };
setInterval(saveVisible, 5000);
window.addEventListener('beforeunload', saveVisible);
window.__game = { G, Ads, get s() { return s; }, setTab: x => { tab = x; render(); } };
render();
welcomeBack(); scheduleDrone(); Ads.setGameplay(!document.hidden);
