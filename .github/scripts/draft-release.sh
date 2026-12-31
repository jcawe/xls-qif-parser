#!/usr/bin/env bash
# Creates or refreshes the draft release for the version in package.json.
# Usage: draft-release.sh <directory with the executables>
set -euo pipefail

assets_dir="$1"
version=$(node -p "require('./package.json').version")
tag="v$version"
notes=$(mktemp)

draft=$(gh release view "$tag" --json isDraft --jq .isDraft 2>/dev/null || echo "missing")

if [ "$draft" = "false" ]; then
    echo "::warning::$tag is already published. Bump the version in package.json to get a new draft."
    exit 0
fi

previous=$(gh release list --exclude-drafts --exclude-pre-releases --limit 1 --json tagName --jq '.[0].tagName // ""')
{
    echo "# What's new:"
    git log --first-parent --pretty='* %s' --invert-grep --grep='^Bump ' --grep='/dependabot/' \
        ${previous:+"$previous..HEAD"}
} > "$notes"

options=(--title "Version $version" --notes-file "$notes" --target "$GITHUB_SHA")

if [ "$draft" = "true" ]; then
    gh release edit "$tag" "${options[@]}"
    gh release upload "$tag" "$assets_dir"/* --clobber
else
    gh release create "$tag" "$assets_dir"/* --draft "${options[@]}"
fi
