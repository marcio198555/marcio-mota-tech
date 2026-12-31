#!/bin/bash
# far.sh NAME [wait] : in a worktree, sends its last commit to the free machines (jobs = tools/work.todo) and, with "wait", waits and fetches the results into /home/claude/team/NAME/far/
N=$1; T=$(git rev-parse --show-toplevel) || exit 1; cd "$T"; O=/home/claude/team/$N/far; mkdir -p "$O"
old=$(git ls-remote origin "refs/heads/fletch-work-out/$N" | cut -f1)
if [ "$2" != fetch ]; then git push -q -f origin "HEAD:refs/heads/fletch-work/$N" && echo "sent $(git rev-parse --short HEAD)"; fi
[ "$2" = wait ] && for i in $(seq 1 400); do sleep 15; new=$(git ls-remote origin "refs/heads/fletch-work-out/$N" | cut -f1); [ -n "$new" ] && [ "$new" != "$old" ] && break; done
if [ "$2" = wait ] || [ "$2" = fetch ]; then git fetch -q origin "+refs/heads/fletch-work-out/$N:refs/remotes/origin/fletch-work-out/$N" && git archive "origin/fletch-work-out/$N" | tar -x -C "$O" && cat "$O/SUMMARY.txt" && ls "$O"; fi
