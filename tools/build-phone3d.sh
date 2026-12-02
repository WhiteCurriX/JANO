#!/usr/bin/env bash
# Empaqueta src/phone3d/*.js (+ three.js) en js/phone3d.js.
# Necesita esbuild y una copia de three.js enlazada en src/phone3d/node_modules/three
#   (p. ej.: npm i three  o  git clone --depth 1 https://github.com/mrdoob/three.js).
set -e
cd "$(dirname "$0")/.."
ESBUILD=${ESBUILD:-esbuild}
REV=$(grep -o "REVISION = '[0-9a-z]*'" src/phone3d/node_modules/three/build/three.core.js | head -1 | grep -o "'.*'" | tr -d "'")
$ESBUILD src/phone3d/main.js --bundle --minify --format=iife --target=es2018 --legal-comments=none \
  "--banner:js=/*! Jano · móvil 3D del recorrido. Incluye three.js r$REV (MIT, https://threejs.org/) */" \
  --outfile=js/phone3d.js --log-level=warning
echo "js/phone3d.js listo (three.js r$REV)"
