#!/usr/bin/env sh
# Copy the skill's reusable kit into the site so pages can import /assets/energy/*.
# Usage: sh tools/sync-assets.sh   (from any directory)
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
root=$(dirname -- "$here")
src="$root/skill/google-energy-design/assets"
dst="$root/site/assets/energy"
[ -d "$src" ] || { echo "missing $src" >&2; exit 1; }
mkdir -p "$dst"
# Copy everything (overwrite); files removed from the skill are reported, not deleted.
cp -R "$src"/. "$dst"/
stale=""
for f in $(cd "$dst" && find . -type f | sed 's|^\./||'); do
  [ -e "$src/$f" ] || stale="$stale $f"
done
[ -z "$stale" ] || echo "note: not in skill assets (left in place):$stale"
count=$(cd "$dst" && find . -type f | wc -l | tr -d ' ')
echo "synced $src -> $dst ($count files)"
