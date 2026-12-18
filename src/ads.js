// Rewarded-ad adapter. One interface, pluggable providers:
//   showRewarded(placement) -> Promise<{ rewarded: boolean }>
//   isAvailable()           -> boolean (provider ready and no ad currently showing)
// Only local QA can select a provider with a query string. Release builds pin it.
import {config} from './studio-config.js';
const local = ['localhost','127.0.0.1'].includes(globalThis.location?.hostname);
const qs = new URLSearchParams(globalThis.location?.search);
const h5Mode = local ? 'test' : config.h5Ads;
export const provider = local ? (qs.get('ads') || 'sim')
  : globalThis.location?.hostname === 'dirt-to-ai.fly.dev' && ['test','live'].includes(h5Mode) ? 'adsense' : 'off';
export const SIM_SECONDS = qs.get('dev') === '1' ? 5 : 15;
let tracker = () => {};
export const setTracker = f => { tracker = f; };
let busy = false, loaded = false, loading = false;
export const isLoading = () => loading;
export const isBusy = () => busy;
function bounded(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Ad SDK timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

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
  init: async () => {
    await loadScript('https://sdk.crazygames.com/crazygames-sdk-v3.js');
    await window.CrazyGames.SDK.init();
    window.CrazyGames.SDK.game.loadingStart();
  },
  ready: () => loaded && !!(window.CrazyGames && window.CrazyGames.SDK),
  // QA requires loadingStop once, then gameplayStart/Stop whenever play pauses or resumes.
  gameplay: on => {
    const game = window.CrazyGames.SDK.game;
    if (!crazygames.started) { crazygames.started = true; game.loadingStop(); }
    game[on ? 'gameplayStart' : 'gameplayStop']();
  },
  show: () => new Promise((resolve, reject) => {
    const request = window.CrazyGames.SDK.ad.requestAd('rewarded', {
      adStarted: () => {}, adFinished: () => resolve(true), adError: reject,
    });
    request?.catch?.(reject);
  }),
};

// ---- STUB: Poki SDK v2 — untested; rewardedBreak() resolves true when the reward should be given. ----
const poki = {
  init: async () => { await loadScript('https://game-cdn.poki.com/scripts/v2/poki-sdk.js'); await window.PokiSDK.init(); },
  ready: () => loaded && !!window.PokiSDK,
  show: () => window.PokiSDK.rewardedBreak().then(Boolean, () => false),
};

// Google H5. Script load alone does not mean a rewarded ad can be requested.
const adsense = {
  init: async () => {
    const client = document.querySelector('meta[name="google-adsense-account"]')?.content;
    if (!client) throw new Error('Missing AdSense client');
    const attrs = { 'data-ad-client': client, crossorigin: 'anonymous' };
    if (h5Mode !== 'live') attrs['data-adbreak-test'] = 'on';
    window.adsbygoogle ||= [];
    window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
    const ready = new Promise(resolve => window.adConfig({ preloadAdBreaks: 'on', sound: 'off', onReady: resolve }));
    await loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client), attrs);
    await ready;
  },
  ready: () => loaded && typeof window.adBreak === 'function',
  show: placement => new Promise((resolve, reject) => {
    let viewed = false, dismissed = false;
    window.adBreak({ type: 'reward', name: placement,
      beforeReward: show => { try { show(); } catch (e) { reject(e); } },
      beforeAd() {}, afterAd() {},
      adViewed: () => { viewed = true; }, adDismissed: () => { dismissed = true; },
      adBreakDone: () => {
        if (viewed || dismissed) resolve(viewed && !dismissed);
        else reject(new Error('No rewarded ad available'));
      },
    });
  }),
};

const PROVIDERS = { sim, crazygames, poki, adsense };
const P = PROVIDERS[provider] || null;
if (!P && provider !== 'off') console.warn(`unknown ad provider "${provider}"; ads disabled`);
if (P && P.init && typeof document !== 'undefined') {
  loading = true;
  bounded(P.init(), 15000).then(() => { loaded = true; applyGameplay(); }, e => console.warn('ad provider init failed:', e))
    .finally(() => { loading = false; });
}

// The game reports play/pause here; providers with a lifecycle API (CrazyGames) mirror it once loaded.
let playing = null;
function applyGameplay() {
  if (!loaded || !P?.gameplay || playing === null) return;
  try { P.gameplay(playing); } catch (e) { console.warn('gameplay event failed', e); }
}
export function setGameplay(on) {
  if (playing === !!on) return;
  playing = !!on;
  applyGameplay();
}

export const isAvailable = () => !!P && !busy && P.ready();
export async function showRewarded(placement) {
  if (!isAvailable()) return { rewarded: false, unavailable: true };
  busy = true;
  const resume = playing;
  setGameplay(false);
  let rewarded = false, unavailable = false;
  try {
    tracker('ad_start', { pl: placement });
    rewarded = await bounded(P.show(placement), 120000) === true;
  } catch (e) {
    unavailable = true;
    console.warn('Rewarded ad unavailable', e);
  } finally { busy = false; if (resume) setGameplay(true); }
  tracker(rewarded ? 'ad_complete' : 'ad_skip', { pl: placement });
  return { rewarded, unavailable };
}
