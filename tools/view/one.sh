#!/bin/bash
# one.sh COMMAND ... : heavy work (builds, browsers, baking) waits here for a free place: this machine has two cores only. At most two at a time.
for i in $(seq 1 1800); do for s in 1 2; do exec 9>/tmp/place$s; if flock -n 9; then "$@"; r=$?; flock -u 9; exit $r; fi; done; sleep 1; done; echo 'no free place'; exit 9
