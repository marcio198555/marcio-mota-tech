#!/bin/sh
# The loading picture and the small picture of a circuit from the first view of its flight: tools/view/loads_tour.sh <id>  (after a bake into game/dist)
V=$(python3 -c "import gzip,json,struct;d=gzip.open('game/dist/assets/race/$1.bin').read();n=struct.unpack('<I',d[:4])[0];t=json.loads(d[4:4+n])['tour'][0];print('eye=%s,%s,%s;look=%s,%s,%s;focal=.9'%tuple(t[:6]))")
exec python3 tools/view/loads.py "$1" "$V"
