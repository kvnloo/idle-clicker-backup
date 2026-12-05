export const UPGRADES = [
  { id: 'cursor', name: 'Auto-Cursor', baseCost: 10, cps: 0.1 },
  { id: 'farm', name: 'Coin Farm', baseCost: 100, cps: 1 },
  { id: 'factory', name: 'Factory', baseCost: 1100, cps: 8 },
];
export const newState = () => ({ coins: 0, owned: {}, last: Date.now() });
export const cost = (u, n) => Math.ceil(u.baseCost * 1.15 ** n);
export const cps = (s) => UPGRADES.reduce((t, u) => t + u.cps * (s.owned[u.id] || 0), 0);
export function tick(s, now = Date.now()) { s.coins += cps(s) * (now - s.last) / 1000; s.last = now; }
export function buy(s, id) {
  const u = UPGRADES.find((x) => x.id === id), n = s.owned[id] || 0, c = cost(u, n);
  if (s.coins < c) return false; s.coins -= c; s.owned[id] = n + 1; return true;
}
