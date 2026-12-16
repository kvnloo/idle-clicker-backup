import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CARDS,TABS,DIRT} from './src/game.js';
const normalize = x => x.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const distinct = (list, key) => { const seen = new Map(); for (const c of list) { const value = key(c); assert.ok(!seen.has(value), `${c.id} repeats ${seen.get(value)}`); seen.set(value,c.id); } };
test('every unit and logistics slot has one stable card ID', () => {
  assert.deepEqual(CARDS.filter(c=>!c.subject).map(c=>c.id), TABS.flatMap((t,i)=>t.units.map((_,k)=>`c${i}_${k}`)).concat(TABS.flatMap((_,i)=>i>DIRT?[`l${i}`]:[])));
  for (const c of CARDS) assert.equal(c.title, `${c.who} · ${c.subject ?? (c.rarity==='rare'?`${TABS[c.i].cur} Logistics`:TABS[c.i].units[c.k])}`);
});
test('names, mappings and image bytes are exclusive to each card', () => {
  distinct(CARDS,c=>normalize(c.who)); distinct(CARDS,c=>c.img);
  distinct(CARDS,c=>createHash('sha256').update(readFileSync(new URL(`./src/img/${c.img}`,import.meta.url))).digest('hex'));
});
test('every era has its own original illustration', () => {
  distinct(TABS,t=>readFileSync(new URL(`./src/img/eras/${t.id}.svg`,import.meta.url),'utf8'));
});
