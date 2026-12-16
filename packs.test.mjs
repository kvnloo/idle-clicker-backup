import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from './src/game.js';
const fixture = () => { const s=G.newState(); s.noAch=true; s.seen[0].fill(true); s.xp=G.pullCost(s); return s; };
for (const [label, open] of [['XP',G.openPulls],['ad',G.adPack],['legacy',G.openPack]]) {
  test(`${label} pack exhausts distinct cards before repeats; copies recur across packs`,()=>{
    const s=fixture(); if(label==='legacy') s.xp=G.packCost(s);
    const first=open(s,()=>0); assert.equal(first.length,G.PACK_SIZE); assert.equal(new Set(first.map(g=>g.id)).size,G.PACK_SIZE);
    if(label!=='legacy') assert.equal(first[0].id,G.FIRST_CARD);
    const before = {...s.cards};
    s.xp=label==='legacy'?G.packCost(s):G.pullCost(s);
    let roll=0; const next=open(s,()=>label!=='legacy' && roll++%2===0 ? .61 : 0); assert.equal(new Set(next.map(g=>g.id)).size,G.PACK_SIZE);
    assert.ok(next.some(g=>before[g.id] && s.cards[g.id]===before[g.id]+1));
  });
}
test('ad pack preserves rarity roll and falls back to unused common identities',()=>{
  const s=fixture(); s.tabSeen[G.ORE]=true; s.cards[G.FIRST_CARD]=1;
  const pack=G.adPack(s,()=>0); assert.equal(G.CARD[pack[0].id].rarity,'rare'); assert.equal(new Set(pack.map(g=>g.id)).size,3);
});
test('ad pack allows repeats with a one-card pool but never exceeds max level',()=>{
  const s=G.newState(); s.cards[G.FIRST_CARD]=G.copiesFor(G.MAX_CARD_LEVEL)-1;
  assert.deepEqual(G.adPack(s,()=>0).map(g=>g.id),[G.FIRST_CARD]);
  const fresh=G.newState(); assert.deepEqual(G.adPack(fresh,()=>0).map(g=>g.id),Array(3).fill(G.FIRST_CARD));
});
for (const [label, open] of [['XP',G.openPulls],['ad',G.adPack],['single',s=>[G.pullCard(s,()=>.99)]]]) {
  test(label+' still guarantees an unowned Prometheus after another founder',()=>{
    const s=fixture();s.cur[0]=G.D(1e6);
    G.buy(s,0,1,10);
    assert.equal(s.cards.c0_1,1);
    assert.equal(open(s,()=>.99)[0].id,G.FIRST_CARD);
    assert.equal(s.cards.c0_0,1);
  });
}
