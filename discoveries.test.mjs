import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from './src/game.js';
const start = (n=10) => {
  const s=G.newState(); s.noAch=true; s.cur[0]=G.D(1e6);
  G.buy(s,0,0,n); s.cur[0]=G.D(0); return s;
};
test('manual until purchase ten, including bulk buys, no repeated Prometheus',()=>{
  const s=start(9); assert.equal(G.isAuto(s,0,0),false);
  s.cur[0]=G.D(1e6); G.buy(s,0,0,5); G.buy(s,0,0);
  assert.equal(s.cards.c0_0,1); assert.equal(s.xp,0);
  delete s.cards.c0_0;
  assert.equal(G.load(JSON.parse(G.serialize(s))).cards.c0_0,1);
});
test('manual click still produces one cycle',()=>{
  const s=start(1); G.startCycle(s,0,0); G.tick(s,2); assert.equal(s.cur[0].toNumber(),1);
});
test('critical awards a real burst once, expected rate while away',()=>{
  const s=start(); s.cards.spark=1;
  G.tick(s,1,()=>0); assert.equal(G.takeCritical(s).amount.toNumber(),50);
  assert.equal(G.takeCritical(s),null); G.tick(s,1,()=>.9);
  assert.equal(s.cur[0].toNumber(),60); assert.equal(G.energyRate(s).toNumber(),12);
  G.catchUp(s,s.t+120000); assert.equal(s.earned[0].toNumber(),1500);
});
test('tenth pack delivers a breakthrough, including across reload and prestige',()=>{
  let s=start(); for(let j=0;j<9;j++) G.adPack(s,()=>.8);
  s=G.load(JSON.parse(G.serialize(s))); s.earned[G.AI]=G.D(1e6); G.prestige(s);
  assert.equal(G.packsUntilLegendary(s),1);
  s.xp=G.pullCost(s); const pack=G.openPulls(s,()=>.8);
  assert.ok(pack.some(g=>G.CARD[g.id].rarity==='legendary')); assert.equal(G.packsUntilLegendary(s),10);
});
test('specialists help one resource, synergy requires the full set',()=>{
  const s=start(); s.cards.dynamo=1; assert.equal(G.energyRate(s).toNumber(),20);
  assert.equal(G.unitMult(s,1,0).toNumber(),1);
  s.cards.c0_2=s.cards.c0_3=1; assert.ok(G.energyRate(s).gt(20));
});
test('achievements unlock one permanent copy and respect previously completed goals',()=>{
  const s=start(); delete s.noAch;
  s.earned[0]=G.D(250); s.ach={mile5:1,units1m:1,research10:1,space:1};
  G.checkAchievements(s); G.checkAchievements(s);
  for (const id of ['spark','pyramid','collider','library','apollo']) assert.equal(s.cards[id],1);
  assert.equal(G.offlineHours(s),10);
  assert.equal(G.adPack(s,()=>0).length,4);
  s.units[0][0]=G.D(200); assert.equal(G.claimXP(s,0,0),5);
  s.cur[0]=G.unlockCost(s,G.DIRT);
  const expected=G.energyRate(s).mul(60).floor();
  G.unlockTab(s,G.DIRT); assert.ok(s.cur[0].eq(expected));
});
test('all grades are reachable, a natural hit restarts the guarantee, and exhausted pools stop',()=>{
  const s=start(); s.tabSeen.fill(true); s.dryPacks=6;
  const natural=G.adPack(s,()=>.212);
  assert.equal(G.CARD[natural[0].id].rarity,'mythic');
  assert.equal(G.packsUntilLegendary(s),10);
  for (const [r,grade] of [[0,'rare'],[.16,'legendary'],[.195,'epic'],[.6,'common']])
    assert.equal(G.CARD[G.pullCard(s,()=>r).id].rarity,grade);
  for(const c of G.CARDS) s.cards[c.id]=G.copiesFor(G.MAX_CARD_LEVEL);
  assert.equal(G.packsUntilLegendary(s),null); assert.deepEqual(G.adPack(s),[]);
});
test('discounts, efficiency and global effects apply once per resource',()=>{
  const s=start(), price=G.unitCost(s,0,0);
  s.cards.wheel=s.cards.transistor=s.cards.gravity=s.cards.relativity=1;
  assert.ok(G.unitCost(s,0,0).eq(price.mul(.85))); assert.equal(G.chainIn(s,G.CHIP),1.8);
  assert.equal(G.cycleTime(s,0,0),.5); assert.equal(G.energyRate(s).toNumber(),40);
  G.tick(s,.5); assert.equal(s.cur[0].toNumber(),20);
  assert.equal(G.unitMult(s,0,1).toNumber(),1);
  s.cards.internet=1; assert.ok(G.energyRate(s).gt(40));
  s.cards.electricity=s.cards.simulation=1;
  assert.equal(G.critPower(s),7); assert.equal(G.critChance(s,G.DIRT),.07);
  s.cards.evolution=s.cards.learning=s.cards.singularity=1;
  assert.ok(G.unitMult(s,G.AI,0).gt(G.unitMult(s,G.DIRT,0)));
  s.earned[G.AI]=G.D(90000); assert.equal(G.prestigeGain(s).toNumber(),15);
});
test('a critical cannot manufacture Ore without Dirt',()=>{
  const s=start(); s.tabSeen[G.ORE]=true; s.cards.c2_0=s.cards.electricity=1;
  s.units[G.ORE][0]=G.D(10); s.cur[G.DIRT]=G.D(4); G.tick(s,1,()=>0);
  assert.equal(s.cur[G.ORE].toNumber(),2); assert.equal(s.cur[G.DIRT].toNumber(),0);
});

test('a Water Wheel completes Prometheus and Keeper of the Flame at nine bought plus one produced',()=>{
  const s=start(9);s.noAch=false;
  const price=G.unitCost(s,0,0);
  s.units[0][1]=G.D(1);G.startCycle(s,0,1);G.tick(s,3);
  assert.equal(s.cards.c0_0,1);
  assert.ok(s.ach.firekeeper);
  assert.equal(s.bought[0][0],9);
  assert.ok(G.unitCost(s,0,0).eq(price));
  assert.equal(s.earned[0].toNumber(),0);
  G.tick(s,1);
  assert.ok(s.earned[0].gte(10));
});

test('production alone grants missing automation once across all eras and producible tiers',()=>{
  for(let i=0;i<G.NT;i++) for(let k=0;k<G.TIERS-1;k++) {
    const s=G.newState();s.tabSeen.fill(true);s.noAch=true;
    s.units[i][k+1]=G.D(10);G.startCycle(s,i,k+1);
    G.tick(s,G.cycleTime(s,i,k+1)+.01);
    const id=G.cardId(i,k);
    assert.equal(s.cards[id],1,id);
    assert.equal(s.bought[i][k],0);
    G.startCycle(s,i,k+1);G.tick(s,G.cycleTime(s,i,k+1)+.01);
    assert.equal(s.cards[id],1);
    assert.equal(s.pulls.filter(x=>x.id===id).length,1);
  }
});

test('existing saves grant missing founders by whole units, preserving owned cards',()=>{
  const s=G.newState();s.units[1][0]=G.D(10);s.units[2][0]=G.D(9.99);
  s.units[3][0]=G.D(11);s.cards.c3_0=3;
  const loaded=G.load(JSON.parse(G.serialize(s)));
  assert.equal(loaded.cards.c1_0,1);
  assert.equal(loaded.cards.c2_0,undefined);
  assert.equal(loaded.cards.c3_0,3);
  assert.equal(loaded.discoveries,true);
  assert.equal(G.load(JSON.parse(G.serialize(loaded))).cards.c1_0,1);
});
