#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

products=(
  01-Brightdesk-Pages
  02-Brightdesk-Sheets
  03-Brightdesk-Decks
  04-Brightdesk-Notes
  05-Brightdesk-Database
  06-Brightdesk-Forms
  07-Brightdesk-Lists
  08-Brightdesk-Planner
  09-Brightdesk-To-Do
  10-Brightdesk-Workspace
)

# Initialise from the exact commits currently pinned by the Suite first.
git submodule sync --recursive
git submodule update --init --recursive -- "${products[@]}"

# Do not overwrite edits made inside any product checkout.
for product in "${products[@]}"; do
  if [[ -n "$(git -C "$ROOT/$product" status --porcelain)" ]]; then
    printf 'Refusing to update %s: its submodule checkout has local changes.\n' "$product" >&2
    exit 1
  fi
done

# Each submodule tracks main through .gitmodules. Only update the Suite's gitlinks.
git submodule update --remote --checkout -- "${products[@]}"
git add -- "${products[@]}"

printf '\nUpdated standalone product source pins:\n'
git submodule status -- "${products[@]}"
printf '\nReview and commit the staged gitlink changes in Brightdesk-suite.\n'
