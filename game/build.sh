#!/usr/bin/env bash
# Builds the game into one self-contained page.
#   bash build.sh        dist/index.html       the page inside the Android app
#   bash build.sh site   dist/site/index.html  2.1: the web version (tools/site.py puts it online under /play/)
#   bash build.sh box    dist/box/index.html     4.0: only the box, to try it
#   bash build.sh portal dist/portal/index.html  2.1: for game portals: like the web version, without any outside link
#   bash build.sh zip    dist/zip/index.html     4.0: for itch.io and Game Jolt (tools/zip_web.py packs it): the web version in a
#                                                folder of its own; the way to the app and the links of friends stay
set -euo pipefail
cd "$(dirname "$0")"
BIN="$PWD/node_modules/.bin"
if [ ! -x "$BIN/esbuild" ]; then
  echo "Build tools missing: run 'npm ci' in the game folder first." >&2
  exit 1
fi
# 2.1: the web version has no ads, no Android bridge and its own page head (site/play.template.html).
export SITE=false PORTAL=false TEMPLATE=index.template.html DIR=dist
if [ "${1:-}" = site ]; then
  SITE=true TEMPLATE=../site/play.template.html DIR=dist/site
elif [ "${1:-}" = portal ]; then
  SITE=true PORTAL=true DIR=dist/portal PRIVACY_URL=
elif [ "${1:-}" = zip ]; then
  SITE=true DIR=dist/zip PRIVACY_URL="${PRIVACY_URL:-https://marcio198555.github.io/marcio-mota-tech/fletch/privacy.html}"
elif [ "${1:-}" = box ]; then
  ENTRY=src/box-demo.ts DIR=dist/box
fi
mkdir -p "$DIR"
# false: the version on Google Play cannot take over the level of the browser yet, so the web version does not promise it.
APP_READY="${APP_READY:-true}"
# Address of the public privacy policy page; empty hides the link in Settings.
PRIVACY_URL="${PRIVACY_URL:-}"
VERSION="$(node -p "require('./package.json').version")"
"$BIN/tsc" -p .
"$BIN/esbuild" "${ENTRY:-src/main.ts}" --bundle --minify --charset=utf8 --format=iife --target=es2019 \
  --define:__PRIVACY_URL__="\"$PRIVACY_URL\"" --define:__SITE__="$SITE" --define:__PORTAL__="$PORTAL" --define:__APP_READY__="$APP_READY" --define:__VERSION__="\"$VERSION\"" \
  --outfile="$DIR/app.js" --log-level=warning
# 2.1: pictures next to the page: clay landscapes of the worlds, 3D drawings of the hidden pictures (made by tools/clay).
rm -rf "$DIR/assets"
if [ -d assets ]; then cp -r assets "$DIR/assets"; fi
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
