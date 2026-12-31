#!/bin/bash
# pairjob.sh JOB SEED WORLD[:r] ... : writes jobs/JOB.sh: for every world the night from the colour sketch, the day from the painted night, the distances of both. ":r" = the figure is still a rough shape (prompt WORLD-r). HOLD (default .97) from the environment.
cd "$(dirname "$0")"; J=$1; S=$2; shift 2; { echo "need mage"; for w in "$@"; do n=${w%:r}; p=$n; [ "$w" != "$n" ] && p=$n-r
  [ -s ref/$n-k.jpg ] && [ -s prompts/$p.txt ] && [ -s prompts/$n-day.txt ] || { echo "missing $w" >&2; exit 1; }
  echo "mage $J-$n 768 1536 $S prompts/$p.txt ref/$n-k.jpg ${HOLD:-0.97}"; echo "mage $J-$n-day 768 1536 $S prompts/$n-day.txt keepraw/$J-$n.png"; echo "dist $J-$n $J-$n-day"; done; } > jobs/$J.sh; cat jobs/$J.sh
