import * as G from './game.js?v=6';
const KEY = 'dirt-to-ai-v5';
const fresh = location.hash === '#reset';
let s = (!fresh && JSON.parse(localStorage.getItem(KEY) || 'null')) || G.newState();
if (fresh) history.replaceState(null, '', location.pathname);
G.catchUp(s);

const fmt = n => { if (!isFinite(n)) return '∞'; if (n >= 1e6) return n.toExponential(2).replace('+', ''); if (n >= 100 || Number.isInteger(n)) return Math.floor(n).toLocaleString(); return n.toFixed(1); };
const $ = id => document.getElementById(id);
const clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
// Cost button with Swarm Sim-style progress bar (percent + time to afford at current income).
function costBtn(btn, label, cost, have, perSec) {
  const ok = have >= cost, pct = Math.min(100, (100 * have) / cost);
  const t = ok ? '' : perSec > 0 ? ' ' + clock((cost - have) / perSec) : '';
  btn.innerHTML = `${ok ? label : "Can't buy: " + label}<span class="pb"><span style="width:${pct}%"></span><em>${Math.floor(pct)}%${t}</em></span>`;
  btn.disabled = !ok;
}
const act = f => () => { f(); render(); save(); };
const save = () => { s.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(s)); };

$('dig').onclick = act(() => G.dig(s));
$('clickup').onclick = act(() => G.upgradeClick(s));
$('auto').onclick = act(() => G.unlockAutoMining(s));
$('office').onclick = act(() => G.upgradeOffice(s));
$('expand').onclick = act(() => G.upgradeExpansion(s));
$('research').onclick = act(() => { const b = G.research(s); if (b) { const li = document.createElement('li'); li.textContent = `Breakthrough: ${b.name}. ${b.desc}`; $('log').prepend(li); } });
$('reset').onclick = () => { if (confirm('Wipe save?')) { s = G.newState(); save(); render(); } };

for (let k = 1; k < G.N; k++) {
  const t = G.TIERS[k];
  const d = document.createElement('div'); d.className = 'card'; d.id = 'card' + k;
  d.innerHTML = `<h3>${t.name} <span id="n${k}"></span></h3><p id="d${k}"></p>
    <button id="b${k}"></button><button id="bm${k}"></button>
    <button id="pr${k}" class="wide"></button><button id="tw${k}" class="wide"></button>`;
  $('units').appendChild(d);
  $('b' + k).onclick = act(() => G.buy(s, k, 1));
  $('bm' + k).onclick = act(() => G.buy(s, k, Infinity));
  $('pr' + k).onclick = act(() => G.upgradeProd(s, k));
  $('tw' + k).onclick = act(() => G.upgradeTwin(s, k));
}

function render() {
  const dps = G.gainPerSec(s, 0);
  $('dirt').textContent = fmt(s.dirt); $('dps').textContent = fmt(dps);
  $('land').textContent = fmt(s.land); $('lps').textContent = fmt(G.landRate(s));
  $('dig').textContent = `Dig: 1 acre → ${fmt(G.clickYield(s))} dirt`;
  $('dig').disabled = s.land < 1;
  costBtn($('clickup'), `Better Shovel (x2 dig): ${fmt(G.clickCost(s))} dirt`, G.clickCost(s), s.dirt, dps);
  $('auto').style.display = s.autoMining ? 'none' : '';
  costBtn($('auto'), `Unlock Auto Mining (Miners dig dirt for you): 25 dirt`, 25, s.dirt, dps);
  $('officeinfo').textContent = `Land Office (${s.office}): each adds +1 acre/s. Land income: ${fmt(G.landRate(s))}/s (x${(1.1 ** s.expansion).toFixed(2)} from Expansion).`;
  costBtn($('office'), `Build Land Office: ${fmt(G.officeCost(s))} dirt`, G.officeCost(s), s.dirt, dps);
  $('expandinfo').textContent = `Expansion (${s.expansion}): each gives +10% land income.`;
  costBtn($('expand'), `Expand: ${fmt(G.expansionCost(s))} dirt`, G.expansionCost(s), s.dirt, dps);

  const left = G.BREAKTHROUGHS.length - s.found.length;
  $('rbox').style.display = G.isVisible(s, G.MODEL) ? '' : 'none';
  if (left) costBtn($('research'), `AI Research: ${fmt(G.researchCost(s))} AI Models (${left} breakthroughs left)`, G.researchCost(s), s.units[G.MODEL], G.gainPerSec(s, G.MODEL));
  else { $('research').textContent = 'All breakthroughs found'; $('research').disabled = true; }

  for (let k = 1; k < G.N; k++) {
    const t = G.TIERS[k], vis = G.isVisible(s, k);
    $('card' + k).style.display = vis ? '' : 'none';
    if (!vis) continue;
    const below = k === 1 ? 'Dirt' : G.TIERS[k - 1].name, g = G.gainPerSec(s, k);
    $('n' + k).textContent = `${fmt(s.units[k])}${g ? `  (+${fmt(g)}/s)` : ''}`;
    $('d' + k).textContent = `Each ${t.name.replace(/s$/, '')} makes ${fmt(G.rate(s, k))} ${below}/s. All of them: ${fmt(s.units[k] * G.rate(s, k))} ${below}/s. Cost: ${fmt(t.dirt)} dirt${k > 1 ? ` + ${fmt(t.prev)} ${below}` : ''} + 1 acre.`;
    const mb = G.maxBuy(s, k), y = G.buyYield(s, k);
    $('b' + k).textContent = mb ? `Buy ${y > 1 ? y : 1}${y > 1 ? ` (twinned)` : ''}` : "Can't buy";
    $('bm' + k).textContent = `Buy max (${fmt(mb * y)})`;
    $('b' + k).disabled = $('bm' + k).disabled = mb < 1;
    const pv = G.prodVisible(s, k); $('pr' + k).style.display = pv ? '' : 'none';
    if (pv) costBtn($('pr' + k), `${t.name} output x2 (level ${s.prod[k]}): ${fmt(G.prodCost(s, k))} ${t.name}`, G.prodCost(s, k), s.units[k], g);
    const tv = G.twinVisible(s, k); $('tw' + k).style.display = tv ? '' : 'none';
    if (tv) { const up = G.TIERS[k + 1]; costBtn($('tw' + k), `Twin ${t.name} (2x per buy, level ${s.twin[k]}): ${fmt(G.twinCost(s, k))} ${up.name}`, G.twinCost(s, k), s.units[k + 1], G.gainPerSec(s, k + 1)); }
  }
}
let last = performance.now();
setInterval(() => { const n = performance.now(); G.tick(s, (n - last) / 1000); last = n; render(); }, 100);
setInterval(save, 5000);
window.addEventListener('beforeunload', save);
window.__game = { G, get s() { return s; } }; // for playtesting
render();
