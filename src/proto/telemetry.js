// Anonymous play metrics -> POST /e (same events and dta-pid id as the original src/main.js; server.mjs summarize() reads them).
// start, hb{sec:30} while visible+recently active, tab{tab}, ach{id}, prestige{n}, ad_offer/ad_start/ad_complete/ad_skip{pl}.
import { frontier } from './engine.js';
export function mountTelemetry(E) {
  if (E.demo) return; // scripted demo runs are not players
  let pid; try { pid = localStorage.getItem('dta-pid') || (localStorage.setItem('dta-pid', crypto.randomUUID()), localStorage.getItem('dta-pid')); } catch { pid = crypto.randomUUID(); }
  const sid = crypto.randomUUID();
  const track = (type, extra = {}) => { try { navigator.sendBeacon('/e', JSON.stringify({ pid, sid, type, ...extra })); } catch {} };
  window.__track = track;
  track('start');
  E.Ads.setTracker(track);
  let lastInput = Date.now(); for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true });
  setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastInput < 300000) track('hb', { sec: 30 }); }, 30000);
  let maxTab = 0; const tabs = () => { const f = frontier(E.s); for (let i = maxTab + 1; i <= f; i++) track('tab', { tab: i }); if (f > maxTab) maxTab = f; };
  tabs(); // a loaded save already past tab 0 reports its furthest tab once
  E.on('unlock', tabs); E.on('era', tabs); E.on('seeded', tabs);
  E.on('ach', ({ a }) => track('ach', { id: a.id }));
  E.on('prestige', () => track('prestige', { n: E.s.prestiges || 0 }));
  E.on('prestige', () => { maxTab = 0; });
  const offered = new Set(), offer = pl => { if (!offered.has(pl)) { offered.add(pl); track('ad_offer', { pl }); } };
  E.on('frame', () => { if (E.adOk()) { offer('boost'); if (E.G.freeResearchLeft(E.s) <= 0) offer('research'); } });
  E.on('offline', () => { if (E.adOk()) track('ad_offer', { pl: 'offline' }); });
}
