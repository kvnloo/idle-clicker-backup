import { UPGRADES, newState, cost, cps, tick, buy } from './game.js';
const KEY = 'idle-clicker-save';
const s = JSON.parse(localStorage.getItem(KEY) || 'null') || newState();
tick(s); // offline progress
const $ = (id) => document.getElementById(id);
$('click').onclick = () => { s.coins += 1; render(); };
function render() {
  $('coins').textContent = Math.floor(s.coins); $('cps').textContent = cps(s).toFixed(1);
  $('shop').innerHTML = UPGRADES.map((u) => `<button data-id="${u.id}" ${s.coins < cost(u, s.owned[u.id] || 0) ? 'disabled' : ''}>${u.name} x${s.owned[u.id] || 0} — ${cost(u, s.owned[u.id] || 0)}</button>`).join('');
}
$('shop').onclick = (e) => { const id = e.target.dataset.id; if (id && buy(s, id)) render(); };
setInterval(() => { tick(s); render(); }, 100);
setInterval(() => localStorage.setItem(KEY, JSON.stringify(s)), 5000);
render();
