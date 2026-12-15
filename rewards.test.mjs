import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from './src/game.js';

function away(producing) {
  const s = Object.assign(G.newState(), { allAuto: true, noAch: true });
  for (const i of producing) {
    s.tabSeen[i] = true;
    s.units[i][0] = G.D(1);
    s.cur[i] = G.D(10000);
  }
  s.t = 1000;
  G.catchUp(s, 601000);
  return s;
}
test('a completed ad adds one copy of all eight outputs, before chain spending', () => {
  const s = away(G.TABS.map((_, i) => i));
  const balances = s.cur.slice(), produced = s.earned.slice();
  assert.ok(balances[G.DIRT].lt(10000));
  G.claimOffline(s, true);
  produced.forEach((amount, i) => {
    assert.ok(amount.gt(0));
    assert.ok(s.cur[i].eq(balances[i].add(amount)), G.TABS[i].cur);
    assert.ok(s.earned[i].eq(amount.mul(2)));
  });
  const after = G.serialize(s);
  G.claimOffline(s, true);
  assert.equal(G.serialize(s), after);
});
test('non-energy production alone qualifies', () => {
  const s = away([G.DIRT]);
  assert.ok(s.offline);
  G.claimOffline(s, true);
  assert.ok(s.cur[G.DIRT].eq(11200));
});
test('zeroes are available for every unproduced currency', () => {
  const s = away([G.ENERGY]);
  assert.equal(s.offline.gains.length, G.NT);
  assert.ok(s.offline.gains.slice(1).every(x => x.eq(0)));
});
test('decline preserves all normal earnings and cannot be replayed', () => {
  const s = away([G.ENERGY,G.DIRT]);
  const before = G.serialize(s);
  G.claimOffline(s, false);
  G.claimOffline(s, true);
  assert.equal(G.serialize(s), before);
  assert.equal(G.load(JSON.parse(before)).offline, undefined);
});
