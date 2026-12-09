# From Dirt to AI — UI shell + launch plan (2026-12-09)

Status: playable web incremental (server.mjs + index.html, Fly.io config), tests in test.mjs, last commit 26h ago (Steel Drill cost fix). Ad adapter exists (sim default; CrazyGames/Poki/AdSense stubs untested). No desktop build, no store pages yet.

## 1. UI shell — designer agents
- Claude Design skill (in Hermes, free): generate HTML/CSS mockups of header/tabs/footer directly against this repo. Start here.
- Google Stitch (free, Gemini): prompt -> UI screens + export to Figma/HTML. Good for exploring art direction.
- v0 (Vercel, AgentWeb has an account) / Lovable / Bolt: fast component shells; output is React, so use for reference, port styles to vanilla.
- Figma Make / Figma AI: if we want a human designer to iterate later.
- Art: game icons + card frames via image models (Recraft for vector icons, Midjourney/GPT-image for backgrounds). Replace Wikipedia portraits with consistent stylized art before Steam (licensing + look).
Recommended: Harsha gives 3-5 reference games/screenshots -> Claude Design produces 2-3 shell directions -> pick one -> Yugo implements as a CSS/theme layer (no logic changes), verified with test.mjs + screenshots.

## 2. Marketplaces (order)
1. Web portals (free, fastest, ads already wired): CrazyGames, Poki (curated apply), itch.io (HTML5 upload), Newgrounds, Armor Games, Kongregate.
2. Steam: wrap with Tauri or Electron (offline save, no server dependency), remove rewarded ads (Steam players hate them; sell as premium ~$2.99-4.99 or F2P with DLC), add Steam achievements via Steamworks (greenworks/steamworks.js), cloud saves. Needs Steamworks fee $100 (needs Harsha OK - it's spend) + tax/identity on Harsha's personal entity (not AgentWeb). Store page live >= 2 weeks before release to collect wishlists; target an Steam Next Fest demo.
3. Mobile later: Capacitor wrap -> Google Play ($25) / App Store ($99/yr); rewarded ads fit mobile best.

## 3. Promotion
- Reddit: r/incremental_games (Feedback Friday thread first, then release post), r/WebGames, r/idlegames, r/playmygame, r/IndieDev, r/gamedevscreens (GIFs). Be the dev, post honestly, reply to every comment; no repeated self-promo.
- Short GIFs of Singularity/card flips for X/TikTok; Discord server linked in-game.
- Press/creators: incremental-game YouTubers once Steam page exists.

## Next actions
- [ ] Harsha: pick UI references/direction
- [ ] Yugo: Claude Design shell mockups (3 directions)
- [ ] Yugo: itch.io + CrazyGames submission build
- [ ] Harsha approve: $100 Steamworks fee, personal account
- [ ] Yugo: Tauri desktop build + Steam page draft
- [ ] Reddit Feedback Friday post (draft for Harsha review before posting)

## Real ad networks (2026-12-09)
- CrazyGames SDK v3: verified end to end on localhost (`?ads=crazygames`): SDK loads, env=local, demo rewarded ad completes and grants reward. Real ads/revenue start once the game is uploaded to the CrazyGames Developer Portal (free; Harsha's personal account, payouts to his personal entity) and goes through their QA. Next: add gameplayStart/Stop + loadingStop calls they require for QA.
- Poki SDK v2: loads; rewardedBreak returns no reward off Poki domains (expected). Needs Poki for Developers application (curated) and testing in their inspector.
- AdSense H5 Games Ads (own domain on Fly.io): needs Harsha's AdSense publisher ID (ca-pub-...) + H5 Games beta approval; set window.ADSENSE_CLIENT then `?ads=adsense`.
- Order: CrazyGames first (fastest real data, no fees), then AdSense on own domain, Poki if accepted. Measure via /stats completion rate and real eCPM from the portal dashboards.
- Blocker needing Harsha: create CrazyGames developer account (and AdSense) under his personal identity; agent can't sign up/accept payout terms for him.
