#!/bin/bash
# isle.sh island|meadow ... : bakes the island (or the meadow of the eggs) into $OUT and takes pictures of it: day, night, lying, small, on a slow phone
# (meant for tools/work.todo; at home: OUT=/tmp/x tools/view/isle.sh island)
cd "$(git rev-parse --show-toplevel)"; D=game/dist/assets/lands; mkdir -p "$OUT"
[ -f game/dist/assets/race/cloud-sheet.webp ] || cp game/assets/race/cloud-sheet.webp game/dist/assets/race/ 2>/dev/null || python3 tools/lands/clouds.py game/dist/assets/race
A="20,18,5.5,2,-4 60,14,7,-2.8,4.9 150,20,9,6,-4 0,10,8,-5.2,1.4"
for ID in "$@"; do
  python3 tools/lands/export_land.py $ID --out "$OUT" > "$OUT/$ID.log" 2>&1 || { tail -30 "$OUT/$ID.log"; exit 1; }
  grep -v "triangles, .* points$" "$OUT/$ID.log" | tail -20; cp "$OUT/$ID.bin" "$OUT/leaf-$ID.webp" $D/; cp "$OUT/$ID.bin" "$OUT/leaf-$ID.webp" game/assets/lands/
  if [ $ID = island ]; then
    python3 tools/view/isle.py "$OUT/island-day.jpg" home toy:teddy $A dpr=1.5 cols=6
    python3 tools/view/isle.py "$OUT/island-night.jpg" home,night toy:fox,night 20,18,5.5,2,-4,night 150,20,9,6,-4,night 0,10,8,-5.2,1.4,night dpr=1.5 cols=5
    python3 tools/view/isle.py "$OUT/island-lying.jpg" home 20,18,5.5,2,-4 0,10,8,-5.2,1.4 home,night w=860 h=412 dpr=1.25 cols=2
    python3 tools/view/isle.py "$OUT/island-small.jpg" home 20,18,5.5,2,-4 home,night w=320 h=568 dpr=1.25
    python3 tools/view/isle.py "$OUT/island-slow.jpg" home 20,18,5.5,2,-4 0,10,8,-5.2,1.4 thin=2 dpr=1.25
  else
    python3 tools/view/meadow.py "$OUT/$ID-tall.jpg" 'what=box' 'what=box&yaw=30&pitch=14' 'what=toy' 'what=box&yaw=-32&pitch=4' 'what=box&night=1' 'what=none&night=1&yaw=25' dpr=1.5
    python3 tools/view/meadow.py "$OUT/$ID-lying.jpg" 'what=box' 'what=toy&night=1' 'what=none&yaw=30' w=860 h=412 dpr=1.25 cols=2
    python3 tools/view/meadow.py "$OUT/$ID-small.jpg" 'what=box' 'what=toy' 'what=box&night=1' w=320 h=568 dpr=1.25; fi
done
