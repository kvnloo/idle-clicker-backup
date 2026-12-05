import * as G from './game.js?v=5';
const KEY = 'dirt-to-ai-v4';
let s = JSON.parse(localStorage.getItem(KEY) || 'null') || G.newState();
G.catchUp(s);
const fmt = n => n < 1e6 ? (n < 100 && n % 1 ? n.toFixed(1) : Math.floor(n).toLocaleString()) : n.toExponential(2);
const $ = id => document.getElementById(id);
const eta = (cost, have, rate) => { if (have >= cost) return '100%'; const p = Math.floor(100 * have / cost); if (rate <= 0) return p + '%'; const t = Math.ceil((cost - have) / rate); return `${p}% ${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
// Renders a cost button with a progress bar underneath, Swarm Simulator style.
function bar(btn, label, cost) {
  const have = s.units[0], ok = have >= cost;
  btn.innerHTML = `${ok ? label : "Can't buy — " + label}<span class="pb"><span style="width:${Math.min(100, 100 * have / cost)}%"></span><em>${eta(cost, have, G.perSec(s, 0))}</em></span>`;
  btn.disabled = !ok;
}
const act = f => () => { f(); render(); };
$('click').onclick = act(() => G.click(s));
$('clickup').onclick = act(() => G.upgradeClick(s));
$('research').onclick = act(() => { const b = G.research(s); if (b) { const li = document.createElement('li'); li.textContent = `${b.name}: ${b.desc}`; $('log').prepend(li); } });
$('office').onclick = act(() => G.upgradeOffice(s));
$('expand').onclick = act(() => G.upgradeExpansion(s));
$('reset').onclick = () => { if (confirm('Wipe save?')) { s = G.newState(); render(); } };

const units = $('units'), ups = $('upgrades');
G.TIERS.forEach((t, k) => {
  if (!k) return;
  const d = document.createElement('div'); d.className = 'card'; d.id = 'card' + k;
  d.innerHTML = `<h3>${t.name} <span id="n${k}"></span></h3><p id="d${k}"></p>
    <button id="b${k}"></button><button id="bm${k}"></button><button id="bo${k}"></button><button id="tw${k}"></button>`;
  units.appendChild(d);
  $('b' + k).onclick = act(() => G.buy(s, k, 1));
  $('bm' + k).onclick = act(() => G.buy(s, k, Infinity));
  $('bo' + k).onclick = act(() => G.upgradeBoost(s, k));
  $('tw' + k).onclick = act(() => G.upgradeTwin(s, k));
  if (t.unlock) {
    const u = document.createElement('button'); u.id = 'u' + k; u.onclick = act(() => G.unlock(s, k)); ups.appendChild(u);
  }
});

function render() {
  $('dirt').textContent = fmt(s.units[0]);
  $('dps').textContent = fmt(G.perSec(s, 0));
  $('click').textContent = `Dig (+${fmt(G.clickYield(s))} dirt)`;
  bar($('clickup'), `Better Shovel x2 — ${fmt(G.clickCost(s))} dirt`, G.clickCost(s));
  $('land').textContent = fmt(s.land); $('lps').textContent = fmt(G.landRate(s));
  $('officeinfo').textContent = `Land Office (${s.office}): +1 acre/s each. You earn ${fmt(G.landRate(s))} acres/s (x${(1 + 0.1 * s.expansion).toFixed(2)} bonus).`;
  bar($('office'), `Buy Land Office — ${fmt(G.officeCost(s))} dirt`, G.officeCost(s));
  $('expandinfo').textContent = `Expansion (${s.expansion}): +10% land production each. Currently +${s.expansion * 10}%.`;
  bar($('expand'), `Buy Expansion — ${fmt(G.expansionCost(s))} dirt`, G.expansionCost(s));
  const left = G.BREAKTHROUGHS.length - s.found.length;
  $('rbox').style.display = G.isUnlocked(s, G.MODEL) ? '' : 'none';
  $('research').textContent = left ? `AI Research — ${fmt(G.researchCost(s))} AI Models (${left} breakthroughs left)` : 'All breakthroughs found';
  $('research').disabled = !left || s.units[G.MODEL] < G.researchCost(s);
  G.TIERS.forEach((t, k) => {
    if (!k) return;
    if (t.unlock) {
      const u = $('u' + k);
      u.style.display = G.canSeeUnlock(s, k) ? '' : 'none';
      bar(u, `Unlock ${t.unlock.name}: ${t.name} ${t.makes} — ${fmt(t.unlock.cost)} dirt`, t.unlock.cost);
    }
    $('card' + k).style.display = G.isUnlocked(s, k) ? '' : 'none';
    if (!G.isUnlocked(s, k)) return;
    const below = G.TIERS[k - 1].name;
    $('n' + k).textContent = fmt(s.units[k]) + (G.perSec(s, k) ? ` (+${fmt(G.perSec(s, k))}/s)` : '');
    $('d' + k).textContent = `Each ${t.makes}: ${fmt(G.rate(s, k))} ${below}/s. Total ${fmt(s.units[k] * G.rate(s, k))}/s.`;
    $('b' + k).textContent = `Buy ${G.buyYield(s, k)} — ${fmt(t.dirt)} dirt + 1 acre` + (k > 1 ? ` + ${t.prev} ${below}` : '');
    $('bm' + k).textContent = `Max (${fmt(G.maxBuy(s, k))})`;
    $('b' + k).disabled = $('bm' + k).disabled = G.maxBuy(s, k) < 1;
    bar($('bo' + k), `Output x2 (L${s.boost[k]}) — ${fmt(G.boostCost(s, k))} dirt`, G.boostCost(s, k));
    bar($('tw' + k), `Twin: 2x per buy (L${s.twin[k]}) — ${fmt(G.twinCost(s, k))} dirt`, G.twinCost(s, k));
  });
}
let last = performance.now();
setInterval(() => { const n = performance.now(); G.tick(s, (n - last) / 1000); last = n; s.t = Date.now(); render(); }, 100);
setInterval(() => localStorage.setItem(KEY, JSON.stringify(s)), 5000);
render();
