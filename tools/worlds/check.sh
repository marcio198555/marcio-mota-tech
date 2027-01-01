#!/bin/bash
# check.sh LEVEL WORLD : builds the game of the worktree and looks at one world: home (night, day, two moments), boards (night, day)
[ -n "$NOBUILD" ] || { cd /home/claude/wt/t-worlds/game && /home/claude/v5/one.sh bash -c "npx tsc -p . --noEmit && npm run build" > /tmp/w/build.log 2>&1; tail -3 /tmp/w/build.log; }; cd /home/claude/team/worlds; export DIST5=/home/claude/wt/t-worlds/game/dist
for t in dark light; do /home/claude/v5/one.sh timeout 170 python3 homeview.py shots/home-$2-$t.jpg $2 theme=$t times=2.5,4.2 max=1000 2>&1 | tail -2; /home/claude/v5/one.sh timeout 170 python3 worlds5.py shots/board-$2-$t.jpg levels=$1,$(($1+7)) theme=$t cols=2 max=1000 2>&1 | tail -2; done
python3 - "$2" <<'P'
import sys; from PIL import Image; w=sys.argv[1]; L=[Image.open(f'shots/{k}-{w}-{t}.jpg') for t in ('dark','light') for k in ('home','board')]; h=min(i.height for i in L); L=[i.resize((round(i.width*h/i.height),h),Image.LANCZOS) for i in L]; o=Image.new('RGB',(sum(i.width for i in L)+30,h),'white'); x=0
for i in L: o.paste(i,(x,0)); x+=i.width+10
o.save(f'shots/check-{w}.jpg',quality=88); print(o.size)
P
