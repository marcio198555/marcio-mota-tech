#!/bin/bash
# fetch.sh <run number> : results of one farm run -> /home/claude/film/renders/<run number>
set -e; N=$1; D=/home/claude/film/renders/$N; mkdir -p $D; cd /home/claude/farm
git fetch -q origin +refs/heads/fletch-renders-$N:refs/remotes/origin/fletch-renders-$N
git archive origin/fletch-renders-$N | tar -x -C $D; ls -la $D | awk '{print $5, $9}'
