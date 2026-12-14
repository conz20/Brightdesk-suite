#!/usr/bin/env bash
# Fetch open PRs and compare data for the given Brightdesk repos into the current directory.
# Usage: fetch_open_prs.sh suite Notes AI ...   then: python3 classify_open_prs.py > report.md
# Uses only the GitHub REST API (gh api). Read-only.
set -euo pipefail
for r in "$@"; do
  : > "$r.jsonl"; p=1
  while :; do
    out=$(gh api "repos/conz20/Brightdesk-$r/pulls?state=open&per_page=100&page=$p" \
      --jq '.[] | {n:.number,t:.title,h:.head.ref,hs:.head.sha,b:.base.ref,c:.created_at,u:.updated_at,d:.draft,a:.user.login,labels:[.labels[].name]} | @json')
    [ -z "$out" ] && break
    echo "$out" >> "$r.jsonl"
    [ "$(echo "$out" | wc -l)" -lt 100 ] && break
    p=$((p+1))
  done
  : > "$r.cmp"
  while read -r line; do
    n=$(jq -r .n <<<"$line"); b=$(jq -r .b <<<"$line"); hs=$(jq -r .hs <<<"$line")
    gh api "repos/conz20/Brightdesk-$r/compare/$b...$hs?per_page=100" \
      --jq "{n:$n,st:.status,ah:.ahead_by,bh:.behind_by,files:[.files[]?.filename]|sort} | @json" 2>/dev/null \
      >> "$r.cmp" || echo "{\"n\":$n,\"err\":true}" >> "$r.cmp"
  done < "$r.jsonl"
done
