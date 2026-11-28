#!/usr/bin/env bash
# Checks CHANGELOG.md against the shape this repository requires: one
# "# Changelog" heading, a version section matching VERSION with a YYYY-MM-DD
# date, and why/model/tags metadata in that section.
#
# Usage: scripts/validate-changelog.sh
#
# Exits 0 when the changelog is valid, 1 with one line per problem.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
changelog="$root/CHANGELOG.md"
version_file="$root/VERSION"
status=0

fail() {
	echo "FAIL: $1" >&2
	status=1
}

if [ ! -f "$changelog" ]; then
	echo "FAIL: CHANGELOG.md missing" >&2
	exit 1
fi
if [ ! -f "$version_file" ]; then
	echo "FAIL: VERSION missing; run scripts/bump-version.sh" >&2
	exit 1
fi

heading_count="$(grep -c '^# Changelog$' "$changelog" || true)"
if [ "$heading_count" -ne 1 ]; then
	fail "expected exactly one '# Changelog' heading, found $heading_count"
fi

version="$(tr -d '[:space:]' <"$version_file")"
if ! grep -Eq "^## \[$version\] - [0-9]{4}-[0-9]{2}-[0-9]{2}$" "$changelog"; then
	fail "no '## [$version] - YYYY-MM-DD' section in CHANGELOG.md"
fi

newest="$(grep -m1 '^## \[' "$changelog" || true)"
if [ "$newest" != "## [$version] - ${newest##* - }" ]; then
	fail "newest section '$newest' is not version [$version]"
fi

entry="$(awk -v marker="## [$version]" 'index($0, marker) == 1 { found = 1; next }
  found && /^## / { exit }
  found { print }' "$changelog")"

for key in why model tags; do
	if ! printf '%s\n' "$entry" | grep -q "^- \*\*${key}:\*\*"; then
		fail "section [$version] is missing the '$key' metadata bullet"
	fi
done

if [ "$status" -eq 0 ]; then
	echo "CHANGELOG.md ok for version $version"
fi
exit "$status"
