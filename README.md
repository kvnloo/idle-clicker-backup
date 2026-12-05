# Swarm Incremental
Swarm Simulator-style incremental. Click to hatch Larvae; each unit is bought with the tier below (Larvae → Drones → Queens → Nests → Hives → Swarms). Nothing is automatic at first.
Upgrades (paid in that tier's own units): **Breed** makes a tier produce the tier below every second (cascades compound), **Twin** doubles units per purchase, **Bigger clutch** doubles larvae per click. Offline progress up to 8h; autosaves every 5s.
Run: `python3 -m http.server` then open http://localhost:8000. Test: `node test.mjs`.
