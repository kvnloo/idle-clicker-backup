
// minimal CDP driver over node's built-in WebSocket: cdp.mjs <chrome> <url-base> <outdir>
import { spawn } from 'node:child_process'; import fs from 'node:fs';
const [chrome, base, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const prof = process.env.TMPDIR + '/cdp-prof-' + port;
const ch = spawn(chrome, ['--remote-debugging-port=' + port, '--no-sandbox', '--user-data-dir=' + prof, '--hide-scrollbars', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsUrl; for (let i = 0; i < 50; i++) { try { const j = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); wsUrl = j.find(x => x.type === 'page').webSocketDebuggerUrl; break; } catch { await sleep(200); } }
const ws = new WebSocket(wsUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(), errs = []; 
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') errs.push('EXC ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
  if (d.method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(d.params.type)) errs.push('CON ' + d.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errs.push('LOG ' + d.params.entry.text + ' ' + (d.params.entry.url || '')); };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) errs.push('EVAL ' + expr.slice(0, 80) + ' ' + JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text)); return r.result?.result?.value; };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
const VP = { desktop: [1440, 900, false, 1], phone: [390, 844, true, 2] };
const eras = (process.env.ERAS || '0,3,7').split(',').map(Number);
for (const theme of ['clay', 'atelier', 'world']) for (const [vn, [w, h, mob, dpr]] of Object.entries(VP)) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: mob });
  await send('Page.navigate', { url: `${base}/proto.html?p=${theme}&seed=7` }); await sleep(2500);
  await ev(`localStorage.clear()`);
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${out}/${theme}_${vn}_${name}.png`, Buffer.from(r.result.data, 'base64')); };
  await ev(`window.__proto.E.seedEra(${eras[eras.length - 1] >= 7 ? 5 : eras[1]})`); await sleep(1200);
  for (const p of ['build', 'lab', 'power', 'heroes', 'goals', 'awards', 'stats', 'options']) {
    if (p === 'build') for (const m of ['1', 'max']) { await ev(`window.__proto.E.setBuyMode('${m}')`); }
    await ev(`[...document.querySelectorAll('.navb')].find(b=>b.textContent.trim().toLowerCase()==='${p}')?.click()`); await sleep(500);
    if (p === 'build') await ev(`document.querySelector('.pn-ico')?.dispatchEvent(new PointerEvent('pointerenter'))`);
    await shot(p); if (p === 'build') { await ev(`window.__proto.E.setView(0)`); await sleep(400); await shot('build_energy'); await ev(`window.__proto.E.setView(5)`); await sleep(300); }
    if (p === 'build') await ev(`document.querySelector('.pn-ico')?.dispatchEvent(new PointerEvent('pointerleave'))`);
  }
  await ev(`window.__proto.E.setBuyMode('1')`);
}
console.log('console errors:', errs.length); errs.slice(0, 20).forEach(e => console.log(e));
ch.kill(); process.exit(0);
