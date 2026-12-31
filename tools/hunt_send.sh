#!/bin/bash
# tools/hunt_send.sh : 200 seeds of tools/hunt5.py (pretend chip) on the free machines, from this worktree's last commit.
# Results: /home/claude/v5/far.sh hunt fetch  ->  /home/claude/team/hunt/far/h*-a.txt, h*-b.txt ; lines with '!!' are finds.
set -e
cd "$(git rev-parse --show-toplevel)"
export GIT_INDEX_FILE=$(mktemp -u)
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
git read-tree HEAD
todo=$(for i in 0 1 2 3 4 5 6 7; do a=$((1000+i*25))
  echo "h$i | python3 -u tools/fake.py tools/hunt5.py $a $((a+13)) 150 > \$OUT/h$i-a.txt 2>&1 & python3 -u tools/fake.py tools/hunt5.py $((a+13)) $((a+25)) 150 > \$OUT/h$i-b.txt 2>&1 ; wait"
done)
git update-index --add --cacheinfo 100644,$(echo "$todo" | git hash-object -w --stdin),tools/work.todo
c=$(git commit-tree "$(git write-tree)" -p HEAD -m "robots: 200 seeds")
[ "$1" = dry ] && { git show "$c:tools/work.todo"; exit 0; }
git push -q -f origin "$c:refs/heads/fletch-work/hunt" 2>&1 | sed 's#//[^@]*@#//***@#'
echo "sent: 200 seeds, 8 jobs"
