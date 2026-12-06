// Entry for the three pretotypes: proto.html?p=clay|atelier|world&demo=1&speed=5  (also served as index.html)
import { createEngine, attachRipple } from './engine.js';
const q = new URLSearchParams(location.search);
const THEME_IDS = ['clay', 'atelier', 'world'];
let saved = null; try { saved = localStorage.getItem('dta-theme'); } catch {}
// default skin = clay (first theme); ?p= wins, then the player's last pick
const p = THEME_IDS.includes(q.get('p')) ? q.get('p') : THEME_IDS.includes(saved) ? saved : 'clay';
const demo = q.get('demo') === '1';
const speed = Math.max(1, Math.min(25, +q.get('speed') || 1));
document.body.dataset.p = p; document.title = 'From Dirt to AI · ' + p;
const E = createEngine({ id: p, demo, speed, seed: +q.get('seed') || 7 });
window.__proto = { E, p };
attachRipple(E);
const mod = await import(`./${p}.js?v=p1`);
mod.mount(E, document.getElementById('app'));
const { mountFeel } = await import('./feel.js?v=p1'); mountFeel(E, document.getElementById('app'), p);
const { mountTelemetry } = await import('./telemetry.js?v=p1'); mountTelemetry(E);
if (q.has('era')) E.seedEra((+q.get('era')) | 0);
const loop = () => { try { E.update(); } catch (e) { console.error(e); } requestAnimationFrame(loop); }; loop();
setInterval(() => E.save(), 5000); addEventListener('beforeunload', () => E.save());
