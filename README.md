# From Dirt to AI
Incremental game. Dig Dirt by hand; every tier is bought with the tier below: Dirt → Ore → Silicon → Chips → Servers → Data Centers → AI Models.
Upgrades (paid in that tier's own units): **Breed** makes a tier produce the tier below every second (cascades compound), **Twin** doubles units per purchase, **Better shovel** doubles dirt per click.
**AI Research** spends AI Models to roll a random breakthrough: Space Travel (unlocks Rockets → Colonies → Dyson Swarms), Fusion, Quantum Chips, Self-Improving AI (production multipliers), Nanobots / Robot Miners (dig multipliers).
Offline progress up to 8h; autosaves every 5s. Run: `python3 -m http.server`, open http://localhost:8000. Test: `node test.mjs`.
