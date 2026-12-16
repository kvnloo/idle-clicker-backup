#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
python3 native-smoke.py
luau-compile --null *.luau src/*.luau src/{ArtData,GlyphData}/*.luau
luau tests/{owned,rebuild,acceptance,adversarial,client-packet,differential,persistence,presentation,security,supporter,run09-native-generated}.luau
python3 place.py
python3 -B -m unittest test_publish
sha256sum DirtAI-09.rbxlx
