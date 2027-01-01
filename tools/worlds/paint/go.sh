#!/bin/bash
# go.sh MANY NAME... "message" : sends the jobs NAME (jobs/NAME.sh) to the free machines, at most MANY at once. The names go straight into the workflow file (no extra job that would wait in the queue).
cd "$(dirname "$0")"; M=$1; shift; MSG="${@: -1}"; N=("${@:1:$#-1}"); for n in "${N[@]}"; do [[ $n == w[0-9]* ]] || { [ -f jobs/$n.sh ] && bash -n jobs/$n.sh; } || { echo "no job $n"; exit 1; }; done; bash -n lib.sh || exit 1
L=$(printf '"%s", ' "${N[@]}"); sed "s/@MANY@/$M/; s/@ITEMS@/${L%, }/" workflow.tpl > .github/workflows/fletch-paint-worlds.yml; echo "$(date -u +%FT%T) ${N[*]}" > run.txt
git add -A && git commit -qm "$MSG" && git push -q origin HEAD:refs/heads/fletch-worlds-in 2>&1 | grep -v remote; sleep 4; gh run list --repo marcio198555/marcio-mota-tech --workflow fletch-paint-worlds.yml --limit 1 --json databaseId,status,displayTitle --jq '.[] | [.databaseId,.status,.displayTitle] | @tsv'
