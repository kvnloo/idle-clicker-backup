# Atlas graphics and card audit

The operating screen keeps the production list and uses one static illustrated plate to establish each era. The eight plates progress from a campfire and exposed strata through smelting, crystals, circuits, server racks, a neural mesh, and a ringed world. Regenerate the 19 SVGs with `python tools/draw_eras.py`.

## Card roster

- Checked 102 slots: 96 unit cards and six logistics cards. IDs, unit/era assignments, and saved copies stay in place. Normalized display names, asset paths, and asset byte hashes are all distinct.
- Replaced five logistics entries that duplicated common identities (Maurice Chung, Andy Grove, Leesa Soo, Jensen Hwang, Geoff Bayzos). Replaced the sixth, Tom Cookbook, to make the entire logistics set a coherent collection of equipment studies: Terrace Hauler, Quartz Cassette, Die Carrier, Spine Switch, Inference Relay, and Apogee Tug.
- Compared the portrait contact sheet for similar faces, compositions, and props. Replaced five common illustrations with subject studies: Lyman Spitzer (round-glasses headshots), Fredo Fab-in (white-bearded inventor portraits), Geoff Bayzos (rocket/cowboy costume with Melon Tusk), Sergei Korolev (formal mid-century headshots), and Hugh Everett III (dark round glasses and suit). The other 91 common illustrations are retained. The visual comparison is editorial, not a guarantee that no two pictures have similar colors or framing.
- Corrected Malcolm McLean’s display name. The asset slug was not renamed.

## Pack draws

Each XP, rewarded-ad, and legacy XP pack gets its own set of drawn IDs. Unused eligible IDs take priority; repeats are allowed once no unused eligible IDs remain. Rarity rolls and XP/ad newcomer bias still apply where eligible candidates exist. The first modern pull remains Prometheus; tab unlock guarantees are unchanged. Saved copy counts and max-level rules are unchanged.

## Verification

- `node --test` covers roster integrity, pack regressions, and the existing gameplay and studio suites.
- `PORT=8094 DATA="$TMPDIR/dta-test" node server.mjs` and `python tools/verify_art.py` (Python Playwright + Chromium) check all eight eras, decode all 102 card assets, exercise opening and collecting a pack, and check document/dialog overflow and page/asset errors. Use an isolated seeded browser context; do not modify an actual player save to stage late eras.
- Screenshots: `shots/atlas/` (16 PNGs across 1440×900, 1100×720, and 390×844). Ad pack logic is exercised directly in `packs.test.mjs`; no live ad provider was contacted.
