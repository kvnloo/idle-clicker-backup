// Screenshots of the card portraits in-game: card modal (collection), the "All cards" index, a pack reveal, mobile.
// Usage: PW=/path/to/playwright node tools/portrait_shots.mjs [baseUrl]  -> shots/after-portraits-*.png
const base = process.argv[2] || 'http://localhost:8090';
const pw = await import(process.env.PW || 'playwright'), { chromium } = pw.chromium ? pw : pw.default;
const out = new URL('../shots/', import.meta.url).pathname;
const browser = await chromium.launch();
const errs = [], bad = [];
async function open(vp) {
  const p = await browser.newPage(vp);
  p.addInitScript(() => localStorage.setItem('dta-tutorial', JSON.stringify({ __skip: 1 })));
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('response', r => { if (r.url().includes('/img/') && !r.ok()) bad.push(r.url()); });
  await p.goto(base + '/?ads=off#reset'); await p.waitForFunction(() => window.__game);
  await p.evaluate(() => { const { G, s } = window.__game; s.noAch = true; for (let i = 0; i < G.NT; i++) s.tabSeen[i] = true;
    const lv = [1, 3, 6, 10, 15, 28, 55, 66]; G.CARDS.forEach((c, n) => { if (n % 4 !== 3) s.cards[c.id] = lv[n % lv.length]; }); });
  return p;
}
const clean = p => p.evaluate(() => document.querySelectorAll('.ctoast,.toast,.tut').forEach(e => e.remove()));
const shot = async (p, name, full = false) => { await p.waitForTimeout(900); await clean(p); await p.screenshot({ path: `${out}after-portraits-${name}.png`, fullPage: full }); };
// every portrait must actually load
const allLoaded = p => p.evaluate(async () => { const imgs = [...document.querySelectorAll('#cardmodal img')]; await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  return imgs.filter(i => !i.naturalWidth).map(i => i.src); });

const d = await open({ viewport: { width: 1280, height: 900 } });
await d.evaluate(() => document.getElementById('cardsbtn').click()); await shot(d, 'cards');
await d.evaluate(() => { document.getElementById('cardindex').closest('details').open = true; }); await d.waitForTimeout(1200);
await d.evaluate(() => document.querySelector('#cardindex h4:nth-of-type(6)').scrollIntoView());
const broken = await allLoaded(d); await shot(d, 'index');
await d.evaluate(() => { const g = document.querySelector('#cardmodal .modal'); g.scrollTop = 0; document.querySelector('#cardmodal').hidden = true;
  const { G, s } = window.__game; s.xp = 1e9; document.getElementById('cardsbtn').click(); });
await d.waitForTimeout(4500); await shot(d, 'reveal');
const m = await open({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2 });
await m.evaluate(() => document.getElementById('cardsbtn').click()); await shot(m, 'mobile');
await browser.close();
console.log({ broken, bad, errs });
if (broken.length || bad.length) process.exit(1);
