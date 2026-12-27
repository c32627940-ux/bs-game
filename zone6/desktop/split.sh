#!/bin/bash
# out/pieces: a small launcher plus the full exe cut into files under 25 MB
set -e
cd "$(dirname "$0")"; F="out/Zone 6 ATL Trenches.exe"; P=out/pieces; B=${1:?build id used for the full exe}; V=${2:-1.0.0}
rm -rf $P; mkdir -p $P/data; split -b 24000000 -d -a 1 "$F" $P/data/game-
L=; for f in $P/data/game-?; do mv $f $f.bin; L="$L${L:++}\"\$EXEDIR\\data\\$(basename $f).bin\""; done
makensis -V2 -DBUILD=$B -DVER=$V -DSIZE=$(stat -c %s "$F") "-DPARTS=$L" "-DOUT=$PWD/$P/Zone 6 ATL Trenches.exe" stub.nsi
ls -lR $P
