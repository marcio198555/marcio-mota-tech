#!/usr/bin/env bash
# Builds the game into one self-contained page.
#   bash build.sh        dist/index.html       the page inside the Android app
#   bash build.sh site   dist/site/index.html  2.1: the web version (tools/site.py puts it online under /play/)
set -euo pipefail
cd "$(dirname "$0")"
BIN="$PWD/node_modules/.bin"
if [ ! -x "$BIN/esbuild" ]; then
  echo "Build tools missing: run 'npm ci' in the game folder first." >&2
  exit 1
fi
# 2.1: the web version has no ads, no Android bridge and its own page head (site/play.template.html).
export SITE=false TEMPLATE=index.template.html DIR=dist
if [ "${1:-}" = site ]; then
  SITE=true TEMPLATE=../site/play.template.html DIR=dist/site
fi
mkdir -p "$DIR"
# Address of the public privacy policy page; empty hides the link in Settings.
PRIVACY_URL="${PRIVACY_URL:-}"
VERSION="$(node -p "require('./package.json').version")"
"$BIN/tsc" -p .
"$BIN/esbuild" src/main.ts --bundle --minify --format=iife --target=es2019 \
  --define:__PRIVACY_URL__="\"$PRIVACY_URL\"" --define:__SITE__="$SITE" --define:__VERSION__="\"$VERSION\"" \
  --outfile="$DIR/app.js" --log-level=warning
node - <<'JS'
const fs = require('fs');
const { TEMPLATE, DIR } = process.env;
// Main styles first, then one file per feature (src/css/*.css, in name order).
const extra = fs.existsSync('src/css') ? fs.readdirSync('src/css').filter((f) => f.endsWith('.css')).sort() : [];
const css = [fs.readFileSync('src/style.css', 'utf8'), ...extra.map((f) => fs.readFileSync('src/css/' + f, 'utf8'))].join('\n');
const js = fs.readFileSync(DIR + '/app.js', 'utf8');
if (js.includes('</script')) throw new Error('script would close early');
let html = fs.readFileSync(TEMPLATE, 'utf8');
html = html.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
fs.writeFileSync(DIR + '/index.html', html);
console.log(DIR + '/index.html', (html.length / 1024).toFixed(1) + ' kB');
JS
