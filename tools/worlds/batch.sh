#!/bin/bash
# batch.sh in WORLD ... : brings finished worlds into the game (pictures, depth, movement, lids, portrait) and asks the machines for their films
# batch.sh out "message" WORLD ... : the films are back: into the game, menu light, build, worlds test, commit
cd /home/claude/team/worlds; M=$1; shift
if [ "$M" = in ]; then
  for w in "$@"; do n=$(python3 -c "import json;v=json.load(open('versions.json'))['$w'];print(v[0],v[1])"); set -- "$@"; python3 bring.py $w $n look=/tmp/w/l-$w.jpg 2>&1 | grep -E "edges|rror|assert"; python3 bring.py lids $w $n 2>&1 | tail -2; done
  python3 - "$@" <<'P'
import sys; p='/home/claude/team/worlds/paint/todo.txt'; L=open(p).read().rstrip('\n').split('\n'); L[1:1]=[f'film-{w} films {w} {w}-day' for w in sys.argv[1:]]; open(p,'w').write('\n'.join(L)+'\n')
P
  cd paint; git add -A; git commit -qm "Films: $*" | tail -1; git push -q origin HEAD:refs/heads/fletch-worlds-in 2>&1 | grep -v remote
else
  MSG=$1; shift; python3 bring.py films "$@" || exit 1; ./tools.sh > /dev/null; cd /home/claude/wt/t-worlds && python3 tools/land_light.py | tail -1 && cd game && /home/claude/v5/one.sh bash -c "npx tsc -p . --noEmit && npm run build" 2>&1 | tail -1 && cd .. && (timeout 280 /home/claude/v5/one.sh python3 tools/e2e_worlds.py 2>&1 | grep -E "FAIL|ALL OK") && git add -A && git commit -qm "$MSG" && git log --oneline | head -1
fi
