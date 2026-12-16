import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as server from './server.mjs';
import { CARDS } from './src/game.js';

test('existing static server still reports anonymous progress', () => {
  assert.equal(server.summarize([]).players, 0);
});
test('standalone game offers installable icons and offline navigation', () => {
  const app = JSON.parse(readFileSync('manifest.webmanifest'));
  assert.equal(app.start_url, '/');
  assert.equal(app.display, 'standalone');
  for (const n of [192,512]) {
    const icon = app.icons.find(x=>x.sizes===n+'x'+n);
    const png = readFileSync('.'+icon.src);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], [n,n]);
  }
});
function worker(fetch=async()=>{throw Error('offline')}) {
  const events = {}, origin = 'https://example.test';
  const cached = new Map(), deleted = [];
  const cache = {
    addAll(requests) { for (const r of requests) cached.set(new URL(r.url || r,origin).pathname,true); },
    match(path) { return cached.has(path) ? path : undefined; },
  };
  vm.runInNewContext(server.offlineWorker(), {
    self: {location:{origin},addEventListener(name,fn) { events[name]=fn; }},
    URL, caches:{
      open:async()=>cache,
      keys:async()=>['unrelated', 'dirt-to-ai-shell-old'],
      delete:async key=>deleted.push(key),
    },
    fetch,
  });
  return { events, cached, origin, deleted };
}
test('offline shell contains every card and game module, excludes SDKs and private routes', async()=>{
  const { events,cached,deleted } = worker();
  let pending;
  const event={waitUntil(p) { pending=p; }};
  events.install(event);
  await pending;
  events.activate(event);
  await pending;
  assert.deepEqual(deleted,['dirt-to-ai-shell-old']);
  for(const path of ['/', '/src/main.js','/src/world.js','/src/vendor/break_infinity.esm.js',...CARDS.map(c=>'/src/img/'+c.img)]) assert.ok(cached.has(path),path);
  for(const path of ['/stats','/e','/src/vendor/GameAnalytics.esm.js']) assert.ok(!cached.has(path),path);
});
test('versioned modules work offline and the worker bypasses unrelated requests',async()=>{
  const { events,origin,cached } = worker();
  cached.set('/src/main.js', true);
  const lookup=async(path,method='GET')=>{
    let response;
    events.fetch({request:{url:new URL(path,origin).href,method},respondWith:p=>{response=p}});
    return response;
  };
  assert.equal(await lookup('/src/main.js?v=123'),'/src/main.js');
  for(const path of ['/stats?key=abc','/unknown','https://other.test/src/main.js']) assert.equal(await lookup(path),undefined);
  assert.equal(await lookup('/src/main.js','POST'),undefined);
});
for (const status of [200,404,500,503]) test('shell response for HTTP '+status,async()=>{
  const network = {status};
  const {events,cached,origin}=worker(async()=>network);
  const navigate=()=>{
    let response;
    events.fetch({request:{url:origin+'/index.html',method:'GET'},respondWith:p=>{response=p}});
    return response;
  };
  assert.equal(await navigate(),network);
  cached.set('/',true);
  assert.equal(await navigate(),status>=500 ? '/' : network);
});
