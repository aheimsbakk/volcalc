#!/usr/bin/env bash
# Bumps the release version stored in VERSION.
#
# Usage:
#   scripts/bump-version.sh patch   # 0.0.1 -> 0.0.2
#   scripts/bump-version.sh minor   # 0.0.1 -> 0.1.0
#   scripts/bump-version.sh major   # 0.0.1 -> 1.0.0
#
# Prints "<old> -> <new>" on success. Creates VERSION holding 0.0.0 when the
# file is absent, so the first call of a new repository yields 0.0.1.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
file="$root/VERSION"
part="${1:-}"

case "$part" in
patch | minor | major) ;;
*)
	echo "usage: scripts/bump-version.sh [patch|minor|major]" >&2
	exit 2
	;;
esac

if [ ! -f "$file" ]; then
	printf '0.0.0\n' >"$file"
fi

current="$(tr -d '[:space:]' <"$file")"
if ! printf '%s' "$current" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$'; then
	echo "VERSION must hold X.Y.Z, found: $current" >&2
	exit 1
fi

IFS='.' read -r major minor patch <<EOF
$current
EOF

case "$part" in
major)
	major=$((major + 1))
	minor=0
	patch=0
	;;
minor)
	minor=$((minor + 1))
	patch=0
	;;
patch) patch=$((patch + 1)) ;;
esac

next="$major.$minor.$patch"
printf '%s\n' "$next" >"$file"
echo "$current -> $next"
