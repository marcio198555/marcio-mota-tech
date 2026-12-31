#!/bin/bash
# waitfor.sh MINUTES NAME ... : fetches every 30 s until all named results are there (or the time is over)
E=$(( $(date +%s) + $1*60 )); shift; while :; do ./get.sh | cut -c1-90; m=0; for n in "$@"; do [ -s out/$n/$n.webp ] || [ -s out/$n/STATE.txt ] || m=1; done; [ $m = 0 ] && break; [ $(date +%s) -gt $E ] && { echo "time over"; break; }; sleep 30; done; date
