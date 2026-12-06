# From Dirt to AI
Incremental game with one currency, Energy (⚡). Everything is bought with ⚡; prices grow per unit like AdVenture Capitalist (x1.07 for tier 1, +0.01 per tier, cap x1.15). Buy x1 / x10 / x100 / Max or a custom quantity.
**Energy** is the root tab: Campfires make ⚡ and every deeper generator (Water Wheel … Stellar Engine) builds the one above it. Better generators are locked behind progress in other tabs (Coal Plant needs 50 Diggers, Nuclear needs Mine Shafts, Solar needs Refiners, Fusion needs Sysadmins, Antimatter needs Researchers, Dyson/Stellar need Space).
**Resource tabs** (Dirt → Ore → Silicon → Chips → Compute → Intelligence, then Space) open at ⚡/s thresholds. They feed ⚡ back through milestone bonuses (listed on the Energy tab) and per-tab Energy upgrades (⚡ x2 each, paid in that tab's resource).
Every unit runs a timed cycle; owning 25/50/100/200… (bought) halves it. AI Research rolls random breakthroughs; Power abilities run off Compute; Singularity prestige gives Legacy for a permanent tree.
Run: `DATA=/tmp/d node server.mjs`, open http://localhost:8080. Test: `DATA=/tmp/d node test.mjs`.
