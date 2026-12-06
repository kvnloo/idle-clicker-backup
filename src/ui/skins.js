// Skins = art + palette only. Same game, same layout. Clay is the default.
const TAB_ART = ['money', 'dirt', 'ore', 'si', 'chip', 'comp', 'ai', 'space'];
export const SKINS = {
  clay: {
    name: 'Clay', blurb: 'Handmade claymation diorama', thumb: 'c_clay.jpg',
    plate: i => `clay_e${i}_${TAB_ART[i]}.jpg`, plateStyle: 'cover',
    // Energy has no dedicated clay art yet: the coin stack stands in for it (marked in the ship notes).
    hero: i => `hd/clay_${['coins', 'dirt', 'ore', 'silicon', 'chip', 'server', 'brain', 'rocket'][i]}`,
    unit: (i, k) => `hd/clay_${k % 3 === 1 ? ['coins', 'dirt', 'ore', 'silicon', 'chip', 'server', 'brain', 'rocket'][i] : ['sysadmin', 'digger', 'miner', 'tech', 'fabber', 'sysadmin', 'researcher', 'astronaut'][i]}`,
    folk: i => `hd/clay_${['sysadmin', 'digger', 'miner', 'tech', 'fabber', 'sysadmin', 'researcher', 'astronaut'][i]}`,
    tex: 'tex_clay.jpg', deck: 'clay_deck.jpg',
    dust: [['#f2d27a', '#e0a93a', '#fff0b8'], ['#8a4b2a', '#a45f37', '#6d3a1f'], ['#8d8a86', '#b8714a', '#d0cdc8'], ['#cfe3f2', '#9fb9d8', '#ffffff'], ['#f0b34a', '#c9a24a', '#ffe9a8'], ['#e8c070', '#7ec86f', '#ffd36a'], ['#ffb25a', '#ff8d3a', '#ffe08a'], ['#fff3c8', '#9fd0ff', '#ffffff']],
    kind: ['coin', 'dust', 'chip', 'spark', 'chip', 'spark', 'paper', 'star'],
    sfx: 'clay', theme: '#2a1b12',
  },
  atelier: {
    name: 'Atelier', blurb: 'Brass & enamel machine bench', thumb: 'c_atelier.jpg',
    plate: () => 'atelier_bg.jpg', plateStyle: 'cover',
    hero: i => `hd/atelier_${['press', 'auger', 'crusher', 'furnace', 'chippress', 'rack', 'core', 'launcher'][i]}`,
    unit: (i, k) => `hd/atelier_${['press', 'auger', 'crusher', 'furnace', 'chippress', 'rack', 'core', 'launcher'][i]}`,
    folk: null, tex: 'tex_metal.jpg', deck: 'atelier_bg.jpg',
    dust: [['#d8b45a', '#ffe08a', '#fff'], ['#9a6a3c', '#c99a64', '#6d4a2a'], ['#a9a39a', '#d0cdc8', '#8d8a86'], ['#d9d5cc', '#fff', '#b8b3a8'], ['#6fa27a', '#a6d3b0', '#fff'], ['#c9c3b6', '#fff', '#a9a39a'], ['#f0a53a', '#ffd36a', '#fff'], ['#e8e2d4', '#fff', '#ffd36a']],
    kind: ['spark', 'dust', 'chip', 'spark', 'chip', 'spark', 'spark', 'star'],
    sfx: 'atelier', theme: '#26231f',
  },
  world: {
    name: 'World', blurb: 'A painted island that grows into space', thumb: 'c_world.jpg',
    plate: () => 'world_land.jpg', plateStyle: 'cover',
    hero: i => `hd/world_${['market', 'dig', 'mine', 'refinery', 'fab', 'datacenter', 'observatory', 'launchpad'][i]}`,
    unit: (i, k) => `hd/world_${['market', 'dig', 'mine', 'refinery', 'fab', 'datacenter', 'observatory', 'launchpad'][i]}`,
    folk: null, tex: 'tex_paper.jpg', deck: 'world_land.jpg',
    dust: [['#ffd36a', '#fff3c8', '#fff'], ['#c8793a', '#b9a28a', '#8a5a2b'], ['#b9a28a', '#d0cdc8', '#8d8a86'], ['#ffb070', '#ffe08a', '#fff'], ['#7fd0b0', '#a6efd0', '#fff'], ['#9fd0ff', '#fff', '#cfe3f2'], ['#ffe9a0', '#fff', '#ffd36a'], ['#ffffff', '#9fd0ff', '#ffd36a']],
    kind: ['coin', 'dust', 'dust', 'spark', 'chip', 'spark', 'star', 'star'],
    sfx: 'world', theme: '#16324a',
  },
};
export const SKIN_ORDER = ['clay', 'atelier', 'world'];
