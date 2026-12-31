#!/bin/bash
# one.sh COMMAND ... : heavy work (builds, browsers, baking) waits here for a free place: this machine has two cores only. Three at a time, first come first served.
mkdir -p /tmp/q; T="/tmp/q/$(date +%s%N)-$$"; : > "$T"; trap 'rm -f "$T"' EXIT
for i in $(seq 1 3600); do
  n=0; for f in $(ls /tmp/q | sort); do p=${f##*-}; [ -d "/proc/$p" ] || { rm -f "/tmp/q/$f"; continue; }; [ "/tmp/q/$f" = "$T" ] && break; n=$((n+1)); done
  if [ $n -lt 3 ]; then for s in 1 2 3; do exec 9>/tmp/place$s; if flock -n 9; then rm -f "$T"; "$@"; r=$?; flock -u 9; exit $r; fi; done; fi
  sleep 1
done
echo 'no free place'; exit 9
