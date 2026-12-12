#!/usr/bin/env sh
# Captures de la page de présentation (/decouvrir/) : vraies pages de l'app,
# données de démonstration (voir e2e/screenshots.spec.ts), converties en WebP.
# Demande ImageMagick (`magick` ou `convert`) avec WebP.
set -eu
cd "$(dirname "$0")/.."
SHOTS=1 npx playwright test screenshots
IM=$(command -v magick || command -v convert)
SHOTS_DIR=test-results/landing-shots
OUT=public/decouvrir
mkdir -p "$OUT"
# Images utilisées par decouvrir/index.html : ordinateur (1440 px de large)
# et téléphone (540 px).
for name in map lesson coach stats class; do
  "$IM" "$SHOTS_DIR/$name-ordinateur.png" -resize 1440x -quality 80 \
    -define webp:method=6 "$OUT/$name.webp"
done
for name in map hands badges student; do
  "$IM" "$SHOTS_DIR/$name-mobile.png" -resize 540x -quality 80 \
    -define webp:method=6 "$OUT/$name-mobile.webp"
done
ls -l "$OUT"
