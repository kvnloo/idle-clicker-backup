// Run with Playwright installed against a checkout or an unpacked web release.
const { chromium } = require('playwright');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => browser.close());
async function game(width=390, height=844) {
  const p = await browser.newPage({ viewport:{width,height}, hasTouch:true, isMobile:true, serviceWorkers:"block" });
  p.setDefaultTimeout(3500);
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'game.invalid' || r.request().method() !== 'GET') return r.abort();
    return r.fulfill({path:path.join(process.argv[2] || process.cwd(), u.pathname==='/'?'index.html':u.pathname)});
  });
  await p.goto('https://game.invalid/');
  await p.waitForFunction(()=>window.__game);
  await p.evaluate(()=>document.fonts.ready);
  return p;
}
test('first purchase and first cycle are visible without scrolling',async()=>{
  for (const [w,h] of [[320,568],[360,640],[390,844],[844,390],[800,450]]) {
    const p=await game(w,h);
    for (const id of ['#b0_0','#cy0_0']) {
      const target=p.locator(id);
      assert.ok(await target.evaluate(b=>{
        const r=b.getBoundingClientRect();
        return r.height>=44 && r.bottom<=document.querySelector('#ftr').getBoundingClientRect().top &&
          b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }), w+' '+id);
      await target.tap();
    }
    assert.equal(await p.evaluate(()=>scrollY),0);
    assert.equal(await p.evaluate(()=>__game.s.bought[0][0]),1);
    await p.close();
  }
});
test('powers open on demand and buy quantity stays selectable',async()=>{
  const p=await game();
  assert.equal(await p.locator('#fpowers').isVisible(),false);
  await p.tap('#powerToggle');
  assert.ok(await p.locator('#fpowers').isVisible());
  await p.tap('#powerToggle'); await p.tap('#mode10');
  assert.equal(await p.evaluate(()=>localStorage.getItem('dta-buymode')),'10');
});
async function swipe(p,y) {
  const c=await p.context().newCDPSession(p);
  for (let x=280;x>=60;x-=20) await c.send('Input.dispatchTouchEvent',{type:x===280?'touchStart':'touchMove',touchPoints:[{x,y}]});
  await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await c.detach();
}
test('touch swipe only navigates unlocked resources',async()=>{
  const p=await game();
  await p.tap('.tut-skip');
  await p.evaluate(()=>{ __game.s.tabSeen[1]=true; __game.s.cur[0]=__game.G.D(1e9); });
  await swipe(p,220); assert.ok(await p.locator('#pane1').isVisible());
  await swipe(p,220); assert.equal(await p.evaluate(()=>__game.s.tabSeen[2]),false);
});
test('phone reveal scrolls through cards and retains Collect',async()=>{
  const p=await game(320,568);
  await p.evaluate(()=>{ __game.s.xp=2; __game.s.seen[0].fill(true); });
  await p.tap('#cardsbtn');
  const grid=p.locator('.flipgrid');
  assert.ok(await grid.evaluate(g=>g.scrollWidth>g.clientWidth));
  await swipe(p,200);
  await p.waitForFunction(()=>document.querySelector('.deal-nav output').textContent==='2 / 3');
  await p.tap('.deal-nav button:first-child');
  await p.waitForFunction(()=>document.querySelector('.deal-nav output').textContent==='1 / 3');
  await p.tap('.reveal .wide'); assert.equal(await grid.count(),0);
});
test('desktop keeps expanded controls',async()=>{
  const p=await game(1280,800);
  assert.ok(await p.locator('#fpowers').isVisible());
  assert.equal(await p.locator('#powerToggle').isVisible(),false);
});
