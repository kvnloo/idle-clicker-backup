import * as G from '../game.js';
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];
{ const U = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'], T = ['', 'Dc', 'Vg', 'Tg', 'Qag', 'Qig', 'Sxg', 'Spg', 'Ocg', 'Ng'];
  for (let m = 21; m < 100; m++) SUF.push(U[m % 10] + T[Math.floor(m / 10)]); } // m-illion = 1e(3m+3)
export const fmt = x => {
  if (typeof x === 'number' && !isFinite(x)) return '∞';
  const n = G.D(x); if (!isFinite(n.mantissa) || !isFinite(n.exponent)) return '∞';
  const neg = n.lt(0) ? '-' : '', a = n.abs();
  if (a.lt(1000)) { const v = a.toNumber(); return neg + (v < 10 && v % 1 ? v.toFixed(2) : v < 100 && v % 1 ? v.toFixed(1) : Math.floor(v).toString()); }
  if (a.exponent < 303) { const i = Math.floor(a.exponent / 3); return neg + (a.mantissa * 10 ** (a.exponent - 3 * i)).toFixed(2) + ' ' + SUF[i]; }
  let m = +a.mantissa.toFixed(2), e = a.exponent; if (m >= 10) { m /= 10; e++; }
  return neg + m.toFixed(2) + 'e' + e;
};
export const clock = t => (t > 359999 ? '>99h' : `${Math.floor(t / 3600) ? Math.floor(t / 3600) + ':' : ''}${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`);
export const secs = t => (t >= 60 ? clock(t) : t.toFixed(t < 10 ? 2 : 1) + 's');
export const KEY = 'dirt-to-ai-v9', OLD_KEY = 'dirt-to-ai-v8';
