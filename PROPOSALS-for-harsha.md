# Proposals for Harsha (mechanics; nothing here is built, `src/game.js` is untouched)

1. **Serve art with real MIME types.** `server.mjs` only serves .html/.js/.css, so UI art ships as `.webp.js` blobs. Adding .webp/.mp3/.wav/.png to its type map lets us drop that workaround.
3. **Offline earnings summary.** Expose per-resource gains for the time away (not just a total) so the welcome-back sheet can list "Dirt +x, Ore +y" like Cookie Clicker's Log.
4. **Heroes / managers (AdVenture Ages).** A per-tab hero slot with rarity and a small bonus would give the store a second axis. Needs new state: `heroes[tab]`, a roll, a level.
5. **Ranks / missions XP.** AdVenture Ages' Rank resets the timeline for XP earned from missions. We have Singularity; a mission list with XP and a rank readout needs `missions[]` and `xp`.
6. **Golden-event variety.** Cookie Clicker has Lucky, Frenzy, Click Frenzy, Dragonflight. Today the drone is one reward family; add a `kind` to `droneReward` so the UI can colour and name each.
7. **First-run flag in state.** The tour uses localStorage `dta-tut`. A `s.tutorial` step would survive save export/import.
