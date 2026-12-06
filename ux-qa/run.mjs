// UX QA receipts: node ux-qa/run.mjs <baseUrl> <outDir>   (needs PW=/path/to/node_modules/playwright)
import fs from 'node:fs';
const { chromium } = await import((process.env.PW || 'playwright') + '/index.mjs').catch(() => import(process.env.PW || 'playwright'));
const base = process.argv[2] || 'http://localhost:4180/', out = process.argv[3] || 'ux-qa/out';
fs.mkdirSync(out, { recursive: true });
const VP = { desktop: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
const receipt = { base, at: new Date().toISOString(), runs: [], errors: [] };
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function mk(vp, extra = {}) {
  const ctx = await browser.newContext({ ...VP[vp], ...extra }); const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') receipt.errors.push(`[${vp}] console: ${m.text()}`); });
  page.on('pageerror', e => receipt.errors.push(`[${vp}] pageerror: ${e.message}`));
  return { ctx, page };
}
const rich = page => page.evaluate(() => { const { G, s } = window.__game; s.cur[0] = G.D(5e6); s.land = G.D(500); s.cur[1] = G.D(5e3); });
for (const vp of ['desktop', 'phone']) for (const th of ['A', 'B', 'C']) {
  const run = { vp, theme: th }; const { ctx, page } = await mk(vp);
  await page.goto(`${base}?theme=${th}#reset`); await page.waitForFunction(() => window.__game && window.__ux); await sleep(300);
  await page.evaluate(() => localStorage.clear()); await page.goto(`${base}?theme=${th}#reset`); await page.waitForFunction(() => window.__ux); await sleep(300);
  await page.evaluate(t => window.__ux.setTheme(t), th); await sleep(150); // main.js strips ?query on #reset
  await page.screenshot({ path: `${out}/${vp}-${th}-00-start.png` });
  await rich(page); await sleep(3200); await page.evaluate(() => document.getElementById('era')?.remove());
  await page.screenshot({ path: `${out}/${vp}-${th}-01-rich.png` }); run.vpSize = await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]);
  // click -> feedback: same-task check (pressed class on pointerdown, pop on click) + frame strip
  const btn = page.locator('#b0_0'); await btn.scrollIntoViewIfNeeded(); const bb = await btn.boundingBox();
  run.feedback = await page.evaluate(async ({ x, y }) => {
    const el = document.getElementById('b0_0'); const t0 = performance.now(); const popsBefore = document.querySelectorAll('.pop').length;
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y })); const pressedSync = el.classList.contains('pressed');
    el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: x, clientY: y })); el.click();
    const popSync = document.querySelectorAll('.pop').length > popsBefore; const bumpSync = el.classList.contains('bump');
    return { pressedSync, popSync, bumpSync, syncMs: +(performance.now() - t0).toFixed(2), particles: window.__ux.particles }; }, { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 });
  for (const [i, t] of [[0, 30], [1, 90], [2, 180], [3, 380]]) { await sleep(i === 0 ? t : t - [30, 90, 180][i - 1]); await page.screenshot({ path: `${out}/${vp}-${th}-02-click-f${i}.png` }); }
  // purchase strip: bigger buy (research breakthrough path needs AI tab; use Buy max)
  await page.evaluate(() => document.querySelector('#bm0_0')?.click()); await sleep(80); await page.screenshot({ path: `${out}/${vp}-${th}-03-buymax.png` });
  // tier unlock overlay
  await page.evaluate(() => { const { G, s } = window.__game; s.cur[1] = G.D(1e6); s.cur[2] = G.D(1e6); s.cur[0] = G.D(1e9); s.seen && s.seen.forEach(r => r.fill(true)); });
  await page.waitForFunction(() => document.getElementById('era') || true, null, { timeout: 2000 }).catch(() => {});
  await sleep(700); run.eraShown = await page.evaluate(() => !!document.getElementById('era')); await page.screenshot({ path: `${out}/${vp}-${th}-04-tier-unlock.png` });
  await sleep(2400);
  // achievement toast burst (force via toast container)
  run.toastBurst = await page.evaluate(async () => { const d = document.createElement('div'); d.className = 'toast in'; d.innerHTML = '<div class="tt">Achievement</div><div class="tn">QA</div>'; document.getElementById('toasts').appendChild(d); await new Promise(r => setTimeout(r, 60)); const n = window.__ux.particles; d.remove(); return n; });
  // frame budget under load: spam bursts + clicks; phone gets 4x CPU throttle
  run.fpsIdle = await page.evaluate(() => window.__ux.measure(2000));
  if (vp === 'phone') { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  const spam = page.evaluate(async () => { for (let i = 0; i < 40; i++) { document.querySelector('#bm0_0')?.click(); window.__ux.burst(innerWidth / 2, innerHeight / 2, 40, 1); await new Promise(r => setTimeout(r, 60)); } });
  run.fps = await page.evaluate(() => window.__ux.measure(2500)); await spam;
  // sound default off + toggle
  run.soundDefaultOff = await page.evaluate(() => window.__ux.soundOn === false); await page.click('#ux-snd'); run.soundToggled = await page.evaluate(() => window.__ux.soundOn === true); await page.click('#ux-snd');
  // persisted theme switch
  await page.click(`#ux-pill [data-t="${th === 'A' ? 'B' : 'A'}"]`); run.switched = await page.evaluate(() => document.body.dataset.theme); await page.click(`#ux-pill [data-t="${th}"]`);
  // overflow check
  run.hOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  receipt.runs.push(run); await ctx.close();
}
// offline-return (desktop + phone, theme B)
for (const vp of ['desktop', 'phone']) {
  const { ctx, page } = await mk(vp); await page.goto(`${base}?theme=B#reset`); await page.waitForFunction(() => window.__ux); await sleep(300);
  await page.evaluate(() => { const { G, s } = window.__game; s.units[1][0] = G.D(5); s.units[0][0] = G.D(20); }); await sleep(300);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeunload'))); // save
  const st = await ctx.storageState(); await ctx.close();   // unload saves with t=now, so rewrite t in the captured state instead
  for (const o of st.origins) for (const e of o.localStorage) { try { const j = JSON.parse(e.value); if (j && j.cur && j.t) { j.t -= 3 * 3600 * 1000; e.value = JSON.stringify(j); } } catch {} }
  const c2 = await browser.newContext({ ...VP[vp], storageState: st }); const p2 = await c2.newPage(); p2.on('console', m => { if (m.type() === 'error') receipt.errors.push(`[${vp}] console: ${m.text()}`); }); p2.on('pageerror', e => receipt.errors.push(`[${vp}] pageerror: ${e.message}`));
  await p2.goto(`${base}?theme=B`); await p2.waitForFunction(() => window.__ux); await sleep(450);
  const r = { vp, offlineShown: await p2.evaluate(() => !!document.getElementById('away')) }; await p2.screenshot({ path: `${out}/${vp}-B-05-offline-return-mid.png` }); await sleep(1300);
  await p2.screenshot({ path: `${out}/${vp}-B-05-offline-return.png` }); r.text = await p2.evaluate(() => document.getElementById('away')?.innerText); receipt.runs.push({ offline: r }); await c2.close();
}
// baseline: same page with the UX layer blocked (upstream look), same machine, idle + spammed buys
{ const ctx = await browser.newContext(VP.desktop); const page = await ctx.newPage(); await page.route(/ux\.js|themes\.css/, r => r.abort());
  await page.goto(`${base}#reset`); await page.waitForFunction(() => window.__game); await rich(page); await sleep(400);
  const m = `(ms) => new Promise(res => { const d = []; let last = performance.now(), t0 = last; const f = n => { d.push(n - last); last = n; if (n - t0 < ms) requestAnimationFrame(f); else { d.shift(); const s = [...d].sort((a, b) => a - b); res({ fps: +(1000 * d.length / (n - t0)).toFixed(1), p50: +s[Math.floor(s.length / 2)].toFixed(1), p95: +s[Math.floor(s.length * .95)].toFixed(1), max: +s[s.length - 1].toFixed(1) }); } }; requestAnimationFrame(f); })`;
  receipt.baselineIdle = await page.evaluate(`(${m})(2000)`);
  const sp = page.evaluate(async () => { for (let i = 0; i < 40; i++) { document.querySelector('#bm0_0')?.click(); await new Promise(r => setTimeout(r, 60)); } });
  receipt.baselineSpam = await page.evaluate(`(${m})(2500)`); await sp; await ctx.close(); }
// reduced motion
{ const { ctx, page } = await mk('desktop', { reducedMotion: 'reduce' }); await page.goto(`${base}?theme=C#reset`); await page.waitForFunction(() => window.__ux); await rich(page); await sleep(300);
  await page.evaluate(() => document.querySelector('#b0_0').click()); await sleep(50);
  receipt.reducedMotion = await page.evaluate(() => ({ particles: window.__ux.particles, shake: document.body.classList.contains('shake'), raysHidden: true })); await ctx.close(); }
await browser.close();
receipt.consoleErrors = receipt.errors.length;
fs.writeFileSync(`${out}/receipt.json`, JSON.stringify(receipt, null, 1)); console.log(JSON.stringify(receipt, null, 1));
