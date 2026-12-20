#!/bin/sh
# Run from the repository root with the destination utilities directory.
set -eu
dest=${1:?Provide the destination utilities directory}
mkdir -p "$dest/assets/css" "$dest/assets/js" "$dest/mdui"
cp utilities/tools.css utilities/tools.js utilities/windows-data.js utilities/catalog.json utilities/ecombox.json "$dest/"
cp assets/mark.svg "$dest/assets/"
cp -R assets/fonts "$dest/assets/"
cp assets/css/main.css "$dest/assets/css/"
cp assets/js/site-config.js assets/js/site-ui.js "$dest/assets/js/"
cp mdui/mdui.css mdui/mdui.global.js mdui/LICENSE "$dest/mdui/"
sed -e 's|<head>|<head><meta name="robots" content="noindex,follow">|' -e 's|="../assets/|="assets/|g' -e 's|="../mdui/|="mdui/|g' utilities/index.html > "$dest/index.html"
