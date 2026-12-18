import test from 'node:test';
import assert from 'node:assert/strict';

test('CrazyGames receives loading and gameplay lifecycle events', async () => {
  const calls = [];
  const game = Object.fromEntries(['loadingStart', 'loadingStop', 'gameplayStart', 'gameplayStop']
    .map(k => [k, () => calls.push(k)]));
  globalThis.location = { hostname: 'localhost', search: '?ads=crazygames' };
  globalThis.window = globalThis;
  globalThis.document = {
    head: { appendChild: el => { window.CrazyGames = { SDK: { init: async () => {}, game, ad: {
      requestAd: (_, cb) => { calls.push('ad'); cb.adFinished(); } } } }; el.onload(); } },
    createElement: () => ({ setAttribute() {} }),
  };
  const Ads = await import('./src/ads.js?cg-test');
  Ads.setGameplay(true); // game ready before the SDK finishes loading
  for (let i = 0; i < 50 && !Ads.isAvailable(); i++) await new Promise(r => setTimeout(r, 10));
  assert.ok(Ads.isAvailable());
  assert.deepEqual(calls, ['loadingStart', 'loadingStop', 'gameplayStart']);
  assert.deepEqual(await Ads.showRewarded('drone'), { rewarded: true, unavailable: false });
  Ads.setGameplay(false);
  Ads.setGameplay(false);
  assert.deepEqual(calls.slice(3), ['gameplayStop', 'ad', 'gameplayStart', 'gameplayStop']);
});
