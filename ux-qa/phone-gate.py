# Phone gate: no page scroll at 3 phone sizes + 0 px button drift while numbers churn (demo 25x, auto-play).
# usage: uv run --with playwright python3 ux-qa/phone-gate.py http://localhost:4181/ [out_dir] [seconds_per_tab]
import sys, json, os
from playwright.sync_api import sync_playwright
base = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'ux-qa/out'; per = float(sys.argv[3]) if len(sys.argv) > 3 else 20
os.makedirs(out, exist_ok=True)
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
VPS = [(390, 844), (360, 780), (430, 932)]
SAMPLE = '''() => [...document.querySelectorAll('#app button, #app .btn')].filter(b => !b.closest('.modal-bg') && !b.classList.contains('drone')).map((b, i) => {
  const r = b.getBoundingClientRect(); const cs = getComputedStyle(b); const hid = cs.display === 'none' || b.closest('[style*="display: none"]');
  return hid ? null : [i, Math.round(r.left * 100) / 100, Math.round(r.top * 100) / 100, Math.round(r.width * 100) / 100, Math.round(r.height * 100) / 100]; })'''
res = {'scroll': [], 'drift': [], 'overflow': []}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    for (w, h) in VPS:
        c = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(base + 'play.html?auto=1&speed=25&ads=sim#reset'); pg.wait_for_timeout(1500)
        # let the auto-player unlock tabs, then sample every tab it reached
        pg.wait_for_timeout(30000)
        pg.evaluate('(() => { for (let n = 0; n < 400; n++) { __game.autoPlay(); __game.G.tick(__game.s, 20); } })()')  # fast-forward ~2h so late tabs exist
        tabs = pg.evaluate('__game.G.TABS.map((_, i) => __game.G.tabUnlocked(__game.s, i))')
        for t, ok in enumerate(tabs):
            if not ok: continue
            pg.evaluate(f'__game.setTab({t})'); pg.wait_for_timeout(600)
            base_rects = {}; worst = 0; n = int(per * 4)
            for k in range(n):
                for e in pg.evaluate(SAMPLE):
                    if not e: continue
                    i, l, tp, ww, hh = e
                    if i in base_rects:
                        d = max(abs(l - base_rects[i][0]), abs(tp - base_rects[i][1]), abs(ww - base_rects[i][2]), abs(hh - base_rects[i][3]))
                        if d > worst: worst = d
                    else: base_rects[i] = (l, tp, ww, hh)
                pg.wait_for_timeout(250)
            sc = pg.evaluate('({sh: document.documentElement.scrollHeight, ih: innerHeight, bh: document.body.scrollHeight, sw: document.documentElement.scrollWidth, iw: innerWidth, ov: [...document.querySelectorAll(".btn .l1,.btn .l2,.row .nm span,.row .ds,.tab b")].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length})')
            res['scroll'].append(dict(vp=f'{w}x{h}', tab=t, **sc, ok=sc['sh'] == sc['ih'] and sc['sw'] == sc['iw']))
            res['drift'].append(dict(vp=f'{w}x{h}', tab=t, worst_px=worst, elements=len(base_rects), ok=worst < 0.5))
            if t in (0, 3, 6, 7): pg.screenshot(path=f'{out}/phone_{w}x{h}_tab{t}.png')
        res.setdefault('errors', []).extend(errs)
        c.close()
    b.close()
ok = all(x['ok'] for x in res['scroll']) and all(x['ok'] for x in res['drift']) and not res.get('errors')
res['PASS'] = ok
json.dump(res, open(f'{out}/phone-gate.json', 'w'), indent=1)
for x in res['scroll']: print('scroll', x)
for x in res['drift']: print('drift ', x)
print('errors', res.get('errors')); print('PASS' if ok else 'FAIL')
sys.exit(0 if ok else 1)
