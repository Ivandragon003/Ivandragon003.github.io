#!/bin/sh
# Ricompila gli script dopo una modifica in src/
npm install --no-save three esbuild
npx esbuild src/hero.js src/percorso.js --bundle --minify --format=esm --outdir=assets
