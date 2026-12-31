#!/bin/bash
# isle.sh island|meadow ... : bakes the island (or the meadow of the eggs) into $OUT and takes pictures of it (meant for tools/work.todo; at home: OUT=/tmp/x tools/view/isle.sh island)
cd "$(git rev-parse --show-toplevel)"; D=game/dist/assets/lands; mkdir -p "$OUT"
[ -f game/dist/assets/race/cloud-sheet.webp ] || cp game/assets/race/cloud-sheet.webp game/dist/assets/race/ 2>/dev/null || python3 tools/lands/clouds.py game/dist/assets/race
for ID in "$@"; do
  python3 tools/lands/export_land.py $ID --out "$OUT" > "$OUT/$ID.log" 2>&1 || { tail -30 "$OUT/$ID.log"; exit 1; }
  grep -v "triangles, .* points$" "$OUT/$ID.log" | tail -20; cp "$OUT/$ID.bin" "$OUT/leaf-$ID.webp" $D/
  if [ $ID = island ]; then python3 tools/view/isle.py "$OUT/island.jpg" home toy:teddy 20,20,6,1.4,-4.3 -30,16,6.5,3.2,2.2 60,14,7,-2.8,4.9 150,24,9,5,-3 home,night 20,20,6,1.4,-4.3,night toy:fox,night 0,10,8,-5.2,1.4 dpr=${DPR:-1.4} cols=5
  else python3 tools/view/meadow.py "$OUT/$ID.jpg" 'what=box' 'what=box&yaw=30&pitch=14' 'what=toy' 'what=box&yaw=-32&pitch=4' 'what=box&night=1' 'what=none&night=1&yaw=25' dpr=${DPR:-1.4}; fi
done
