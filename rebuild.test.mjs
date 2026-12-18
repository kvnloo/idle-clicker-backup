import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from './src/game.js';

function previous() {
  const s = G.newState();
  s.earned[G.AI] = G.D(1e8);
  s.tabSeen.fill(true);
  s.sensor[0] = s.sensor[1] = s.sensorOn[0] = true;
  s.bought[0][0] = 9;
  s.bought[0][11] = 1;
  s.units[0][0] = G.D(9000);
  s.units[0][11] = G.D(1);
  assert.ok(G.prestige(s));
  return s;
}
test('no Legacy means no reset or automatic production', () => {
  const s = G.newState();
  G.buy(s,0,0);
  assert.equal(G.prestige(s),false);
  G.tick(s,100);
  assert.ok(s.earned[0].eq(0));
  assert.equal(G.cycleTime(s,0,11),1200);
});
test('restart purchased types once without recording purchases, XP or tab rewards', () => {
  const s = previous();
  assert.ok(s.units[0][0].eq(1) && s.units[0][11].eq(1));
  assert.equal(s.bought[0][0],0);
  assert.equal(s.xp,0);
  assert.deepEqual(s.cards,{});
  assert.ok(s.cur[0].eq(10));
  assert.equal(G.nextTab(s),-1);
  assert.ok(G.canBuy(s,0,11));
  assert.equal(G.isAuto(s,0,1),false);
  assert.equal(G.cycleTime(s,0,1),3);
  assert.ok(!G.unitUnlocked(s,0,2));
});
test('timers, rates, and real output agree on a remembered 20 minute cycle', () => {
  const s = previous();
  const seconds = G.cycleTime(s,0,11);
  assert.ok(seconds <= 30);
  const rate = G.ratePerSec(s,0,11);
  s.noAch = true;
  G.tick(s,seconds/2);
  assert.ok(s.units[0][10].eq(0));
  G.tick(s,seconds/2);
  assert.ok(s.units[0][10].eq(rate.mul(seconds).floor()));
  assert.ok(s.earned[0].gt(0));
});
test('active and paused sensors survive along with mastery across repeated resets and saves', () => {
  const s = G.load(JSON.parse(JSON.stringify(previous())));
  assert.deepEqual(s.sensor.slice(0,2),[true,true]);
  assert.deepEqual(s.sensorOn.slice(0,2),[true,false]);
  s.earned[G.AI] = G.D(1e8);
  const before = G.cycleTime(s,0,11);
  assert.ok(G.prestige(s));
  assert.ok(s.units[0][11].eq(1));
  assert.ok(G.cycleTime(s,0,11)<before);
  assert.ok(!G.isAuto(s,0,10));
});
test('legacy saves, offline progress, card stacking and capped acceleration', () => {
  const raw = JSON.parse(G.serialize(previous()));
  delete raw.mastered;
  const old = G.load(raw);
  assert.equal(G.cycleTime(old,0,11),1200);
  assert.equal(G.isAuto(old,0,11),false);
  const s = previous();
  s.sensorOn.fill(false);
  s.cards[G.cardId(0,11)] = 3;
  assert.equal(G.cycleTime(s,0,11),9.375/2); // ENG-3424: first return already halves the 30s limit
  G.catchUp(s,s.t + 60000);
  assert.ok(s.units[0][10].gt(0));
  for (let i=0; i<8; i++) {
    s.earned[G.AI] = G.D(1e8);
    assert.ok(G.prestige(s));
    assert.equal(G.cycleTime(s,0,0),.5);
  }
  assert.equal(G.cycleTime(s,0,11),9.375/16);
});

test('first Legacy targets match both payout boundaries', () => {
  for (const [i, target] of [[G.ENERGY, 9e12], [G.AI, 2590]]) {
    const s = G.newState();
    assert.equal(G.firstLegacy[i], target);
    s.earned[i] = G.D(target - 1);
    assert.ok(G.prestigeGain(s).eq(0));
    s.earned[i] = G.D(target);
    assert.ok(G.prestigeGain(s).eq(1));
  }
});
