#!/bin/bash
# get.sh [NAME ...] : fetches what my machines have finished so far into /home/claude/team/worlds/out/NAME/ ; without names: all that changed. (old jobs: branches fletch-worlds-out/NAME; staying machines: refs/fw/out/NAME)
# Goes through a small repository of its own (/home/claude/team/worlds/in.git), never through the shared one.
O=/home/claude/team/worlds/out; B=/home/claude/team/worlds/in.git; mkdir -p $O /tmp/w; [ -d $B ] || git init -q --bare $B; U=https://github.com/marcio198555/marcio-mota-tech
L=$(git ls-remote $U 'refs/heads/fletch-worlds-out/*' 'refs/fw/out/*' 'refs/heads/fw/out/*') || { echo "ls-remote failed"; exit 1; }
echo "$L" | while read s r; do n=${r#refs/heads/fletch-worlds-out/}; n=${n#refs/fw/out/}; n=${n#refs/heads/fw/out/}; [ -z "$n" ] && continue
  if [ $# -gt 0 ]; then echo " $* " | grep -q " $n " || continue; fi
  [ "$(cat $O/$n/.sha 2>/dev/null)" = "$s" ] && continue
  git -C $B fetch -q --depth 1 $U "+$r:refs/x/$n" || { echo "$n: fetch failed"; continue; }
  mkdir -p $O/$n && git -C $B archive refs/x/$n | tar -x -C $O/$n && echo "$s" > $O/$n/.sha && echo "== $n: $(cat $O/$n/STATE.txt 2>/dev/null) : $(ls $O/$n | grep -E 'webp|png' | tr '\n' ' ')"
done
