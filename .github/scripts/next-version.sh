#!/usr/bin/env bash
# Prints the next version: major and minor come from package.json, and the last
# digit is one more than the highest existing release, published or draft.
set -euo pipefail

IFS=. read -r major minor patch <<< "$(node -p "require('./package.json').version")"

tags=$(gh release list --limit 100 --json tagName --jq '.[].tagName')

next=$patch
while read -r tag; do
    # A two-part tag such as v2.0 counts as 2.0.0
    if [[ $tag =~ ^v$major\.$minor(\.([0-9]+))?$ ]]; then
        candidate=$(( ${BASH_REMATCH[2]:-0} + 1 ))
        if (( candidate > next )); then next=$candidate; fi
    fi
done <<< "$tags"

echo "$major.$minor.$next"
