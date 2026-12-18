// Run with Playwright installed against a checkout or an unpacked web release.
const { chromium } = require('playwright');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => browser.close());
async function game(width=390, height=844, host='game.invalid') {
  const p = await browser.newPage({ viewport:{width,height}, hasTouch:true, isMobile:true, serviceWorkers:"block" });
  p.setDefaultTimeout(3500);
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== host || r.request().method() !== 'GET') return r.abort();
    return r.fulfill({path:path.join(process.argv[2] || process.cwd(), u.pathname==='/'?'index.html':u.pathname)});
  });
  await p.goto(`https://${host}/`);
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
      assert.equal(await p.evaluate(()=>__game.s.bought[0][0]),1,w+' after '+id);
      if (id==='#b0_0') await p.waitForFunction(()=>document.querySelector('#cy0_0').classList.contains('tut-hl'));
    }
    assert.equal(await p.evaluate(()=>scrollY),0);
    assert.ok(await p.evaluate(()=>__game.s.run[0][0] || __game.s.earned[0].gt(0)));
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
  // Wait for native momentum scrolling to settle before tapping back.
  await grid.evaluate(g=>g.addEventListener('scrollend',()=>g.dataset.settled='yes',{once:true}));
  await swipe(p,200);
  await p.waitForFunction(()=>document.querySelector('.flipgrid').dataset.settled==='yes');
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
test('a delayed native click after touch release buys exactly once',async()=>{
  const p=await game();
  const count=await p.evaluate(async()=>{
    const b=document.querySelector('#b0_0'), r=b.getBoundingClientRect();
    for (const type of ['pointerdown','pointerup']) b.dispatchEvent(new PointerEvent(type,{
      pointerType:'touch',bubbles:true,clientX:r.left+10,clientY:r.top+10
    }));
    await new Promise(resolve=>setTimeout(resolve,50));
    b.click();
    return __game.s.bought[0][0];
  });
  assert.equal(count,1);
});
test('a second touch outside the pane cancels resource navigation',async()=>{
  const p=await game();
  await p.evaluate(()=>{
    __game.s.tabSeen[1]=true;
    const pane=document.querySelector('#panes'), header=document.querySelector('#hdr');
    const touch=(identifier,target,clientX)=>new Touch({identifier,target,clientX,clientY:180});
    const first=touch(1,pane,300), second=touch(2,header,50);
    const fire=(target,type,touches,changed)=>target.dispatchEvent(
      new TouchEvent(type,{bubbles:true,touches,changedTouches:[changed]}));
    fire(pane,'touchstart',[first],first);
    fire(header,'touchstart',[first,second],second);
    fire(header,'touchend',[first],second);
    fire(pane,'touchend',[],touch(1,pane,70));
  });
  assert.ok(await p.locator('#pane0').isVisible());
});
test('Singularity keeps the rebuild running after a phone reload',async()=>{
  const p=await game();
  await p.evaluate(()=>{
    const {s,G}=__game;
    s.earned[G.ENERGY]=G.D(1e14);
    s.tabSeen[1]=true;
    s.bought[0][0]=9;
    s.units[0][0]=G.D(9);
  });
  p.on('dialog',dialog=>dialog.accept());
  await p.locator('#menu').tap();
  await p.locator('#prestige').tap();
  await p.waitForFunction(()=>__game.s.prestiges===1);
  await p.reload();
  await p.waitForFunction(()=>window.__game?.s.earned[0].gt(0));
  assert.ok(await p.evaluate(()=>__game.s.tabSeen[1] && __game.s.bought[0][0]===0));
  await p.close();
});
test('a purchase lights the landscape and ten fires build the settlement',async()=>{
  const p=await game();
  assert.equal(await p.locator('.panorama').count(),1);
  assert.equal(await p.locator('.panorama .flame').count(),0);
  await p.tap('#b0_0');
  assert.equal(await p.locator('.panorama .flame').count(),1);
  await p.evaluate(()=>{const {G,s}=__game;s.cur[0]=G.D(10000);G.buy(s,0,0,9);G.buy(s,0,1);__game.setTab(0)});
  assert.ok(await p.locator('.panorama .village').count());
  assert.ok(await p.locator('.panorama .spin').count());
  await p.close();
});
test('changing eras keeps one stable panorama and shows the space scene',async()=>{
  const p=await game(1280,800);
  await p.evaluate(()=>{__game.s.tabSeen.fill(true);__game.setTab(7)});
  assert.equal(await p.locator('#pane7 .panorama .orbit').count(),1);
  assert.ok(await p.evaluate(()=>{
    const svg=document.querySelector('.panorama svg');
    __game.setTab(7);
    return svg===document.querySelector('.panorama svg');
  }));
  await p.close();
});
test('production illustrations animate and respect reduced effects',async()=>{
  const p=await game();
  await p.tap('#b0_0');
  assert.ok(await p.locator('#r0_0 .flame').count());
  const flame=p.locator('#r0_0 .flame');
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#r0_0 .flame')).transform!=='none');
  const before=await flame.evaluate(el=>getComputedStyle(el).transform);
  await p.waitForFunction(old=>getComputedStyle(document.querySelector('#r0_0 .flame')).transform!==old,before);
  assert.ok(await p.evaluate(()=>document.querySelector('.panorama').getAnimations({subtree:true}).length>0));
  await p.evaluate(()=>document.querySelector('#fxbtn').click());
  assert.equal(await p.evaluate(()=>document.querySelector('.panorama').getAnimations({subtree:true}).length),0);
  await p.close();
});

test('each non-Energy tab spawns its own workers and equipment when bought',async()=>{
  const p=await game();
  for(let i=1;i<8;i++){
    const counts=await p.evaluate(i=>{
      const {G,s,setTab}=__game;
      s.tabSeen.fill(true);s.cur[0]=G.D('1e100');setTab(i);
      const count=()=>document.querySelectorAll('.panorama .worker').length;
      const before=count();
      G.buy(s,i,0,1);setTab(i);
      const first=count();
      G.buy(s,i,0,9);G.buy(s,i,1);setTab(i);
      return [before,first,count(),document.querySelectorAll('.panorama .equipment').length,
        document.querySelector('.panorama').dataset.tab];
    },i);
    assert.deepEqual(counts,[0,1,3,1,String(i)]);
  }
  await p.close();
});
test('Dirt keeps its own scene after Space opens, including on reload',async()=>{
  const p=await game();
  await p.evaluate(()=>{
    const {G,s}=__game;s.cur[0]=G.D('1e100');s.tabSeen.fill(true);
    G.buy(s,1,0,1);localStorage.setItem('dirt-to-ai-v9',G.serialize(s));
  });
  await p.reload();
  await p.evaluate(()=>__game.setTab(1));
  assert.equal(await p.locator('.panorama .shovel').count(),1);
  assert.equal(await p.locator('.panorama .orbit').count(),0);
  await p.close();
});
test('production advances between ticks and a manual bar stops after one cycle',async()=>{
  const p=await game();
  await p.tap('#b0_0');
  await p.tap('#cy0_0');
  const samples=await p.evaluate(async()=>{
    const fill=document.getElementById('cyf0_0'),widths=[];
    for(let i=0;i<15;i++){
      await new Promise(requestAnimationFrame);
      widths.push(Math.round(fill.getBoundingClientRect().width));
    }
    return widths;
  });
  assert.ok(new Set(samples).size>8,samples.join(','));
  await p.waitForFunction(()=>!__game.s.run[0][0]);
  assert.equal(await p.locator('#cyf0_0').evaluate(el=>el.getBoundingClientRect().width),0);
  await p.close();
});

test('manual units do not advertise passive income or a purchase countdown',async()=>{
  const p=await game();
  await p.tap('#b0_0');
  assert.equal(await p.textContent('#erate'),'+0/s');
  assert.doesNotMatch(await p.textContent('#b0_1 em'),/:/);
  await p.evaluate(()=>{
    const {G,s,setTab}=__game;
    s.tabSeen[1]=true;s.cur[0]=G.D(10000);G.buy(s,1,0,9);setTab(1);
  });
  assert.match(await p.textContent('#intro1'),/\+0\/s/);
  await p.evaluate(()=>{__game.s.mastered[1][0]=true;__game.setTab(1)});
  assert.match(await p.textContent('#intro1'),/\+[1-9]/);
  await p.close();
});

test('breakthroughs remain readable during ticks and new research',async()=>{
  const p=await game();
  await p.evaluate(()=>{
    const {s,G,setTab}=__game;
    G.applyBreakthrough(s,{kind:'all',mult:1.5,name:'Scaling law',desc:'All production x1.5'});
    setTab(0);
    document.querySelector('#bonus0 summary').click();
    G.applyBreakthrough(s,{kind:'energy',mult:2,name:'Room-temp superconductor',desc:'⚡ production x2'});
    setTab(0);
  });
  await p.waitForTimeout(280);
  assert.equal(await p.locator('#bonus0[open] li').count(),2);
  await p.close();
});

test('each resource shows its next bonus, actual progress and completion',async()=>{
  const p=await game(320,568);
  for(let i=1;i<8;i++) {
    const result=await p.evaluate(i=>{
      const {s,G,setTab}=__game;
      s.tabSeen.fill(true);
      const ms=G.MILESTONES.filter(m=>m.i===i);
      return [500,1000,1e9].map((value,j)=>{
        s.earned[i]=G.D(value);setTab(i);
        const goal=document.querySelector('#pane'+i+' progress'), m=ms[j];
        return [goal?.parentElement.textContent.includes(m.name),goal?.parentElement.textContent.includes(m.desc),goal?.position];
      });
    },i);
    assert.deepEqual(result,[[true,true,.5],[true,true,.001],[true,true,1]]);
  }
  await p.close();
});

test('a payout clears the unit details on a narrow phone',async()=>{
  const p=await game(320,568);
  await p.tap('#b0_0');await p.tap('#cy0_0');
  await p.waitForSelector('#c0_0 .fl');
  await p.waitForTimeout(160);
  assert.ok(await p.evaluate(()=>{
    const a=document.querySelector('#c0_0 .fl').getBoundingClientRect();
    const b=document.querySelector('#c0_0 .mid').getBoundingClientRect();
    return a.left>=0 && a.right<=b.left;
  }));
  await p.close();
});

test('mobile achievements leave header controls visible',async()=>{
  const p=await game(320,568);
  await p.tap('#b0_0');
  await p.waitForSelector('.achievement.in');
  assert.ok(await p.evaluate(()=>document.querySelector('.achievement').getBoundingClientRect().top>=document.getElementById('hdr').getBoundingClientRect().bottom));
  await p.close();
});

test('late game prices and desktop tab labels fit their controls',async()=>{
  for (const [w,h] of [[1280,800],[320,568],[844,390],[768,1024]]) {
    const p=await game(w,h);
    await p.evaluate(()=>{
      document.querySelector('.tut-skip')?.click();
      const {s,G,setTab}=__game;
      s.tabSeen.fill(true);
      s.cur[0]=G.D('1.234e110');
      s.units[0][0]=G.D('1e90');
      setTab(6);
      document.querySelector('#modemax').click();
    });
    const clipped=await p.evaluate(()=>[...document.querySelectorAll('#tabs .tn,#b6_0')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent));
    assert.deepEqual(clipped,[],String(w));
    await p.close();
  }
});

test('the next unlock tracks the energy balance, including after a purchase',async()=>{
  const p=await game();
  const progress=()=>p.locator('#tab1').evaluate(b=>parseFloat(b.style.getPropertyValue('--paid')));
  assert.equal(await progress(),1);
  await p.tap('#b0_0');
  assert.ok(Math.abs(await progress()-.6)<.001);
  await p.close();
});

test('an empty supply chain does not announce phantom production',async()=>{
  const p=await game();
  await p.evaluate(()=>{
    document.querySelector('.tut-skip')?.click();
    const {G,s,setTab}=__game;
    s.tabSeen.fill(true);s.cur[0]=G.D('1e15');
    G.buy(s,2,0,1);G.startCycle(s,2,0);setTab(2);
    G.tick(s,1.1);setTab(2);
  });
  assert.equal(await p.locator('#c2_0 .fl').count(),0);
  assert.match(await p.textContent('#cyt2_0'),/\+0 Ore/);
  await p.close();
});

test('a newly earned bonus is confirmed once and previous milestones stay quiet on entry',async()=>{
  const p=await game();
  await p.evaluate(()=>{
    const {s,G,setTab}=__game;
    s.tabSeen.fill(true);s.earned[1]=G.D(995);setTab(1);
    s.earned[1]=G.D(1004);setTab(1);
  });
  const badge=p.locator('#goal1 .earned');
  assert.equal(await badge.count(),1);
  assert.match(await badge.textContent(),/✓ Biofuel.*production x1.5/);
  await badge.waitFor({state:'hidden',timeout:3400});
  assert.match(await p.locator('#goal1').textContent(),/Peat Bricks/);
  await p.evaluate(()=>{
    const {s,G,setTab}=__game;
    setTab(0);s.earned[1]=G.D(1e6);setTab(1);
  });
  assert.equal(await p.locator('#goal1 .earned:visible').count(),0);
  await p.close();
});

test('fractional bonuses remain visible on Energy and unit multipliers',async()=>{
  const p=await game();
  await p.tap('#b0_0');
  await p.waitForSelector('.achievement.in');
  assert.equal(await p.textContent('#m0_0'),'x1.02');
  await p.evaluate(()=>{
    const {G,s,setTab}=__game;
    s.tabSeen[1]=true;s.earned[1]=G.D(1000);setTab(0);
  });
  assert.equal(await p.textContent('#emult b'),'x1.5');
  assert.match(await p.textContent('#fhint'),/production x1\.5/);
  assert.match(await p.locator('#m0_0').getAttribute('title'),/⚡ x1\.5/);
  await p.close();
});

test('produced Campfires advance the ownership label and automate at ten',async()=>{
  const p=await game(320,568);
  await p.evaluate(()=>{
    document.querySelector('.tut-skip')?.click();
    const {s,G,setTab}=__game;
    s.cur[0]=G.D(1000);G.buy(s,0,0,8);G.buy(s,0,1);
    G.startCycle(s,0,1);G.tick(s,3.01);setTab(0);
  });
  assert.match(await p.textContent('#d0_0'),/9\/10 owned · Unlock Prometheus/);
  await p.evaluate(()=>{
    const {s,G,setTab}=__game;
    G.startCycle(s,0,1);G.tick(s,3.01);setTab(0);
  });
  assert.match(await p.textContent('#d0_0'),/Lv1 auto/);
  assert.equal(await p.evaluate(()=>__game.s.bought[0][0]),8);
  await p.close();
});

test('locked achievements keep full titles and show live progress toward illustrated cards',async()=>{
  const p=await game(320,568);
  await p.tap('#trophy');
  const spark=p.locator('#achpanel .ach').first();
  assert.match(await spark.locator('b').textContent(),/First Spark/);
  assert.match(await p.locator('#achpanel .ach').nth(1).textContent(),/Keeper of the Flame/);
  await p.evaluate(()=>{
    const {s,G,setTab}=__game;
    s.earned[0]=G.D(125);s.units[0][0]=G.D(8);setTab(0);
  });
  assert.equal(await spark.locator('progress').evaluate(b=>b.position),.5);
  assert.equal(await p.locator('#achpanel .ach').nth(1).locator('progress').evaluate(b=>b.position),.8);
  await p.waitForFunction(()=>document.querySelector('#achpanel img')?.naturalWidth>0);
  await p.evaluate(()=>{
    const {s,G,setTab}=__game;
    s.earned[0]=G.D(250);G.tick(s,0);setTab(0);
  });
  assert.ok(await spark.evaluate(b=>b.classList.contains('got')));
  assert.equal(await p.locator('#achmodal .modal').evaluate(m=>m.scrollWidth<=m.clientWidth),true);
  await p.close();
});

test('Singularity shows real thresholds, both routes and the permanent production change',async()=>{
  const p=await game();
  await p.tap('#menu');
  for(const [i,threshold] of [[0,9e12],[6,2590]]) {
    await p.evaluate(([i,n])=>{
      const {s,G,setTab}=__game;
      s.earned.fill(G.D(0));s.earned[i]=G.D(n-1);setTab(0);
    },[i,threshold]);
    assert.ok(await p.isDisabled('#prestige'));
    if (i===0) assert.match(await p.textContent("#legacy-progress"), /<9\.00 T/);
    assert.equal(await p.locator('#legacy-progress progress').nth(i===0?0:1).evaluate(b=>b.max),threshold);
    await p.evaluate(i=>{
      const {s,G,setTab}=__game;
      s.earned[i]=s.earned[i].add(1);setTab(0);
    },i);
    assert.ok(await p.isEnabled('#prestige'));
    assert.match(await p.textContent('#legacy-progress'),/x1 → x1\.27/);
  }
  await p.close();
});

test('confirmed Singularity collects outstanding XP exactly once, including Library carry',async()=>{
  const p=await game(320,568);
  await p.evaluate(()=>{
    document.querySelector('.tut-skip')?.click();
    const {G,s,setTab}=__game;
    s.xp=1;s.xpQuarters=3;s.cards.library=1;s.units[0][0]=G.D(25);
    s.units[1][0]=G.D(50);s.tabSeen[1]=true;s.earned[0]=G.D(1e14);
    setTab(1);
  });
  await p.tap('#menu');
  p.once('dialog',d=>d.dismiss());
  await p.tap('#prestige');
  assert.deepEqual(await p.evaluate(()=>[__game.s.xp,__game.G.totalPending(__game.s)]),[1,3]);
  p.once('dialog',d=>d.accept());
  await p.tap('#prestige');
  assert.deepEqual(await p.evaluate(()=>[__game.s.xp,__game.s.xpQuarters,__game.G.totalPending(__game.s)]),[5,2,0]);
  assert.ok(await p.isHidden('#setmodal'));
  await p.reload();
  await p.waitForFunction(()=>window.__game);
  assert.equal(await p.evaluate(()=>__game.s.xp),5);
  await p.close();
});

test('recent cards and notifications continue after the 200th card',async()=>{
  const p=await game();
  await p.evaluate(()=>{
    const {s,G,setTab}=__game;
    s.pulls=Array.from({length:200},()=>({id:'c0_0',level:1}));
    s.cards.c0_0=1;setTab(0);document.querySelector('#cardsbtn').click();
    document.querySelectorAll('.ctoast').forEach(t=>t.remove());
    s.cur[0]=G.D(1e6);G.buy(s,0,0,1);G.buy(s,0,1,10);setTab(0);
  });
  assert.match(await p.textContent('#packres'),/Vitruvius/);
  assert.equal(await p.locator('.ctoast').filter({hasText:'Vitruvius'}).count(),1);
  await p.close();
});

async function rewardBurst(width=320,height=568) {
  const p=await game(width,height);
  await p.tap('#b0_0');
  await p.evaluate(()=>{
    document.querySelector('.tut-skip')?.click();
    const {s,G,setTab}=__game;
    s.cur[0]=G.D(1e14);
    for(let k=0;k<6;k++)s.units[0][k]=G.D(11);
    G.tick(s,.1);setTab(0);
  });
  await p.waitForTimeout(550);
  return p;
}

test('overlapping achievement waves report the combined bonus once',async()=>{
  const p=await rewardBurst();
  const earned=await p.evaluate(()=>Object.keys(__game.s.ach).length);
  assert.ok(earned>=7);
  assert.equal(await p.locator('.achievement').count(),1);
  assert.ok((await p.textContent('.achievement')).includes('+'+2*earned+'%'));
  await p.close();
});

test('simultaneous founders share a portrait strip and retain every card',async()=>{
  const p=await rewardBurst(1280,800);
  assert.equal(await p.locator('.ctoast').count(),1);
  assert.equal(await p.locator('.ctoast img').count(),3);
  assert.ok((await p.textContent('.ctoast')).includes('6'));
  assert.equal(await p.evaluate(()=>__game.s.pulls.length),6);
  await p.close();
});

test('reward bursts leave phone production and purchase controls visible',async()=>{
  for(const [w,h] of [[320,568],[568,320],[844,390]]) {
    const p=await rewardBurst(w,h);
    assert.ok(await p.evaluate(()=>{
      const bounds=id=>document.querySelector(id).getBoundingClientRect();
      return [...document.querySelectorAll('.ctoast,.achievement')].every(t=>{
        const r=t.getBoundingClientRect();
        const clear=button=>r.bottom<=button.top || r.right<=button.left || r.left>=button.right || r.top>=button.bottom;
        return r.top>=bounds('#hdr').bottom && clear(bounds('#cy0_0')) && clear(bounds('#b0_0')) &&
          r.left>=0 && r.right<=innerWidth && getComputedStyle(t).pointerEvents==='none';
      });
    }));
    await p.close();
  }
});

test('tier XP appearing and being claimed leaves phone tap targets in place',async()=>{
  // In a checkout, localhost selects the simulated ad provider, so the Watch ad button is shown as well.
  for (const host of ['game.invalid','localhost']) for (const [w,h] of [[320,568],[390,844],[568,320],[844,390]]) {
    const p=await game(w,h,host), at0=`${host} ${w}x${h}`;
    await p.evaluate(()=>{ document.querySelector('.tut-skip')?.click(); const {s,G,setTab}=__game; s.noAch=true; s.cur[0]=G.D(1e7); G.buy(s,0,0,24); G.buy(s,0,1,1); s.pulls=[]; setTab(0); });
    // Release builds pin their own provider, so record which layout this run covers instead of assuming it.
    const ads=await p.locator('#adboost').isVisible(), at=`${at0} ads ${ads?'on':'off'}`;
    const ids=['#b0_0','#cy0_0','#b0_1','#tabs','#cardsbtn','#menu'], boxes=()=>Promise.all(ids.map(id=>p.locator(id).boundingBox()));
    const before=await boxes(), scroll=await p.evaluate(()=>scrollY);
    // Start the Water Wheel without letting Playwright scroll it into view; the 25th Campfire it makes adds tier XP.
    await p.evaluate(()=>document.querySelector('#cy0_1').click());
    await p.waitForSelector('#claimall:visible',{timeout:8000});
    assert.equal(await p.evaluate(()=>scrollY),scroll,at);
    const shown=await boxes(), claim=await p.locator('#claimall').boundingBox();
    ids.forEach((id,n)=>{ assert.equal(shown[n].y,before[n].y,`${at} ${id} moved when XP appeared`); if (id!=='#tabs') assert.equal(shown[n].x,before[n].x,`${at} ${id} moved sideways`); });
    assert.ok(claim.height>=44 && claim.width>=44,`${at} claim button is a full tap target`);
    assert.ok(await p.evaluate(({x,y,width,height})=>document.elementFromPoint(x+width/2,y+height/2).closest('#claimall')!==null,claim),`${at} claim button is not covered`);
    const xp=await p.evaluate(()=>__game.s.xp);
    await p.tap('#claimall');
    assert.ok(await p.evaluate(x=>__game.s.xp>x,xp),`${at} claim still collects XP`);
    await p.waitForSelector('#claimall',{state:'hidden'});
    const claimed=await boxes();
    ids.forEach((id,n)=>assert.equal(claimed[n].y,before[n].y,`${at} ${id} moved after claiming`));
    await p.close();
  }
});

test('landscape phones keep every era title on one line beside a visible panorama',async()=>{
  for (const [w,h] of [[568,320],[844,390]]) {
    const p=await game(w,h);
    await p.evaluate(()=>{ document.querySelector('.tut-skip')?.click(); const {s,G}=__game; s.noAch=true; s.tabSeen.fill(true); s.cur[0]=G.D('1e110'); });
    for (let k=0;k<8;k++) {
      await p.evaluate(k=>__game.setTab(k),k);
      const m=await p.evaluate(k=>{ const era=document.querySelector(`#pane${k} .era`), box=era.querySelector(':scope > div:last-child'), h1=box.querySelector('h1');
        const e=era.getBoundingClientRect(), b=box.getBoundingClientRect(), lh=parseFloat(getComputedStyle(h1).lineHeight)||h1.getBoundingClientRect().height;
        return {cover:(b.width*b.height)/(e.width*e.height), lines:Math.round(h1.getBoundingClientRect().height/lh), title:h1.textContent, inside:b.right<=e.right+0.5, clipped:h1.scrollWidth>h1.clientWidth}; },k);
      assert.equal(m.lines,1,`${w}x${h} ${m.title} wraps`);
      assert.equal(m.clipped,false,`${w}x${h} ${m.title} is cut off`);
      assert.ok(m.inside,`${w}x${h} ${m.title} overflows the panorama`);
      assert.ok(m.cover<0.3,`${w}x${h} ${m.title} covers ${(100*m.cover).toFixed(0)}% of the panorama`);
    }
    await p.close();
  }
});

test('Energy shows the nearest milestone once a milestone resource is unlocked',async()=>{
  for (const [w,h] of [[320,568],[844,390],[1280,800]]) {
    const p=await game(w,h), at=`${w}x${h}`, goal=p.locator('#goal0');
    await p.evaluate(()=>document.querySelector('.tut-skip')?.click());
    assert.equal(await goal.isVisible(),false,`${at} hidden before Dirt`);
    await p.evaluate(()=>{ const {s,G,setTab}=__game; s.noAch=true; s.tabSeen[1]=true; s.earned[1]=G.D(400); s.earned[2]=G.D(10); s.tabSeen[2]=true; setTab(0); });
    await p.waitForFunction(()=>/Biofuel/.test(document.querySelector('#goal0').textContent));
    const text=await goal.textContent();
    assert.match(text,/🏁 Biofuel · ⚡ production x1\.5/,at); assert.match(text,/400 \/ 1\.00 K Dirt/,at);
    assert.equal(await p.evaluate(()=>document.querySelector('#goal0 progress').value),400,at);
    // Nearest wins: Ore at 900/1K overtakes Dirt at 400/1K.
    const buy=await p.locator('#b0_0').boundingBox();
    await p.evaluate(()=>{ __game.s.earned[2]=__game.G.D(900); });
    await p.waitForFunction(()=>/Steel Pipes/.test(document.querySelector('#goal0').textContent));
    assert.match(await goal.textContent(),/900 \/ 1\.00 K Ore/,at);
    assert.deepEqual(await p.locator('#b0_0').boundingBox(),buy,`${at} Buy stays put when the goal changes`);
    await p.close();
  }
});
test('panorama crews pause while their era is idle and resume when production restarts',async()=>{
  const p=await game();
  const state=()=>p.evaluate(()=>{
    const pano=document.querySelector('.panorama'), swing=pano.querySelector('.worker .swing');
    const anims=el=>el.getAnimations().map(a=>a.playState);
    return {idle:pano.classList.contains('idle'), swing:swing?anims(swing):[], birds:[...pano.querySelectorAll('.birds,.water')].flatMap(anims)};
  });
  await p.evaluate(()=>{const {G,s,setTab}=__game;s.tabSeen.fill(true);s.cur[0]=G.D('1e100');G.buy(s,1,0,3);setTab(1)});
  assert.equal(await p.evaluate(()=>__game.G.isRunning(__game.s,1,0)),false,'precondition: Ore unit waits for a tap');
  let st=await state();
  assert.equal(st.idle,true); assert.ok(st.swing.length && st.swing.every(x=>x==='paused'),JSON.stringify(st));
  await p.evaluate(()=>{const {G,s,setTab}=__game;G.startCycle(s,1,0);setTab(1)});
  await p.waitForFunction(()=>!document.querySelector('.panorama').classList.contains('idle'));
  st=await state();
  assert.ok(st.swing.every(x=>x==='running'),JSON.stringify(st));
  // Ambient scenery never pauses; Dirt keeps its water moving while idle.
  await p.evaluate(()=>{const {G,s,setTab}=__game;G.buy(s,0,0,1);s.run[0][0]=0;setTab(0)});
  st=await state();
  assert.ok(st.idle && st.birds.length && st.birds.every(x=>x==='running'),JSON.stringify(st));
  await p.evaluate(()=>document.querySelector('#fxbtn').click());
  assert.equal(await p.evaluate(()=>document.querySelector('.panorama').getAnimations({subtree:true}).length),0);
  await p.close();
});
test('a breakthrough names what it boosted and pulses its history without moving Buy',async()=>{
  for (const [w,h] of [[390,844],[1280,800]]) {
    const p=await game(w,h);
    await p.evaluate(()=>{const {G,s,setTab}=__game;s.cur[0]=G.D('1e60');for(let i=1;i<7;i++){G.unlockTab(s,i);s.cur[i]=G.D('1e40');}setTab(G.AI)});
    await p.evaluate(()=>{localStorage.removeItem('dta-open-logbox');document.querySelector('#logbox').open=false});
    await p.waitForTimeout(300); const box=await p.locator('#logbox').boundingBox();
    // Unaffordable research changes nothing.
    await p.evaluate(()=>{const {G,s}=__game;s.cur[G.AI]=G.D(0);document.querySelector('#research').disabled=false;document.querySelector('#research').click()});
    assert.equal(await p.evaluate(()=>document.querySelector('#logbox').open),false,`${w} unaffordable`);
    await p.evaluate(()=>{const {G,s}=__game;s.cur[G.AI]=G.D('1e40');const r=document.querySelector('#research');r.disabled=false;r.click()});
    const st=await p.evaluate(()=>{const b=document.querySelector('#logbox'),t=[...document.querySelectorAll('#toasts .toast')].pop();
      return {open:b.open,pulse:b.classList.contains('tierup'),anim:getComputedStyle(b,'::after').animationName,
        toast:t?t.querySelector('.tt').textContent+': '+t.querySelector('.td').textContent:'',visible:t?getComputedStyle(t.querySelector('.td')).display!=='none':false,
        hist:__game.s.history[0],sum:document.querySelector('#logsum').textContent}});
    assert.equal(st.pulse,true,`${w} pulses`); assert.equal(st.anim,'tierpulse'); assert.equal(st.open,false,`${w} history stays as the player left it`);
    assert.equal(st.toast,'🔬 '+st.hist,JSON.stringify(st)); assert.ok(st.visible,`${w} toast text visible`);
    assert.match(st.sum,/\(1\)/);
    // The history keeps its size, so this feedback never pushes the unit cards. (A breakthrough on this
    // tab can still add main's existing 'boosting this tab' line, which is pre-existing behaviour.)
    assert.equal((await p.locator('#logbox').boundingBox()).height,box.height,`${w} history keeps its size`);
    await p.evaluate(()=>document.querySelector('#fxbtn').click());
    await p.evaluate(()=>{const r=document.querySelector('#research');r.disabled=false;r.click()});
    assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#logbox'),'::after').animationName),'none','reduced effects');
    await p.close();
  }
});
