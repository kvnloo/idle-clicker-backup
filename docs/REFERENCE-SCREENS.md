# Reference games: screen map and what we copy

Sources: Cookie Clicker (https://orteil.dashnet.org/cookieclicker/), AdVenture Ages (Hyper Hippo; App Store
https://apps.apple.com/us/app/adventure-ages-idle-clicker/id1510649539, Play listing, Level Winner beginner guide,
Hyper Hippo help center "Who are Heroes?"). Items marked (store/guide) were read from those pages; items marked (memory)
are from knowledge of the game and still need a screen-by-screen walkthrough with real captures.

## Cookie Clicker: screens
| # | Screen | What is on it | Our equivalent (status) |
|---|---|---|---|
| 1 | Main (3 columns) | Left: big cookie, counter "N cookies", per-second line, milk. Middle: news ticker, buttons for Stats / Options / Info / Legacy. Right: store | Stage with hero + readout (exists in all 3 skins) |
| 2 | Big cookie tap | squash on tap, "+1" floaters, crumb particles, counter ticks up | Hero tap + floaters + particles (exists); combo counter added (feel.js) |
| 3 | News ticker | one rotating line, reacts to state | Ticker added (feel.js) |
| 4 | Store | buildings list with owned count, price, "x1 / x10 / x100 / max" buy toggle, sell mode; upgrades as an icon row above buildings, hover tooltip with CPS | Build panel rows (exists). Missing: x1/x10/x100 toggle, upgrade icon row, tooltips |
| 5 | Golden cookie | random timed drop, tap for frenzy / lucky / click frenzy | Lucky Orb added (feel.js) |
| 6 | Achievements | grid of badges, milk % | Awards panel (exists) |
| 7 | Stats | totals, time played, buildings built, upgrades | Missing |
| 8 | Options | save/export/import, sound, fancy graphics, wipe | Missing (only demo pill + sound button) |
| 9 | Ascension / Legacy | heavenly chips, upgrade tree, "Ascend" | Legacy panel (exists, list not tree) |
| 10 | Minigames (Garden, Stock Market, Grimoire, Pantheon) | per-building minigame panes | Out of scope for now |
| 11 | Sugar lumps | slow currency to level buildings | Out of scope |

## AdVenture Ages: screens
| # | Screen | What is on it | Our equivalent (status) |
|---|---|---|---|
| 1 | Age page (Bronze, Medieval, Renaissance, Industrial, Atomic) | five Ages, each with its own resource and relics; relics buy at x1, 10%, 50%, max (guide) | Era tabs = our 8 eras (exists) |
| 2 | Relics / industries | per-relic production bar with a cycle timer, speed milestones (guide) | Rows with bars (exists); cycle timers exist upstream (game.js CYCLES) |
| 3 | Population | trickles in each second from the time machine, spent to buy relics, upgradeable (guide) | Land plays this role in pretotypes; upstream uses Energy |
| 4 | Upgrade tab | increasing per-age cost to boost population growth (guide) | Energy upgrades upstream; missing in skins |
| 5 | Heroes | collection cards in 5 rarities, XP, promote arrow, sort by rarity/age/level; roles: automate, speed, power, luck, discount (store/guide, help center) | Missing entirely (biggest gap) |
| 6 | Missions / Ranks | task list, finish 10 to rank up, Time Pod drops, capsule rewards; rank up resets to Bronze (store/guide) | Missing (maps to prestige + achievements) |
| 7 | Capsules / Store | free daily gifts, gems buy XP and capsules and time warps (store) | Missing |
| 8 | Events | limited-time leaderboards (store) | Out of scope |
| 9 | Offline progress | welcome back (listing) | Exists (offline card) |

## Why "not game-like enough" (diagnosis)
Our skins are lovely dioramas with a panel under them. The references are built around a loop the player can feel in
seconds: tap, number jumps, buy, number jumps faster, something random shows up. Missing pieces ranked by effect:
1. Buy x1/x10/x100/max toggle and cost bars that fill (partly there).
2. Random drops (added: Lucky Orb).
3. A collection screen with progression (Heroes). Does not exist.
4. Missions with a visible next goal. Does not exist.
5. Stats and Options screens.
6. A ticker with personality (added).

## Build plan from here (prototype per screen)
See task cards created from t_0c1fb1f8: engine port to upstream game.js (Energy economy), Heroes + Missions screens,
Stats/Options, backend wiring to server.mjs `/e` events.
