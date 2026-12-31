#!/bin/bash
# night.sh : runs here through the night: when the machines have enlarged a batch of worlds and painted their closed eyes, it brings them into the game,
# asks for the films, builds, tests and commits on f8-worlds; a sheet of every batch for the eye: shots/batch-N.jpg ; log: night.log
cd /home/claude/team/worlds; say() { echo "$(date +%H:%M) $*" | tee -a night.log; }
ids() { python3 - "$@" <<'P'
import sys, json; sys.path.insert(0,'/home/claude/team/worlds'); import importlib; N=importlib.import_module('next'); V=json.load(open('/home/claude/team/worlds/versions.json'))
print(' '.join(l.split()[0] for w in sys.argv[1:] for l in N.lines(w,*V[w])))
P
}
there() { for n in "$@"; do [ -s out/$n/STATE.txt ] || return 1; done; }
until_there() { local e=$(( $(date +%s) + $1*60 )); shift; while ! there "$@"; do ./get.sh > /dev/null 2>&1; there "$@" && break; [ $(date +%s) -gt $e ] && return 1; sleep 60; done; }
sheet() { python3 - "$@" <<'P'
import sys, json, os
from PIL import Image
G='/home/claude/wt/t-worlds/game/assets/worlds/'; E=json.load(open('/home/claude/wt/t-worlds/tools/worlds/eyes.json')); n=sys.argv[1]; W=sys.argv[2:]; s=300; o=Image.new('RGB',(len(W)*(2*s+8),2*s+2*240+12),'white')
for i,w in enumerate(W):
    for j,q in enumerate((w,w+'-day')):
        a=Image.open(G+q+'.webp').convert('RGB'); x=i*(2*s+8)+j*(s+2); o.paste(a.resize((s,2*s),Image.LANCZOS),(x,0))
        if q in E and os.path.exists(G+'e/'+q+'.webp'):
            ex,ey,ew,eh=E[q]; Wd,H=a.size; c=a.crop((round(ex*Wd),round(ey*H),round((ex+ew)*Wd),round((ey+eh)*H))); e=Image.open(G+'e/'+q+'.webp').resize(c.size,Image.LANCZOS); d=c.copy(); d.paste(e,(0,0),e); o.paste(c.resize((236,236)),(x,2*s+4)); o.paste(d.resize((236,236)),(x,2*s+244))
o.save(f'/home/claude/team/worlds/shots/batch-{n}.jpg',quality=86)
P
}
k=0
for B in "glacier volcano ocean neon zen space|Glacier, volcano, ocean, neon city, zen garden and space" "rainbow blossom daily picture newyear rush|Rainbow land, cherry blossom, the daily board, the painter's table, New Year and the race" "aurora jungle reef crystal peaks storm|Northern lights, jungle, reef, crystal cave, peaks and storm"; do
  k=$((k+1)); W=${B%%|*}; T=${B##*|}; say "batch $k: $W: waiting for the machines"
  until_there 300 $(ids $W) || { say "batch $k: not all results came in 5 hours: $(for n in $(ids $W); do [ -s out/$n/STATE.txt ] || echo -n "$n "; done)"; continue; }
  say "batch $k: into the game"; ./batch.sh in $W >> night.log 2>&1
  until_there 60 $(for w in $W; do echo film-$w; done) || { say "batch $k: films missing"; continue; }
  ./batch.sh out "$T are painted like a film, by night and by day, with depth, living land and new opening films" $W >> night.log 2>&1 && say "batch $k: committed $(git -C /home/claude/wt/t-worlds log --oneline | head -1 | cut -c1-8)" || say "batch $k: NOT committed (build or test), see night.log"
  sheet $k $W
done
cd /home/claude/wt/t-worlds/game && /home/claude/v5/one.sh npm test > /tmp/w/test-night.log 2>&1; cd /home/claude/team/worlds; say "npm test: $(tail -1 /tmp/w/test-night.log)"; echo all > paint/stop.txt; (cd paint; git add -A; git commit -qm "The machines may go home"; git push -q origin HEAD:refs/heads/fletch-worlds-in 2>&1 | grep -v remote); say "done"
