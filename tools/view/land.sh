#!/bin/bash
# land.sh ID ... : bakes these lands of the races into $OUT and takes pictures of them (meant for tools/work.todo; at home: OUT=/tmp/x tools/view/land.sh mill)
cd "$(git rev-parse --show-toplevel)"; D=game/dist/assets/race; mkdir -p "$OUT"
for ID in "$@"; do
  [ -f game/assets/race/cloud-sheet.webp ] || [ -f $D/cloud-sheet.webp ] || python3 tools/lands/clouds.py $D
  python3 tools/lands/circuit.py $ID --out "$OUT" 2>&1 | grep -v "triangles, .* points$" || exit 1
  cp "$OUT"/$ID.bin "$OUT"/$ID-*.webp "$OUT"/leaf-*.webp $D/ 2>/dev/null
  case $ID in jungle) S="s10 s55 s105 s150 s200 s250 s300 s345";; beach|sweet|canyon) S="s12 s60 s115 s170 s225 s280 s335 s390";; mill) S="s12 s60 s110 s160 s215 s270 s330 s390";; snow) S="s12 s60 s110 s165 s215 s270 s320 s370";; *) S="s12 s60 s110 s160 s215 s265 s315 s365";; esac
  python3 tools/view/decor.py "$OUT"/$ID-race.jpg $ID $S w=412 h=860 dpr=${DPR:-1.5} cols=4
  python3 tools/view/decor.py "$OUT"/$ID-wide.jpg $ID t0 t1 r40:3.0,1.5,3,8 r120:-3.0,1.5,3,8 r200:3.0,1.5,3,8 r300:-3.0,1.5,3,8 race=0 w=900 h=560 dpr=${DPR:-1.5} cols=2
done
