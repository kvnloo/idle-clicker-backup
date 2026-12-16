// Tiny static server + anonymous play metrics. No dependencies.
// POST /e {pid, sid, type, ...}  -> appended to $DATA/events.jsonl
// GET  /stats?key=STATS_KEY      -> JSON summary (players, sessions, active time, progress, rewarded ads)
import { createHash } from 'node:crypto';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.dirname(new URL(import.meta.url).pathname), DATA = process.env.DATA || '/data';
const LOG = path.join(DATA, 'events.jsonl'), KEY = process.env.STATS_KEY || '';
try { fs.mkdirSync(DATA, { recursive: true }); } catch {}
const ECPM = 10; // assumed $ per 1,000 completed rewarded views
const MIME = { '.webmanifest': 'application/manifest+json', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain' };

export function summarize(lines) {
  const ev = lines.map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const players = {}, sessions = {}, ads = {};
  const AD = { ad_offer: 'offers', ad_start: 'starts', ad_complete: 'completes', ad_skip: 'skips' };
  for (const e of ev) {
    const p = players[e.pid] ||= { days: new Set(), active: 0, maxTab: 0, prestiges: 0, ach: 0, first: e.ts };
    p.days.add(e.ts.slice(0, 10));
    const s = sessions[e.sid] ||= { pid: e.pid, active: 0 };
    if (e.type === 'hb') { s.active += e.sec || 0; p.active += e.sec || 0; }
    if (e.type === 'tab') p.maxTab = Math.max(p.maxTab, e.tab);
    if (e.type === 'prestige') p.prestiges++;
    if (e.type === 'ach') p.ach++;
    if (AD[e.type]) for (const k of [e.pl || 'unknown', 'total']) (ads[k] ||= { offers: 0, starts: 0, completes: 0, skips: 0 })[AD[e.type]]++;
  }
  for (const a of Object.values(ads)) { // completion = completes / starts; revenue at $10 per 1,000 completed views
    a.completion_rate = a.starts ? +(a.completes / a.starts).toFixed(3) : 0;
    a.est_revenue_usd_at_10_ecpm = +(a.completes * ECPM / 1000).toFixed(2);
  }
  const P = Object.values(players), S = Object.values(sessions);
  const med = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
  const min = x => +(x / 60).toFixed(1);
  const tabNames = ['Energy', 'Dirt', 'Ore', 'Silicon', 'Chips', 'Compute', 'Intelligence', 'Stars'];
  const reached = {}; for (const p of P) { const n = tabNames[p.maxTab] || p.maxTab; reached[n] = (reached[n] || 0) + 1; }
  return {
    players: P.length, sessions: S.length,
    avg_minutes_per_player: min(P.reduce((a, p) => a + p.active, 0) / (P.length || 1)),
    median_minutes_per_player: min(med(P.map(p => p.active))),
    avg_minutes_per_session: min(S.reduce((a, s) => a + s.active, 0) / (S.length || 1)),
    returned_another_day: P.filter(p => p.days.size > 1).length,
    played_over_10min: P.filter(p => p.active >= 600).length,
    furthest_tab: reached, prestiged: P.filter(p => p.prestiges).length,
    avg_achievements: +(P.reduce((a, p) => a + p.ach, 0) / (P.length || 1)).toFixed(1),
    ads,
  };
}

// Build one immutable offline inventory per deployment, including uncached card art.
export function offlineWorker() {
  const files = fs.readdirSync(path.join(ROOT, 'src'), { recursive: true }).sort()
    .filter(file => /\.(js|css|png|jpg|svg|webp|woff|ttf)$/.test(file) && file !== 'vendor/GameAnalytics.esm.js');
  const assets = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', ...files.map(file => '/src/' + file)];
  const worker = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const hash = createHash('sha256').update(worker);
  for (const asset of assets) hash.update(asset).update(fs.readFileSync(path.join(ROOT, asset === '/' ? 'index.html' : asset)));
  return `const VERSION = '${hash.digest('hex')}', ASSETS = ${JSON.stringify(assets)};\n${worker}`;
}

const main = process.argv[1] === new URL(import.meta.url).pathname;
const worker = main && offlineWorker();
if (main) http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'POST' && u.pathname === '/e') {
    let b = ''; req.on('data', c => { b += c; if (b.length > 4096) req.destroy(); });
    req.on('end', () => {
      try { const e = JSON.parse(b); if (typeof e.pid === 'string' && typeof e.type === 'string') {
        const clean = { ts: new Date().toISOString(), pid: e.pid.slice(0, 40), sid: String(e.sid).slice(0, 40), type: e.type.slice(0, 20) };
        for (const k of ['sec', 'tab', 'n']) if (typeof e[k] === 'number') clean[k] = e[k];
        if (typeof e.id === 'string') clean.id = e.id.slice(0, 40);
        if (typeof e.pl === 'string') clean.pl = e.pl.slice(0, 20); // ad placement
        fs.appendFileSync(LOG, JSON.stringify(clean) + '\n'); } } catch {}
      res.writeHead(204).end();
    }); return;
  }
  if (u.pathname === '/stats') {
    if (!KEY || u.searchParams.get('key') !== KEY) return res.writeHead(403).end('forbidden');
    const lines = fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean) : [];
    return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(summarize(lines), null, 2));
  }
  if (u.pathname === '/sw.js') {
    return res.writeHead(200, { 'content-type': MIME['.js'], 'cache-control': 'no-cache' }).end(worker);
  }
  const f = path.normalize(path.join(ROOT, u.pathname === '/' ? 'index.html' : u.pathname));
  if (!f.startsWith(ROOT) || !Object.hasOwn(MIME, path.extname(f)) || !fs.statSync(f, { throwIfNoEntry: false })?.isFile()) return res.writeHead(404).end('not found');
  res.writeHead(200, { 'content-type': MIME[path.extname(f)], 'cache-control': 'no-cache' }).end(fs.readFileSync(f));
}).listen(+process.env.PORT || 8080);
