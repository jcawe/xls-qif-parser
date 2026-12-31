#!/usr/bin/env bash
# Creates the draft release for VERSION and removes the drafts it replaces.
# Usage: VERSION=1.2.3 draft-release.sh <directory with the executables>
set -euo pipefail

assets_dir="$1"
tag="v$VERSION"
notes=$(mktemp)

previous=$(gh release list --exclude-drafts --exclude-pre-releases --limit 1 --json tagName --jq '.[0].tagName // ""')
{
    echo "# What's new:"
    git log --first-parent --pretty='* %s' --invert-grep --grep='^Bump ' --grep='/dependabot/' \
        ${previous:+"$previous..HEAD"}
} > "$notes"

# Only drafts made by this script: their title is "Version <tag without v>"
replaced=$(gh release list --limit 100 --json tagName,name,isDraft \
    --jq '.[] | select(.isDraft and .name == "Version " + (.tagName | ltrimstr("v"))) | .tagName')

gh release create "$tag" "$assets_dir"/* --draft --title "Version $VERSION" --notes-file "$notes" --target "$GITHUB_SHA"

# The new draft exists at this point, so it is safe to delete the old ones
for old in $replaced; do
    if [ "$old" != "$tag" ]; then gh release delete "$old" --yes; fi
done
