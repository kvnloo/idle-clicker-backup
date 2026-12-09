// Rewarded-ad adapter. One interface, pluggable providers:
//   showRewarded(placement) -> Promise<{ rewarded: boolean }>
//   isAvailable()           -> boolean (provider ready and no ad currently showing)
// Provider: ?ads=<name> or window.AD_PROVIDER, default 'sim' (a fake full-screen ad, no network).
// ?ads=off disables ads entirely. Rewards and rate limits live in game.js; this file only shows ads.
// Emits ad_start / ad_complete / ad_skip through setTracker(fn) with { pl: placement }.
const qs = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
export const provider = String(qs.get('ads') || (typeof window !== 'undefined' && window.AD_PROVIDER) || 'sim').toLowerCase();
export const SIM_SECONDS = qs.get('dev') === '1' ? 5 : 15;
let tracker = () => {};
export const setTracker = f => { tracker = f; };
let busy = false, loaded = false;

function loadScript(src, attrs = {}) {
  return new Promise((res, rej) => {
    const el = document.createElement('script'); el.src = src; el.async = true;
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.onload = res; el.onerror = () => rej(new Error('failed to load ' + src)); document.head.appendChild(el);
  });
}

// ---- 'sim': full-screen overlay with a countdown. Close unlocks at the end; Skip early = no reward. ----
const sim = {
  ready: () => true,
  show: () => new Promise(resolve => {
    const bg = document.createElement('div'); bg.className = 'modal-bg ad-bg';
    bg.innerHTML = `<div class="modal ad-box" role="dialog" aria-modal="true" aria-label="Sponsored">
      <div class="ad-tag">📺 Sponsored (simulated ad)</div><div class="ad-art">⚡</div>
      <p class="muted">A real ad from the ad network would play here.</p>
      <span class="pb ad-pb"><span></span><em></em></span>
      <div class="modal-btns"><button class="ad-skip off">Skip (no reward)</button><button class="ad-close" disabled>Close</button></div></div>`;
    document.body.appendChild(bg);
    const bar = bg.querySelector('.ad-pb span'), txt = bg.querySelector('.ad-pb em'), close = bg.querySelector('.ad-close'), skip = bg.querySelector('.ad-skip');
    const total = SIM_SECONDS * 1000, t0 = performance.now();
    const step = () => {
      const el = performance.now() - t0, p = Math.min(1, el / total);
      bar.style.width = (100 * p).toFixed(1) + '%';
      if (p < 1) { txt.textContent = `Reward in ${Math.ceil((total - el) / 1000)}s`; close.textContent = `Close (${Math.ceil((total - el) / 1000)}s)`; return; }
      clearInterval(iv); txt.textContent = 'Reward earned!'; close.textContent = 'Close & collect'; close.disabled = false; skip.style.display = 'none';
    };
    const iv = setInterval(step, 100); step();
    const esc = e => { if (e.key === 'Escape') done(!close.disabled); };
    const done = rewarded => { clearInterval(iv); removeEventListener('keydown', esc); bg.remove(); resolve(rewarded); };
    addEventListener('keydown', esc);
    close.onclick = () => done(true); skip.onclick = () => done(false);
  }),
};

// ---- CrazyGames SDK v3 — verified 2026-12-09 on localhost (SDK env "local", demo rewarded ad -> rewarded:true). ----
const crazygames = {
  init: async () => { await loadScript('https://sdk.crazygames.com/crazygames-sdk-v3.js'); await window.CrazyGames.SDK.init(); },
  ready: () => loaded && !!(window.CrazyGames && window.CrazyGames.SDK),
  show: () => new Promise(resolve => window.CrazyGames.SDK.ad.requestAd('rewarded', {
    adStarted: () => {}, adFinished: () => resolve(true), adError: e => { console.warn('crazygames ad error', e); resolve(false); },
  })),
};

// ---- STUB: Poki SDK v2 — untested; rewardedBreak() resolves true when the reward should be given. ----
const poki = {
  init: async () => { await loadScript('https://game-cdn.poki.com/scripts/v2/poki-sdk.js'); await window.PokiSDK.init(); },
  ready: () => loaded && !!window.PokiSDK,
  show: () => window.PokiSDK.rewardedBreak().then(Boolean, () => false),
};

// ---- STUB: Google H5 Games Ads (AdSense adBreak) — untested; needs window.ADSENSE_CLIENT = 'ca-pub-…'. ----
const adsense = {
  init: async () => {
    if (!window.ADSENSE_CLIENT) throw new Error('set window.ADSENSE_CLIENT to use ?ads=adsense');
    const attrs = { 'data-ad-client': window.ADSENSE_CLIENT, crossorigin: 'anonymous' };
    if (qs.get('dev') === '1') attrs['data-adbreak-test'] = 'on';
    await loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(window.ADSENSE_CLIENT), attrs);
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
    window.adConfig({ preloadAdBreaks: 'on' });
  },
  ready: () => loaded && typeof window.adBreak === 'function',
  // beforeReward only fires when an ad is actually available; adBreakDone always fires last.
  show: placement => new Promise(resolve => {
    let viewed = false;
    window.adBreak({ type: 'reward', name: placement, beforeReward: showAdFn => showAdFn(),
      adViewed: () => { viewed = true; }, adDismissed: () => { viewed = false; }, adBreakDone: () => resolve(viewed) });
  }),
};

const PROVIDERS = { sim, crazygames, poki, adsense };
const P = PROVIDERS[provider] || null;
if (!P && provider !== 'off') console.warn(`unknown ad provider "${provider}"; ads disabled`);
if (P && P.init && typeof document !== 'undefined') P.init().then(() => { loaded = true; }, e => console.warn('ad provider init failed:', e));

export const isAvailable = () => !!P && !busy && P.ready();
export async function showRewarded(placement) {
  if (!isAvailable()) return { rewarded: false };
  busy = true; tracker('ad_start', { pl: placement });
  let rewarded = false;
  try { rewarded = !!(await P.show(placement)); } catch (e) { console.error(e); } finally { busy = false; }
  tracker(rewarded ? 'ad_complete' : 'ad_skip', { pl: placement });
  return { rewarded };
}
