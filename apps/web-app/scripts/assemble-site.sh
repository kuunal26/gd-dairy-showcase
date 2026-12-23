#!/bin/sh
# Builds the deploy folder for gddairy.in:
#   /            marketing website (from ../../website)
#   /app         customer app (the Next.js "/" page)
#   /gdbiogas/, /gdverse/, /gramshakti/, /gdgramshakti/  website sub-pages (/gdgramshakti = investor site)
#   everything else            Next.js pages (/marketing, /rider, /fpc, /terms …)
# Usage: npm run build:site   (then: firebase deploy --only hosting)
set -eu
cd "$(dirname "$0")/.."
SITE=../../website

[ -f "$SITE/index.html" ] || { echo "website/index.html not found" >&2; exit 1; }

npx next build

[ -f out/index.html ] || { echo "build produced no out/index.html" >&2; exit 1; }
mv out/index.html out/app.html
[ -f out/index.txt ] && mv out/index.txt out/app.txt

cp "$SITE/index.html" out/index.html
for f in robots.txt sitemap.xml; do [ -f "$SITE/$f" ] && cp "$SITE/$f" "out/$f"; done
[ -f out/logo.png ] || cp "$SITE/logo.png" out/logo.png
rm -rf out/assets out/gdbiogas out/gramshakti out/gdgramshakti out/gd-farm out/gd-farmer-guest-house out/gdverse
cp -R "$SITE/assets" out/assets
cp -R "$SITE/gdbiogas" out/gdbiogas
cp -R "$SITE/gdverse" out/gdverse
cp -R "$SITE/gramshakti" out/gramshakti
cp -R "$SITE/gdgramshakti" out/gdgramshakti
cp -R "$SITE/gd-farm" out/gd-farm
cp -R "$SITE/gd-farmer-guest-house" out/gd-farmer-guest-house

# Sanity checks: every page firebase.json rewrites to must exist.
missing=0
for p in index.html app.html marketing.html rider.html warehouse.html admin.html fpc.html \
         gdbiogas/index.html gdverse/index.html gramshakti/index.html gdgramshakti/index.html gdgramshakti/plant/index.html assets/home.css assets/home.js \
         gd-farm/index.html gd-farm/economics/index.html gd-farm/_assets/gdfarm.css gd-farmer-guest-house/index.html; do
  [ -f "out/$p" ] || { echo "MISSING out/$p" >&2; missing=1; }
done
grep -q 'cf_order_id' out/index.html || { echo "website index.html lacks the payment-return redirect" >&2; missing=1; }
[ "$missing" = 0 ] || exit 1
echo "Site assembled in out/ — website at /, app at /app."
