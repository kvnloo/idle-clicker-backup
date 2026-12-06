import * as G from './game.js?v=41';
const KEY = 'dirt-to-ai-v8';
const fresh = location.hash === '#reset';
// G.load migrates old saves (plain numbers / nulls, 3-tier layouts, runaway Legacy) into Decimal state.
let s = G.newState();
if (!fresh) { const raw = localStorage.getItem(KEY);
  try { s = G.load(JSON.parse(raw || 'null')); } catch (e) { console.error(e); if (raw) localStorage.setItem(KEY + '-corrupt', raw); s = G.newState(); } }
if (fresh) history.replaceState(null, '', location.pathname);
G.catchUp(s);
let tab = 0;
// Buttons get redrawn 10x/s; if a redraw lands mid-click the browser drops the click.
// Track press/release on the button itself and fire the click ourselves when that happens.
{ let pressed = null, fired = false;
  document.addEventListener('pointerdown', e => { pressed = e.target.closest('button'); fired = false; }, true);
  document.addEventListener('click', () => { fired = true; }, true);
  document.addEventListener('pointerup', e => { const b = pressed; pressed = null;
    if (!b || b.disabled) return; const r = b.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    setTimeout(() => { if (!fired) b.click(); }, 0); }, true); }
// remember which panels are collapsed
for (const id of ['powerbox', 'legacybox', 'achbox', 'logbox']) { const d = document.getElementById(id), k = 'dta-open-' + id; if (localStorage.getItem(k) != null) d.open = localStorage.getItem(k) === '1'; d.addEventListener('toggle', () => localStorage.setItem(k, d.open ? '1' : '0')); }
// ---- anonymous metrics: random player id, active-time heartbeats, milestones ----
const pid = localStorage.getItem('dta-pid') || (localStorage.setItem('dta-pid', crypto.randomUUID()), localStorage.getItem('dta-pid'));
const sid = crypto.randomUUID();
const track = (type, extra = {}) => { try { navigator.sendBeacon('/e', JSON.stringify({ pid, sid, type, ...extra })); } catch {} };
track('start');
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
  if (a.lt(1000)) { const v = a.toNumber(); return neg + (v < 10 && v % 1 ? v.toFixed(2) : v < 100 && v % 1 ? v.toFixed(1) : Math.floor(v).toString()); }
  if (a.exponent < 303) { const i = Math.floor(a.exponent / 3); return neg + (a.mantissa * 10 ** (a.exponent - 3 * i)).toFixed(2) + ' ' + SUF[i]; }
  let m = +a.mantissa.toFixed(2), e = a.exponent; if (m >= 10) { m /= 10; e++; }
  return neg + m.toFixed(2) + 'e' + e;
};
const $ = id => document.getElementById(id);
const clock = t => (t > 359999 ? '>99h' : `${Math.floor(t / 3600) ? Math.floor(t / 3600) + ':' : ''}${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`);
function costBtn(btn, label, cost, have, perSec) {
  cost = G.D(cost); have = G.D(have); perSec = G.D(perSec);
  const ok = have.gte(cost), pct = cost.gt(0) ? Math.min(100, 100 * have.div(cost).toNumber()) : 100;
  const t = ok ? '' : perSec.gt(0) ? ' ' + clock(cost.sub(have).div(perSec).toNumber()) : '';
  btn.innerHTML = `${ok ? label : "Can't buy: " + label}<span class="pb"><span style="width:${pct}%"></span><em>${Math.floor(pct)}%${t}</em></span>`;
  btn.disabled = !ok;
}
const save = () => { s.t = Date.now(); localStorage.setItem(KEY, G.serialize(s)); }; // Decimals -> strings
const act = f => () => { f(); render(); save(); };

$('office').onclick = act(() => G.upgradeOffice(s));
$('expand').onclick = act(() => G.upgradeExpansion(s));
$('officemax').onclick = act(() => G.buyMaxOffice(s));
$('expandmax').onclick = act(() => G.buyMaxExpansion(s));
$('research').onclick = act(() => G.research(s));
$('prestige').onclick = () => { const g = G.prestigeGain(s); if (g.gte(1) && confirm(`Singularity: reset everything for +${fmt(g)} Legacy (all-time Legacy multiplies all production, permanently)?`)) { G.prestige(s); track('prestige', { n: s.prestiges }); tab = 0; save(); render(); } };
for (const a of G.ABILITIES) { const b = document.createElement('button'); b.id = 'ab_' + a.id; b.onclick = act(() => G.useAbility(s, a.id)); $('abilities').appendChild(b); }
{ const b = document.createElement('button'); b.id = 'treeall'; b.className = 'wide'; b.textContent = '⬆ Buy all affordable Legacy upgrades (cheapest first)'; b.onclick = act(() => G.buyAllTree(s)); $('tree').appendChild(b); }
for (const n of G.TREE) { const b = document.createElement('button'); b.id = 'tr_' + n.id; b.className = 'wide'; b.onclick = act(() => { if (['auto', 'autoInf', 'autoUp'].includes(n.id) && G.treeLvl(s, n.id)) G.toggleAuto(s, n.id); else G.buyTree(s, n.id); }); $('tree').appendChild(b); }
function toast(a) {
  const d = document.createElement('div'); d.className = 'toast';
  d.innerHTML = `<div class="tt">🏆 Achievement unlocked</div><div class="tn">${a.name}</div><div class="td">${a.desc}</div><div class="tb">+2% all production</div>`;
  $('toasts').appendChild(d); requestAnimationFrame(() => d.classList.add('in'));
  setTimeout(() => { d.classList.remove('in'); setTimeout(() => d.remove(), 500); }, 5000);
}
$('reset').onclick = () => { if (confirm('Wipe save?')) { s = G.newState(); tab = 0; save(); render(); } };

// Tabs (one per component) + a Land tab
G.TABS.forEach((t, i) => {
  const b = document.createElement('button'); b.className = 'tab'; b.id = 'tab' + i; b.onclick = () => { tab = i; render(); }; $('tabs').appendChild(b);
  const pane = document.createElement('div'); pane.id = 'pane' + i; $('panes').appendChild(pane);
  pane.innerHTML = `<p class="muted" id="intro${i}"></p><div class="flow" id="flow${i}"></div><button id="upall${i}" class="wide">⬆ Buy all affordable upgrades in this tab</button><div class="econ" id="econ${i}"><button id="sell${i}"></button><button id="sellnow${i}"></button><button id="logi${i}" class="wide"></button><button id="planet${i}" class="wide"></button></div><div class="bonus" id="bonus${i}"></div>` + t.units.map((u, k) => `
    <div class="card" id="c${i}_${k}"><h3>${u} <span id="n${i}_${k}"></span></h3><p id="d${i}_${k}"></p><p class="mult" id="m${i}_${k}"></p>
    <button id="b${i}_${k}"></button><button id="bm${i}_${k}"></button>
    <span class="custom"><input id="q${i}_${k}" type="number" min="1" placeholder="qty"><button id="bq${i}_${k}">Buy qty</button></span>
    <div class="row"><button id="pr${i}_${k}" class="wide"></button><button id="prm${i}_${k}">Max</button></div></div>`).join('');
  $(`upall${i}`).onclick = act(() => G.buyAllUpgrades(s, i));
  $(`sell${i}`).onclick = act(() => G.toggleSell(s, i));
  $(`sellnow${i}`).onclick = act(() => G.sellNow(s, i));
  $(`logi${i}`).onclick = act(() => G.upgradeLogistics(s, i));
  $(`planet${i}`).onclick = act(() => G.colonize(s));
  t.units.forEach((u, k) => {
    $(`b${i}_${k}`).onclick = act(() => G.buy(s, i, k, 1));
    $(`bm${i}_${k}`).onclick = act(() => G.buy(s, i, k, Infinity));
    $(`pr${i}_${k}`).onclick = act(() => G.upgradeProd(s, i, k));
    $(`prm${i}_${k}`).onclick = act(() => G.buyMaxProd(s, i, k));
    $(`bq${i}_${k}`).onclick = act(() => { const n = Math.floor(+$(`q${i}_${k}`).value); if (n > 0) G.buy(s, i, k, n); });
    $(`q${i}_${k}`).onkeydown = e => { if (e.key === 'Enter') $(`bq${i}_${k}`).click(); };
  });
});
{ const b = document.createElement('button'); b.className = 'tab'; b.id = 'tabland'; b.onclick = () => { tab = 'land'; render(); }; $('tabs').appendChild(b); }

function render() { try { renderInner(); } catch (e) { console.error(e); } }
function renderInner() {
  while (s.toasts && s.toasts.length) { const id = s.toasts.shift(); toast(G.ACHIEVEMENTS.find(a => a.id === id)); track('ach', { id }); }
  for (let i = maxTab + 1; i < G.NT; i++) if (G.tabVisible(s, i)) { maxTab = i; track('tab', { tab: i }); }
  const pv = G.tabVisible(s, G.COMP);
  $('powerbox').style.display = pv ? '' : 'none';
  if (pv) {
    $('powertxt').innerHTML = `🔋 <b>Power ${Math.floor(s.power || 0)} / ${G.powerCap(s)}</b> <span class="muted">(+${(G.powerRate(s)).toFixed(2)}/s from Compute)</span>`;
    for (const a of G.ABILITIES) { const b = $('ab_' + a.id), left = G.buffLeft(s, a.id);
      const cdl = G.cooldownLeft(s, a.id); b.innerHTML = `${a.name} (${a.cost}⚡)<br><small>${left > 0 ? `active ${Math.ceil(left)}s` : cdl > 0 ? `cooldown ${Math.ceil(cdl)}s` : a.desc}</small>`; b.disabled = (s.power || 0) < a.cost || cdl > 0; b.classList.toggle('active', left > 0); }
  }
  $('legacybox').style.display = (s.legacyTotal.gt(0) || s.legacy.gt(0) || s.prestiges) ? '' : 'none';
  $('legacytxt').textContent = `🌳 Legacy: ${fmt(s.legacy || 0)} to spend (all-time ${fmt(s.legacyTotal)} = x${fmt(G.prestigeMult(s))} production)`;
  for (const n of G.TREE) { const b = $('tr_' + n.id), l = G.treeLvl(s, n.id);
    const tog = ['auto', 'autoInf', 'autoUp'].includes(n.id) && l;
    if (tog) { const off = s.autoOff && s.autoOff[n.id]; b.textContent = `${n.name}: ${off ? 'OFF' : 'ON'} (click to toggle) — ${n.desc}`; b.disabled = false; b.classList.toggle('off', !!off); continue; }
    b.textContent = l >= n.max ? `✓ ${n.name} (max) — ${n.desc}` : `${n.name} L${l}/${n.max === Infinity ? '∞' : n.max}: ${n.desc} — ${fmt(G.treeCost(s, n.id))} Legacy`; b.disabled = l >= n.max || s.legacy.lt(G.treeCost(s, n.id)); }
  const achGot = Object.keys(s.ach || {}).length;
  $('achsum').textContent = `🏆 Achievements ${achGot}/${G.ACHIEVEMENTS.length} (x${G.achMult(s).toNumber().toFixed(2)})`;
  if ($('achbox').open) $('achpanel').innerHTML = G.ACHIEVEMENTS.map(a => `<div class="ach ${s.ach && s.ach[a.id] ? 'got' : ''}"><b>${s.ach && s.ach[a.id] ? a.name : '🔒 ' + a.name.replace(/^\S+\s/, '')}</b><br><small>${a.desc}</small></div>`).join('');
  G.TABS.forEach((t, i) => {
    const v = G.tabVisible(s, i), tb = $('tab' + i);
    tb.style.display = v ? '' : 'none';
    const tm = G.bonus(s).tab[i];
    tb.innerHTML = `<small>${t.cur}${tm.gt(1) ? ` ⚡x${fmt(tm)}` : ''}</small><b>${i === 0 ? '$' : ''}${fmt(s.cur[i])}</b>`;
    tb.classList.toggle('on', tab === i);
    $('pane' + i).style.display = tab === i ? '' : 'none';
  });
  const pg = G.prestigeGain(s);
  $('prestige').style.display = pg.gte(1) || s.legacy.gt(0) ? '' : 'none';
  $('prestige').disabled = pg.lt(1);
  $('prestige').textContent = `Singularity (prestige): +${fmt(pg)} Legacy. Now ${fmt(s.legacy)} Legacy = x${fmt(G.prestigeMult(s))} all production`;
  $('tabland').innerHTML = `<small>Land</small><b>${fmt(s.land)}</b>`; $('tabland').classList.toggle('on', tab === 'land');
  $('paneland').style.display = tab === 'land' ? '' : 'none';
  $('status').textContent = `$${fmt(s.cur[0])} (${G.curNet(s, 0).gte(0) ? '+' : ''}${fmt(G.curNet(s, 0))}/s) · Land ${fmt(s.land)} acres (+${fmt(G.landRate(s))}/s)`;

  // Land tab
  const dps = G.Decimal.max(0, G.curNet(s, 0)), expX = fmt(G.Decimal.pow(1.1, s.expansion));
  $('landbonus').textContent = `Land multipliers: Expansion x${expX} · ⚡ Terraforming x${fmt(G.bonus(s).land)} · 🪐 Planets x${1 + (s.planets || 0)}`;
  $('officeinfo').textContent = `Land Office (${fmt(s.office)} owned): +1 acre/s each. Land income ${fmt(G.landRate(s))}/s (x${expX} from Expansion). Every unit uses 1 acre.`;
  costBtn($('office'), `Build Land Office: $${fmt(G.officeCost(s))}`, G.officeCost(s), s.cur[0], dps);
  const om = G.officeMax(s); $('officemax').textContent = `Buy max Land Offices (${fmt(om)})`; $('officemax').disabled = om < 1;
  $('expandinfo').textContent = `Expansion (${fmt(s.expansion)} owned): +10% land income each.`;
  costBtn($('expand'), `Expand: $${fmt(G.expansionCost(s))}`, G.expansionCost(s), s.cur[0], dps);
  const em = G.expansionMax(s); $('expandmax').textContent = `Buy max Expansions (${fmt(em)})`; $('expandmax').disabled = em < 1;

  if (typeof tab !== 'number') return;
  const i = tab, t = G.TABS[i], net = G.curNet(s, i);
  const prev = i > 0 ? G.TABS[i - 1].cur : null;
  $('intro' + i).textContent = (i === 0 ? 'Workers earn Money. Everything is bought with Money. ' : i === 1 ? 'Diggers pull Dirt out of the ground. ' : `${t.units[0]} turn ${+G.ratio(s, i).toFixed(2)} ${prev} into 1 ${t.cur}. `) +
    `${t.cur}: ${fmt(s.cur[i])} (${net.gte(0) ? '+' : ''}${fmt(net)}/s)` + (s.starved[i] ? ` ⚠ not enough ${prev} — workers are idle part of the time.` : '');
  const mine = G.breakthroughsFor(s, i);
  $('bonus' + i).style.display = 'none'; // breakthroughs live in the collapsible history only
  $('bonus' + i).innerHTML = `<ul>${mine.slice(-8).reverse().map(b => `<li>⚡ Breakthrough #${b.n}: ${b.text}</li>`).join('')}</ul>`;
  const eff = j => (s.effS && s.effS[j] != null ? s.effS[j] : s.eff && s.eff[j] != null ? s.eff[j] : 1);
  const make = G.workerOut(s, i).mul(G.isConverter(i) ? eff(i) : 1);
  const nx = i + 1 < G.NT && G.tabVisible(s, i + 1) && G.isConverter(i + 1) ? i + 1 : -1;
  const want = nx >= 0 ? G.workerOut(s, nx).mul(G.ratio(s, nx)) : G.D(0), got = want.mul(nx >= 0 ? eff(nx) : 0);
  const need = G.Decimal.max(0, want.sub(make).div(G.rate(s, i, 0)).ceil());
  const detail = `${t.units[0]} make ${fmt(make)}/s` + (nx >= 0 ? `; ${G.TABS[nx].units[0]} want ${fmt(want)}/s, get ${fmt(got)}/s` : '');
  let f;
  if (G.isConverter(i) && eff(i) < 0.999) f = `<span class="warn">⚠ Starved: running at ${Math.floor(100 * eff(i))}%, need more ${prev}</span>`;
  else if (nx >= 0 && want.gt(make.mul(1.0001))) f = `<span class="warn">⚠ Bottleneck for ${G.TABS[nx].cur}: +${fmt(need)} ${t.units[0]}</span>`;
  else f = `<span class="ok">✓ Healthy</span>${nx >= 0 ? ` <span class="muted">· surplus ${fmt(make.sub(want))}/s</span>` : ''}`;
  const st = f.slice(0, 40); window.__flow = window.__flow || {};
  const fl = window.__flow[i] || (window.__flow[i] = { st, html: f, since: Date.now() });
  if (st !== fl.pending) { fl.pending = st; fl.since = Date.now(); }
  if (fl.pending !== fl.st && Date.now() - fl.since > 1500) { fl.st = fl.pending; }
  if (fl.st === st) fl.html = f; f = fl.html;
  $('flow' + i).title = detail;
  $('flow' + i).innerHTML = f + (s.sell && s.sell[i] && s.soldPerSec ? ` · <span class="ok">selling ${fmt(s.soldPerSec[i])}/s → +$${fmt(s.soldPerSec[i].mul(G.price(i)))}/s</span>` : '');
  $('econ' + i).style.display = i === 0 ? 'none' : '';
  if (i > 0) {
    const on = s.sell && s.sell[i];
    $('sell' + i).textContent = on ? `Auto-sell ON (20%/s of surplus @ $${fmt(G.price(i))})` : `Auto-sell OFF ($${fmt(G.price(i))} each)`;
    $('sell' + i).classList.toggle('off', !on);
    $('sellnow' + i).textContent = `Sell all now → +$${fmt(s.cur[i].mul(G.price(i)))}`; $('sellnow' + i).disabled = s.cur[i].lte(0);
    const lv = (s.logi && s.logi[i]) || 0;
    $('logi' + i).style.display = G.isConverter(i) ? '' : 'none';
    if (G.isConverter(i)) {
      if (G.logiMaxed(s, i)) { $('logi' + i).textContent = `Logistics maxed: ${+G.ratio(s, i).toFixed(2)} ${prev} per ${t.cur}`; $('logi' + i).disabled = true; }
      else costBtn($('logi' + i), `Logistics L${lv}: ${t.units[0]} need ${+G.ratio(s, i).toFixed(2)} → ${+Math.max(0.5, G.ratio(s, i) * 0.9).toFixed(2)} ${prev} each: ${fmt(G.logiCost(s, i))} ${t.cur}`, G.logiCost(s, i), s.cur[i], G.Decimal.max(0, net));
    }
    $('planet' + i).style.display = t.id === 'space' ? '' : 'none';
    if (t.id === 'space') costBtn($('planet' + i), `Colonize planet #${(s.planets || 0) + 1} (+100% land income, now x${1 + (s.planets || 0)}): ${fmt(G.planetCost(s))} Stars`, G.planetCost(s), s.cur[i], G.Decimal.max(0, net));
  }
  if (i === G.AI && $('rbox').parentElement !== $('econ' + i)) $('econ' + i).appendChild($('rbox')); // sits right under Logistics
  $('rbox').style.display = i === G.AI ? '' : 'none';
  if (i === G.AI) {
    costBtn($('research'), `AI Research → random breakthrough #${s.research + 1}: ${fmt(G.researchCost(s))} Intelligence`, G.researchCost(s), s.cur[i], G.Decimal.max(0, net));
    $('logsum').textContent = `📜 Breakthrough history (${(s.history || []).length})`; if ($('logbox').open) $('log').innerHTML = (s.history || []).map(h => `<li>${h}</li>`).join('');
  }
  t.units.forEach((u, k) => {
    const id = `${i}_${k}`, vis = G.unitVisible(s, i, k);
    $('c' + id).style.display = vis ? '' : 'none';
    if (!vis) return;
    const g = G.unitGain(s, i, k), pc = G.payCur(i, k);
    $('n' + id).textContent = `${fmt(s.units[i][k])}${g.gt(0) ? `  (+${fmt(g)}/s)` : ''}`;
    const what = k === 0 ? (!G.isConverter(i) ? t.cur : `${t.cur} (eats ${fmt(G.rate(s, i, k).mul(G.ratio(s, i)))} ${prev})`) : t.units[k - 1];
    const P = G.rateParts(s, i, k), tot = P.output.mul(P.unit).mul(P.tab).mul(P.all).mul(P.legacy);
    const parts = [P.ach.gt(1) && `🏆 x${P.ach.toNumber().toFixed(2)}`, P.fork.gt(1) && `Fork x3`, P.output.gt(1) && `Output upgrades x${fmt(P.output)}`, P.unit.gt(1) && `⚡ Breakthroughs x${fmt(P.unit)}`, P.tab.gt(1) && `⚡ Tab x${fmt(P.tab)}`, P.all.gt(1) && `⚡ Global x${fmt(P.all)}`, P.legacy.gt(1) && `Legacy x${fmt(P.legacy)}`, P.tree.gt(1) && `🌳 Tree x${fmt(P.tree)}`].filter(Boolean);
    $('m' + id).innerHTML = `Multiplier: <b>x${fmt(tot)}</b>${parts.length ? ' = ' + parts.join(' · ') : ''}`;
    $('d' + id).textContent = `Each makes ${fmt(G.rate(s, i, k))} ${what}/s. Cost: $${fmt(G.unitCost(i, k))}${k ? ` + ${fmt(G.prevCost(k))} ${t.units[k - 1]}` : ''} + 1 acre.`;
    const mb = G.maxBuy(s, i, k);
    $('b' + id).textContent = mb.gte(1) ? 'Buy 1' : "Can't buy"; $('bm' + id).textContent = `Buy max (${fmt(mb)})`;
    $('b' + id).disabled = $('bm' + id).disabled = $('bq' + id).disabled = mb.lt(1);
    const pv = G.prodVisible(s, i, k); $('pr' + id).style.display = pv ? '' : 'none'; $('prm' + id).style.display = pv ? '' : 'none'; $('prm' + id).disabled = !(pv && s.units[i][k].gte(G.prodCost(s, i, k)));
    if (pv) costBtn($('pr' + id), `${u} output x2 (level ${s.prod[i][k]}): ${fmt(G.prodCost(s, i, k))} ${u}`, G.prodCost(s, i, k), s.units[i][k], g);
  });
}
let last = performance.now();
setInterval(() => { const n = performance.now(); try { G.tick(s, (n - last) / 1000); } catch (e) { console.error(e); } last = n; render(); }, 100);
setInterval(save, 5000);
window.addEventListener('beforeunload', save);
window.__game = { G, get s() { return s; }, setTab: x => { tab = x; render(); } };
render();
