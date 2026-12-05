import * as G from './game.js';
const KEY = 'dirt-to-ai-v1';
let s = JSON.parse(localStorage.getItem(KEY) || 'null') || G.newState();
s.found ||= []; while (s.units.length < G.TIERS.length) { s.units.push(0); s.breed.push(0); s.twin.push(0); }
G.catchUp(s);
const fmt = n => n < 1e6 ? Math.floor(n).toLocaleString() : n.toExponential(2);
const $ = id => document.getElementById(id);
$('click').onclick = () => { G.click(s); render(); };
$('clickup').onclick = () => { G.upgradeClick(s); render(); };
$('research').onclick = () => { const b = G.research(s); if (b) { const li = document.createElement('li'); li.textContent = `${b.name}: ${b.desc}`; $('log').prepend(li); } render(); };
$('reset').onclick = () => { if (confirm('Wipe save?')) { s = G.newState(); render(); } };
const tbody = $('tiers');
G.TIERS.forEach((t, k) => {
  const tr = document.createElement('tr');
  tr.innerHTML = `<td>${t.name}</td><td id="u${k}"></td><td id="r${k}"></td>` + (k === 0 ? '<td></td><td></td><td></td>' :
    `<td><button id="b${k}"></button> <button id="ba${k}">Max</button></td><td><button id="br${k}"></button></td><td><button id="tw${k}"></button></td>`);
  tbody.appendChild(tr);
  if (k) {
    $('b' + k).onclick = () => { G.buy(s, k, 1); render(); };
    $('ba' + k).onclick = () => { G.buy(s, k, Infinity); render(); };
    $('br' + k).onclick = () => { G.upgradeBreed(s, k); render(); };
    $('tw' + k).onclick = () => { G.upgradeTwin(s, k); render(); };
  }
});
function render() {
  $('click').textContent = `Dig (+${fmt(G.clickYield(s))} dirt)`;
  $('clickup').textContent = `Better shovel: ${fmt(G.clickCost(s))} dirt`;
  $('clickup').disabled = s.units[0] < G.clickCost(s);
  const left = G.BREAKTHROUGHS.length - s.found.length;
  $('research').textContent = left ? `AI Research: ${fmt(G.researchCost(s))} AI Models (${left} left)` : 'All breakthroughs found';
  $('research').disabled = !left || s.units[G.MODEL] < G.researchCost(s);
  $('found').textContent = s.found.map(id => G.BREAKTHROUGHS.find(b => b.id === id).name).join(', ') || 'none yet';
  G.TIERS.forEach((t, k) => {
    $('u' + k).parentElement.style.display = G.isUnlocked(s, k) ? '' : 'none';
    $('u' + k).textContent = fmt(s.units[k]);
    const next = G.TIERS[k + 1] && G.isUnlocked(s, k + 1);
    $('r' + k).textContent = next ? `+${fmt(s.units[k + 1] * G.rate(s, k + 1))}/s` : '';
    if (!k) return;
    const prev = G.TIERS[k - 1].name;
    $('b' + k).textContent = `Buy ${G.buyYield(s, k)} for ${t.cost} ${prev}`;
    $('b' + k).disabled = G.maxBuy(s, k) < 1;
    $('ba' + k).disabled = G.maxBuy(s, k) < 1;
    $('br' + k).textContent = `Breed L${s.breed[k]} → ${fmt(G.breedCost(s, k))} ${t.name}`;
    $('br' + k).title = `Each ${t.name.slice(0, -1)} makes ${G.rate(s, k) || 0}/s ${prev}`;
    $('br' + k).disabled = s.units[k] < G.breedCost(s, k);
    $('tw' + k).textContent = `Twin L${s.twin[k]} → ${fmt(G.twinCost(s, k))} ${t.name}`;
    $('tw' + k).disabled = s.units[k] < G.twinCost(s, k);
  });
}
let last = performance.now();
setInterval(() => { const n = performance.now(); G.tick(s, (n - last) / 1000); last = n; s.t = Date.now(); render(); }, 100);
setInterval(() => localStorage.setItem(KEY, JSON.stringify(s)), 5000);
render();
