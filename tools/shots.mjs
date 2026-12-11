// Screenshot every tab (plus cards/settings popups and the key art page) with a headless browser.
// Usage: node tools/shots.mjs <label> [baseUrl]   e.g. node tools/shots.mjs after http://localhost:8090
// Playwright is resolved from $PW (path to a playwright package) or the normal module lookup.
// State is built through the window.__game hook (G, live s, setTab); nothing in game.js changes.
const label = process.argv[2] || 'shot', base = process.argv[3] || 'http://localhost:8090';
const { chromium } = await import(process.env.PW || 'playwright');
const out = new URL('../shots/', import.meta.url).pathname;
const browser = await chromium.launch();
const errs = [];
const watch = p => {
  p.addInitScript(() => localStorage.setItem('dta-tutorial', JSON.stringify({ __skip: 1 })));
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  return p;
};
// pull / achievement toasts would cover the units; drop them before each shot
const clean = p => p.evaluate(() => document.querySelectorAll('.ctoast,.toast,.tut').forEach(e => e.remove()));

async function setup(page) {
  await page.goto(base + '/?ads=off#reset');
  await page.waitForFunction(() => window.__game);
  await page.evaluate(() => {
    const G = window.__game.G, s = window.__game.s, D = G.D;
    s.noAch = true;
    s.cur[G.ENERGY] = D('3.4e15');
    for (let i = 0; i < G.NT; i++) {
      s.tabSeen[i] = true; s.cur[i] = s.cur[i].add(D(10).pow(3 + i * 1.7));
      for (let k = 0; k < 7; k++) { s.units[i][k] = D(Math.round(260 / (k + 1) ** 1.2)); s.bought[i][k] = s.units[i][k].toNumber(); s.seen[i][k] = true; s.prog[i][k] = (k * 0.17 + i * 0.11) % 1; }
    }
    if (!s.found.includes('space')) s.found.push('space');
    // a spread of card levels (copies) so frames of every grade show up
    const lv = [1, 3, 6, 10, 15, 28, 55, 66];
    G.CARDS.forEach((c, n) => { if (n % 3 !== 2) s.cards[c.id] = lv[n % lv.length]; });
    s.xp = 1; s.pulls = G.CARDS.slice(0, 8).map((c, n) => ({ id: c.id, level: G.cardLevel(s, c.id), up: n % 3 === 0 }));
    window.__game.setTab(0);
  });
}
const shot = async (p, name) => { await p.waitForTimeout(700); await clean(p); await p.screenshot({ path: `${out}${label}-${name}.png` }); };

const page = watch(await browser.newPage({ viewport: { width: 1280, height: 800 } }));
await setup(page);
const names = await page.evaluate(() => window.__game.G.TABS.map(t => t.id));
for (let i = 0; i < names.length; i++) { await page.evaluate(i => window.__game.setTab(i), i); await shot(page, `${i}-${names[i]}`); }
await page.evaluate(() => { window.__game.setTab(0); document.getElementById('cardsbtn').click(); });
await shot(page, 'cards');
await page.evaluate(() => { for (const m of document.querySelectorAll('.modal-bg')) m.hidden = true; document.getElementById('menu').click(); });
await shot(page, 'settings');

const m = watch(await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2 }));
await setup(m); await m.evaluate(() => window.__game.setTab(4)); await shot(m, 'mobile-chips');

// key art page (exists after the graphics pass)
for (const [w, h] of [[1280, 720], [616, 353]]) {
  const ka = watch(await browser.newPage({ viewport: { width: w, height: h } }));
  const r = await ka.goto(`${base}/src/keyart.html?w=${w}&h=${h}`);
  if (r && r.ok()) await shot(ka, `keyart-${w}x${h}`);
}
await browser.close();
console.log('saved to', out, errs.length ? errs : 'no page errors');
