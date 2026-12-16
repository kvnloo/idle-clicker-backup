# From Dirt to AI on Roblox

The baseline is Yugo’s local 09a source. Before release integration the XML rebuilt byte for byte as
`d144af6c776b9b4b15b3f6d8c2532553616a0a72e4f6a4fd974c899154848ce5`.
The differential reference is the port’s frozen web game with the 09a sensor rule from web snapshot c534452
(highest affordable tier within 10% of Energy). The snapshot alone predates the duplicate-card fix.
The UI tests simulate Roblox services. They cannot verify visual timing or live persistence.

Run `bash roblox/check.sh` from the repo with Luau 0.750 CLI, luau-compile and Python 3.
The resulting DirtAI-09.rbxlx and place-manifest.json stay out of Git.

## Release

1. Identify the start place in Creator Dashboard. Set ROBLOX_PLACE_ID in the roblox-production GitHub environment.
   Limit that environment to main and store ROBLOX_API_KEY there, scoped to universe:publish for just this experience.
   Never use a session cookie. Keep the prior place version available for rollback.
2. Optional cosmetic. Create a pass under this same experience and enable sales in Creator Dashboard.
   Set the repository variable ROBLOX_PASS_ID to its numeric pass ID. When unset the purchase option is absent.
   Owners get a gold outline on the menu button. Roblox shows the live price and handles checkout.
   Confirm the pass belongs to this game and the intended recipient owns the experience.
3. Check the Actions artifact in Studio using STUDIO_TEST.md. Verify live rendering and frame pacing during
   manual cycles, tab changes and reveals. In a private test check rejoin/save, pass cancellation and owner rejoin.
   Check the experience security settings for EditableImage support and inspect fallback performance.
4. From main, run Dirt to AI Roblox with publish selected. A plain push only verifies and packages.
   Confirm the returned published revision, then check audience eligibility, content questionnaire and visibility
   in Creator Dashboard. Open the public URL from a separate account. Publishing a revision alone does not make it public.
5. On regression restore the previous good place version from version history and publish it.
   Check actual sales and pending Robux in Roblox transactions. A prompt is not proof of revenue.

[Roblox publishing](https://create.roblox.com/docs/cloud/guides/usage-place-publishing) ·
[Passes](https://create.roblox.com/docs/production/monetization/passes)

The ENG-3406 prestige fixtures run the frozen reference with tab retention
(`fresh.tabSeen = s.tabSeen.map((_,i)=>tabUnlocked(s,i))` before `applyHeadStart(fresh)`).
Neither reference scenario has purchases. Tests in `tests/rebuild.luau` cover
purchased generators, automatic cycles, timer limits, sensors and rejoining.

ENG-3412 grants the first automation card at ten whole units owned. Check after
a purchase, after each production cascade, and when loading a save. Production
leaves purchase prices alone. The frozen JS reference includes these same
three checks. For each era, the high-ownership fixture checks automation on
load and a separate one-unit fixture checks manual cycles. The manual UI
fixture starts at nine Campfires to exercise the ownership label.
