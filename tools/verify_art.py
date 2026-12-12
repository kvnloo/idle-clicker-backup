"""Browser visual regression smoke test (Python Playwright + Chromium)."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8094'
out = Path(__file__).resolve().parents[1] / 'shots/atlas'
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch()
    for w,h in [(1440,900),(1100,720),(390,844)]:
        page = browser.new_page(viewport={'width':w,'height':h}, is_mobile=w<500, has_touch=w<500, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 and r.url.startswith(base) else None)
        page.add_init_script("localStorage.setItem('dta-tutorial', '{\"__skip\":1}')")
        page.goto(base+'/?ads=off#reset')
        page.wait_for_function('window.__game')
        page.evaluate('''() => { const {s,G}=window.__game; s.noAch=true; s.xp=0;
          G.TABS.forEach((_,i)=>{s.tabSeen[i]=true; s.cur[i]=G.D(25000); s.seen[i].fill(true); s.units[i][0]=G.D(4)});
          G.CARDS.forEach((c,n)=>s.cards[c.id]=[1,3,15,55][n%4]); }''')
        def fit():
            assert page.evaluate('document.documentElement.scrollWidth === innerWidth'), (w,'document overflow')
            assert page.evaluate('''() => [...document.querySelectorAll('.modal')].filter(x=>x.offsetWidth).every(x=>x.scrollWidth<=x.clientWidth+1 && x.getBoundingClientRect().right<=innerWidth)'''), (w,'dialog overflow')
        def shot(name):
            page.evaluate('document.fonts.ready')
            page.screenshot(path=out/f'{w}x{h}-{name}.png')
        for i in range(8):
            page.evaluate('(i)=>window.__game.setTab(i)',i)
            scene = page.locator('.era:visible')
            assert scene.count()==1
            assert scene.evaluate('''async e => {const url=getComputedStyle(e).getPropertyValue('--scene').match(/url\\((.*?)\\)/)[1]; const image=new Image(); image.src=new URL(url.replaceAll(String.fromCharCode(34), ''), document.querySelector('link[href*="theme.css"]').href); await image.decode(); return image.naturalWidth>0}''')
            fit()
            if w==1440 or i==4: shot(f'era-{i+1:02}')
        page.locator('#cardsbtn').click()
        page.locator('#collection').wait_for(state='attached')
        details=page.locator('#collection').locator('xpath=ancestor::details[1]')
        details.evaluate('(x)=>x.open=true')
        page.locator('#collection .gcard').first.wait_for()
        assert page.locator('#collection .gcard').count()==102
        assert page.evaluate('''async () => { const imgs=[...document.querySelectorAll('#collection img')]; await Promise.all(imgs.map(i=>i.decode())); return imgs.every(i=>i.naturalWidth>0); }''')
        page.locator('#collection').evaluate('(x)=>x.scrollIntoView({block:"start"})')
        fit(); shot('cards')
        page.keyboard.press('Escape')
        page.evaluate('''() => { const {s,G}=window.__game; s.xp=G.pullCost(s); }''')
        page.wait_for_selector('#cardsbtn.ready')
        page.locator('#cardsbtn').click()
        page.locator('.reveal .gcard').first.wait_for()
        assert page.locator('.reveal .gcard').count()==3
        fit(); shot('reveal')
        page.locator('.reveal button').click()
        assert page.locator('.reveal').count()==0
        assert not errors, errors
        page.close()
        print(f'{w}x{h}: all 8 eras, 102 decoded cards, reveal, no overflow or page/asset errors')
