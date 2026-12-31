#!/bin/bash
# carsheet.sh OUT-FOLDER car ... : each car in the garage from the front, from behind, as in a race, from close by (one picture per car). New models in OUT-FOLDER/cars are used.
O=$1; shift; D=${DIST:-/home/claude/wt/v5/game/dist}; ls "$O"/cars/*.bin >/dev/null 2>&1 && cp "$O"/cars/*.bin "$D/assets/cars/"
for c in "$@"; do python3 "$(dirname "$0")/carshots.py" "$O/$c.jpg" "$c:-38:11:4.1:-.55" "$c:146:15:3.9:-.55" "$c:180:22:3.6:-.45" "$c:-64:5:2.5:-.66" "$c/robot:35:24:3.2:-.5" "$c/-:-20:38:3.0:-.6" cols=3 w=760 h=600 dist="$D" ms=2500; done
