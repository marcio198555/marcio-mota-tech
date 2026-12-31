#!/bin/bash
# worker.sh : a machine that stays and takes one task after the other from todo.txt (newest version on the branch fletch-worlds-in). So the place in the queue is kept, and work can be added while it runs.
# todo.txt: ID [after=ID,ID] command   ; the first line that nobody has claimed yet is taken. Claims: refs/fw/claim/ID, results: refs/fw/out/ID (not branches: nobody fetches them by accident).
# stop.txt: names of machines that stop after their present task ("all" stops everybody). 20 minutes without work: the machine is given back.
U="https://x-access-token:$TOKEN@github.com/$GITHUB_REPOSITORY"; NS=refs/fw; G="git -c user.name=fletch -c user.email=fletch@users.noreply.github.com"; export U NS G
START=$(date +%s); END=$((START+5*3600+900)); idle=0; mkdir -p out m keepraw
load() { . ./lib.sh; keep() { :; }; }
raw() { # ID : the painted picture of another task as keepraw/ID.png
  [ -s keepraw/$1.png ] && return 0; rm -rf /tmp/r; mkdir -p /tmp/r; ( cd /tmp/r; git init -q; git fetch -q --depth 1 "$U" $NS/out/$1 && git checkout -q FETCH_HEAD ); python3 -c "
from PIL import Image; Image.open('/tmp/r/$1.webp').convert('RGB').save('keepraw/$1.png')"; [ -s keepraw/$1.png ]; }
put() { rm -rf /tmp/k; mkdir -p /tmp/k; cp -r out/. /tmp/k/; ( cd /tmp/k; for f in *.log; do [ -f "$f" ] && tail -c 30000 "$f" > /tmp/x && mv /tmp/x "$f"; done; echo "$1  $JOB  $(date -u +%T)  $KIND" > STATE.txt; git init -q; git add -A; $G commit -qm "Worlds: $1"; for i in 1 2 3 4; do git push -qf "$U" HEAD:$NS/out/$1 && break; sleep 9; done ); }
claim() { rm -rf /tmp/c; mkdir -p /tmp/c; ( cd /tmp/c; git init -q; echo "$JOB $GITHUB_RUN_ID $(date -u +%FT%T) $RANDOM$RANDOM" > who; git add who; $G commit -qm "$1 $JOB"; git push -q "$U" HEAD:$NS/claim/$1 2> /tmp/claim.err ); }
# --- the tasks
night() { # WORLD SEED HOLD [r] : the night from the colour sketch
  local p=$1; [ "$4" = r ] && p=$1-r; mage $ID ${W:-768} ${H_:-1536} $2 prompts/$p.txt ref/$1-k.jpg ${3:-0.97}; dist $ID; }
day() { # WORLD NIGHT SEED : the day from the painted night
  raw $2 && mage $ID ${W:-768} ${H_:-1536} $3 prompts/$1-day.txt keepraw/$2.png 1; dist $ID; }
big() { # PICTURE [W H] : enlarged
  need seedvr2; raw $1 && seed2 keepraw/$1.png $ID ${2:-1536} ${3:-3072}; }
eyes() { # PICTURE PROMPT x y side SEED : a face close up with other eyes
  raw $1 && close $ID keepraw/$1.png $3 $4 $5 512 $6 prompts/who/$2.txt; }
while [ $(date +%s) -lt $END ]; do
  git fetch -q --depth 1 origin fletch-worlds-in && git reset -q --hard FETCH_HEAD; load
  grep -qwE "all|$JOB" stop.txt 2>/dev/null && { echo "stop"; break; }
  R=$(git ls-remote "$U" "$NS/*" | awk '{print $2}'); ID=""
  while read -r id rest; do
    case "$id" in ''|'#'*) continue;; esac
    grep -qx "$NS/claim/$id" <<< "$R" && continue
    if [[ "$rest" == after=* ]]; then d=${rest%% *}; d=${d#after=}; ok=1; for q in ${d//,/ }; do grep -qx "$NS/out/$q" <<< "$R" || ok=0; done; [ $ok = 1 ] || continue; rest=${rest#* }; fi
    if claim "$id"; then ID=$id; C=$rest; break; else grep -qiE "denied|403|not allowed|invalid|prohibited" /tmp/claim.err && { cat /tmp/claim.err; NS=refs/heads/fw; }; fi
  done < todo.txt
  if [ -z "$ID" ]; then idle=$((idle+1)); [ $idle -gt 40 ] && { echo "nothing to do"; break; }; sleep 30; continue; fi
  idle=0; rm -rf out; mkdir -p out; export ID; echo "=== $(date -u +%T) $ID : $C"; need mage > /tmp/need.log 2>&1; eval "$C" > out/job.log 2>&1; tail -n 14 out/job.log; put "$ID"
done
