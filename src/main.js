import * as G from './game.js?v=10';
const KEY = 'dirt-to-ai-v7';
const fresh = location.hash === '#reset';
let s = (!fresh && JSON.parse(localStorage.getItem(KEY) || 'null')) || G.newState();
if (fresh) history.replaceState(null, '', location.pathname);
G.catchUp(s);
let tab = 0;

const fmt = n => { if (!isFinite(n)) return '∞'; const a = Math.abs(n); if (a >= 1e6) return n.toExponential(2).replace('+', ''); if (a >= 100 || Number.isInteger(n)) return Math.floor(n).toLocaleString(); return n.toFixed(1); };
const $ = id => document.getElementById(id);
const clock = t => (t > 359999 ? '>99h' : `${Math.floor(t / 3600) ? Math.floor(t / 3600) + ':' : ''}${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`);
function costBtn(btn, label, cost, have, perSec) {
  const ok = have >= cost, pct = Math.min(100, (100 * have) / cost);
  const t = ok ? '' : perSec > 0 ? ' ' + clock((cost - have) / perSec) : '';
  btn.innerHTML = `${ok ? label : "Can't buy: " + label}<span class="pb"><span style="width:${pct}%"></span><em>${Math.floor(pct)}%${t}</em></span>`;
  btn.disabled = !ok;
}
const save = () => { s.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(s)); };
const act = f => () => { f(); render(); save(); };

$('dig').onclick = act(() => G.dig(s));
$('clickup').onclick = act(() => G.upgradeClick(s));
$('office').onclick = act(() => G.upgradeOffice(s));
$('expand').onclick = act(() => G.upgradeExpansion(s));
$('research').onclick = act(() => { const b = G.research(s); if (b) { const li = document.createElement('li'); li.textContent = `Breakthrough: ${b.name}. ${b.desc}`; $('log').prepend(li); } });
$('reset').onclick = () => { if (confirm('Wipe save?')) { s = G.newState(); tab = 0; save(); render(); } };

// Tabs (one per component) + a Land tab
G.TABS.forEach((t, i) => {
  const b = document.createElement('button'); b.className = 'tab'; b.id = 'tab' + i; b.onclick = () => { tab = i; render(); }; $('tabs').appendChild(b);
  const pane = document.createElement('div'); pane.id = 'pane' + i; $('panes').appendChild(pane);
  pane.innerHTML = `<p class="muted" id="intro${i}"></p>` + t.units.map((u, k) => `
    <div class="card" id="c${i}_${k}"><h3>${u} <span id="n${i}_${k}"></span></h3><p id="d${i}_${k}"></p>
    <button id="b${i}_${k}"></button><button id="bm${i}_${k}"></button>
    <button id="pr${i}_${k}" class="wide"></button><button id="tw${i}_${k}" class="wide"></button></div>`).join('');
  t.units.forEach((u, k) => {
    $(`b${i}_${k}`).onclick = act(() => G.buy(s, i, k, 1));
    $(`bm${i}_${k}`).onclick = act(() => G.buy(s, i, k, Infinity));
    $(`pr${i}_${k}`).onclick = act(() => G.upgradeProd(s, i, k));
    $(`tw${i}_${k}`).onclick = act(() => G.upgradeTwin(s, i, k));
  });
});
{ const b = document.createElement('button'); b.className = 'tab'; b.id = 'tabland'; b.onclick = () => { tab = 'land'; render(); }; $('tabs').appendChild(b); }

function render() {
  G.TABS.forEach((t, i) => {
    const v = G.tabVisible(s, i), tb = $('tab' + i);
    tb.style.display = v ? '' : 'none';
    tb.textContent = i === 0 ? `$${fmt(s.cur[i])}` : `${fmt(s.cur[i])} ${t.cur}`;
    tb.classList.toggle('on', tab === i);
    $('pane' + i).style.display = tab === i ? '' : 'none';
  });
  $('tabland').textContent = `${fmt(s.land)} acres`; $('tabland').classList.toggle('on', tab === 'land');
  $('paneland').style.display = tab === 'land' ? '' : 'none';
  $('dig').textContent = `Work a shift: +$${fmt(G.clickYield(s))}`;
  $('status').textContent = `$${fmt(s.cur[0])} (${G.curNet(s, 0) >= 0 ? '+' : ''}${fmt(G.curNet(s, 0))}/s) · Land ${fmt(s.land)} acres (+${fmt(G.landRate(s))}/s)`;

  // Land tab
  const dps = Math.max(0, G.curNet(s, 0));
  costBtn($('clickup'), `Overtime (x2 per shift): $${fmt(G.clickCost(s))}`, G.clickCost(s), s.cur[0], dps);
  $('officeinfo').textContent = `Land Office (${s.office}): +1 acre/s each. Land income ${fmt(G.landRate(s))}/s (x${(1.1 ** s.expansion).toFixed(2)} from Expansion). Every unit uses 1 acre.`;
  costBtn($('office'), `Build Land Office: $${fmt(G.officeCost(s))}`, G.officeCost(s), s.cur[0], dps);
  $('expandinfo').textContent = `Expansion (${s.expansion}): +10% land income each.`;
  costBtn($('expand'), `Expand: $${fmt(G.expansionCost(s))}`, G.expansionCost(s), s.cur[0], dps);

  if (typeof tab !== 'number') return;
  const i = tab, t = G.TABS[i], net = G.curNet(s, i);
  const prev = i > 0 ? G.TABS[i - 1].cur : null;
  $('intro' + i).textContent = (i === 0 ? 'Workers earn Money. Everything is bought with Money. ' : i === 1 ? 'Diggers pull Dirt out of the ground. ' : `${t.units[0]} turn ${G.RATIO} ${prev} into 1 ${t.cur}. `) +
    `${t.cur}: ${fmt(s.cur[i])} (${net >= 0 ? '+' : ''}${fmt(net)}/s)` + (s.starved[i] ? ` ⚠ not enough ${prev} — workers are idle part of the time.` : '');
  $('rbox').style.display = i === G.AI ? '' : 'none';
  if (i === G.AI) {
    const left = G.BREAKTHROUGHS.length - s.found.length;
    if (left) costBtn($('research'), `AI Research → random breakthrough: ${fmt(G.researchCost(s))} Intelligence (${left} left)`, G.researchCost(s), s.cur[i], Math.max(0, net));
    else { $('research').textContent = 'All breakthroughs found'; $('research').disabled = true; }
  }
  t.units.forEach((u, k) => {
    const id = `${i}_${k}`, vis = G.unitVisible(s, i, k);
    $('c' + id).style.display = vis ? '' : 'none';
    if (!vis) return;
    const g = G.unitGain(s, i, k), pc = G.payCur(i, k);
    $('n' + id).textContent = `${fmt(s.units[i][k])}${g ? `  (+${fmt(g)}/s)` : ''}`;
    const what = k === 0 ? (!G.isConverter(i) ? t.cur : `${t.cur} (eats ${fmt(G.RATIO * G.rate(s, i, k))} ${prev})`) : t.units[k - 1];
    $('d' + id).textContent = `Each makes ${fmt(G.rate(s, i, k))} ${what}/s. Cost: $${fmt(G.unitCost(i, k))}${k ? ` + ${fmt(G.prevCost(k))} ${t.units[k - 1]}` : ''} + 1 acre.`;
    const mb = G.maxBuy(s, i, k), y = G.buyYield(s, i, k);
    $('b' + id).textContent = mb ? `Buy ${y}` : "Can't buy"; $('bm' + id).textContent = `Buy max (${fmt(mb * y)})`;
    $('b' + id).disabled = $('bm' + id).disabled = mb < 1;
    const pv = G.prodVisible(s, i, k); $('pr' + id).style.display = pv ? '' : 'none';
    if (pv) costBtn($('pr' + id), `${u} output x2 (level ${s.prod[i][k]}): ${fmt(G.prodCost(s, i, k))} ${u}`, G.prodCost(s, i, k), s.units[i][k], g);
    const tv = G.twinVisible(s, i, k); $('tw' + id).style.display = tv ? '' : 'none';
    if (tv) costBtn($('tw' + id), `Twin ${u} (2x per buy, level ${s.twin[i][k]}): ${fmt(G.twinCost(s, i, k))} ${t.units[k + 1]}`, G.twinCost(s, i, k), s.units[i][k + 1], G.unitGain(s, i, k + 1));
  });
}
let last = performance.now();
setInterval(() => { const n = performance.now(); G.tick(s, (n - last) / 1000); last = n; render(); }, 100);
setInterval(save, 5000);
window.addEventListener('beforeunload', save);
window.__game = { G, get s() { return s; }, setTab: x => { tab = x; render(); } };
render();
