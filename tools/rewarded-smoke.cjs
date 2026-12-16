// Run with Playwright installed and an unpacked itch, crazy-full or crazy-basic build.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(process.argv[2]);
const {provider} = require(path.join(root,'release.json'));

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    const errors = [];
    page.setDefaultTimeout(4500);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route('**/*', r => {
      const url = new URL(r.request().url());
      if (url.hostname === 'game.invalid') {
        return r.fulfill({path:path.join(root,url.pathname === '/' ? 'index.html' : url.pathname)});
      }
      if (provider === 'adsense' && url.hostname === 'pagead2.googlesyndication.com') {
        return r.fulfill({contentType:'application/javascript',body:`
          const config = adsbygoogle[0];
          window.ready = config.onReady;
          window.adBreak = options => {
            window.requests++;
            let shown = false;
            options.beforeReward(() => { shown = true; });
            window.finish = outcome => {
              if (outcome === 'skip') options.adDismissed();
              if (outcome === 'watch') {
                if (!shown) throw new Error('Cannot complete a rewarded ad before showAdFn() is called');
                options.adViewed();
              }
              options.adBreakDone();
            };
          };`});
      }
      if (provider === 'crazygames' && url.hostname === 'sdk.crazygames.com') {
        return r.fulfill({contentType:'application/javascript',body:`
          window.CrazyGames = {SDK:{
            init: () => new Promise(resolve => { window.ready = resolve }),
            ad: { requestAd: (kind,callbacks) => {
              if (kind !== 'rewarded') throw Error(kind);
              window.requests++;
              callbacks.adStarted();
              window.finish = outcome => outcome === 'watch' ? callbacks.adFinished() : callbacks.adError('no fill');
            }}
          }};`});
      }
      errors.push(url.hostname);
      return r.abort();
    });
    await page.goto('https://game.invalid/');
    await page.waitForFunction(()=>window.__game);
    const seed=await page.evaluate(()=>{
      const {G,s}=__game;
      for (let i=0;i<G.NT;i++) {
        s.tabSeen[i]=true;
        s.units[i][0]=G.D(8-i);
        s.cards[G.cardId(i,0)]=1;
        s.cur[i]=G.D(10000);
      }
      s.t=Date.now()-600000;
      return G.serialize(s);
    });
    await page.addInitScript(raw=>{if(!sessionStorage.seeded){localStorage.setItem('dirt-to-ai-v9',raw);sessionStorage.seeded='yes'}},seed);
    await page.reload();
    const rows=page.locator('.away tbody tr'), double=page.locator('#double-ad');
    await rows.first().waitFor();
    assert.equal(await rows.count(),8);
    assert.match(await rows.locator('th').last().innerText(), /Stars/);
    if (provider === 'off') {
      assert.equal(await double.count(),0);
      await page.getByRole('button',{name:'Keep',exact:true}).click();
      await page.locator('#cardsbtn').click();
      assert.equal(await page.locator('#adpack').isVisible(),false);
    } else {
      assert.equal(await double.isDisabled(),true);
      await page.waitForFunction(()=>window.ready);
      await page.evaluate(()=>{window.requests=0;window.ready()});
      await page.waitForFunction(()=>!document.querySelector('#double-ad').disabled);
      for (const [width,height] of [[800,450],[320,640],[390,844]]) {
        await page.setViewportSize({width,height});
        assert.ok(await double.evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight), 'button visible at '+width);
        assert.ok(await rows.first().evaluate(r=>r.closest('.modal').scrollWidth<=r.closest('.modal').clientWidth));
        if (process.env.SHOTS) await page.screenshot({path:path.join(process.env.SHOTS,provider+width+'.png')});
      }
      for(const outcome of ['skip','empty','watch']) {
        await double.tap();
        await page.waitForFunction(()=>__game.Ads.isBusy());
        await page.evaluate(()=>document.getElementById('adboost').click());
        assert.equal(await page.evaluate(()=>window.requests),['skip','empty','watch'].indexOf(outcome)+1);
        const paid = await page.evaluate(async outcome=>{
          const {s}=__game, before=s.earned.slice(), gains=s.offline.gains;
          finish(outcome);finish('watch');
          await new Promise(resolve=>setTimeout(resolve,0));
          return s.earned.every((v,i)=>v.eq(outcome==='watch'?before[i].add(gains[i]):before[i]));
        },outcome);
        assert.ok(paid,outcome);
        if(outcome!=='watch') assert.equal(await page.evaluate(()=>__game.s.lastAd),0);
      }
      assert.ok(await page.evaluate(()=>__game.s.lastAd>0 && !__game.s.offline));
      await page.locator('#cardsbtn').tap();
      const pack=page.locator('#adpack');
      assert.ok(await pack.isDisabled());
      await page.evaluate(()=>{__game.s.lastAd=0});
      // Returning players may have earned cards from achievements during catch-up.
      const before = await page.evaluate(()=>({
        pulls: __game.s.pulls?.length || 0,
        copies: Object.values(__game.s.cards).reduce((a,b)=>a+b,0)
      }));
      await pack.tap();
      await page.evaluate(()=>finish('watch'));
      await page.locator('.reveal').waitFor();
      assert.deepEqual(await page.evaluate(()=>[__game.s.pulls.length,__game.s.xp,__game.s.pullsTotal]),[before.pulls+3,0,0]);
      await page.reload();
      assert.equal(await double.count(),0);
      assert.equal(await page.evaluate(()=>Object.values(__game.s.cards).reduce((a,b)=>a+b,0)),before.copies+3);
    }
    // A tab can be backgrounded and resumed repeatedly without a page reload.
    await page.evaluate(()=>{
      window.goAway=()=>{
        Object.defineProperty(document,'hidden',{value:true,configurable:true});
        document.dispatchEvent(new Event('visibilitychange'));
        __game.s.t-=180000;
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
      };
      goAway();
      goAway();
    });
    await rows.first().waitFor();
    assert.equal(await rows.count(),8);
    assert.ok(await page.evaluate(()=>__game.s.offline.sec>=360));
    await page.getByRole('button',{name:'Keep',exact:true}).click();
    await page.waitForFunction(()=>!__game.s.offline);
    assert.deepEqual(errors,[]);
    console.log(provider,'PASS');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
