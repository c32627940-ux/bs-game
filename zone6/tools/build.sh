#!/bin/bash
# build src/game.js + src/mods/*.js -> site bundle
cd "$(dirname "$0")/.."
node tools/join.mjs || exit 1
tools/node_modules/.bin/esbuild build/joined.js --minify-whitespace --charset=utf8 --target=esnext --format=esm --outfile=build/index-iWL-9J1p.js --log-level=error --legal-comments=none
