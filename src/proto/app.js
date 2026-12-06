// Entry for the three pretotypes: proto.html?p=clay|atelier|world&demo=1&speed=5  (index.html?p=... forwards here)
import { createEngine, attachRipple } from './engine.js';
const q = new URLSearchParams(location.search);
const p = ['clay', 'atelier', 'world'].includes(q.get('p')) ? q.get('p') : 'clay';
const demo = q.get('demo') === '1';
const speed = Math.max(1, Math.min(25, +q.get('speed') || 1));
document.body.dataset.p = p; document.title = 'From Dirt to AI · ' + p;
const E = createEngine({ id: p, demo, speed, seed: +q.get('seed') || 7 });
window.__proto = { E, p };
attachRipple(E);
const mod = await import(`./${p}.js?v=p1`);
mod.mount(E, document.getElementById('app'));
if (q.has('era')) E.seedEra((+q.get('era')) | 0);
const loop = () => { try { E.update(); } catch (e) { console.error(e); } requestAnimationFrame(loop); }; loop();
setInterval(() => E.save(), 5000); addEventListener('beforeunload', () => E.save());
