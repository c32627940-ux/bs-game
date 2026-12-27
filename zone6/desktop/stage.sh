#!/bin/bash
# copies the game next to the app shell and swaps web fonts for local ones
set -e
cd "$(dirname "$0")"; N=${NM:-$HOME/exe/node_modules}; S=app/site
rm -rf $S; cp -rL ../site $S; cp ../build/index-iWL-9J1p.js $S/assets/; mkdir $S/fonts
[ -d voices ] && cp voices/*.mp3 $S/assets/
: > $S/fonts.css
add(){ for w in $3; do f=$2-latin-$w-normal.woff2; cp "$N/@fontsource/$2/files/$f" $S/fonts/; echo "@font-face{font-family:'$1';font-weight:$w;src:url(fonts/$f) format('woff2')}" >> $S/fonts.css; done; }
add "DM Sans" dm-sans "400 500 600 700"; add "JetBrains Mono" jetbrains-mono "500 700"; add Oswald oswald "500 600 700"
sed -i -E '/fonts\.g(oogleapis|static)\.com/d; s#</head>#<link rel="stylesheet" href="./fonts.css"></head>#' $S/index.html
