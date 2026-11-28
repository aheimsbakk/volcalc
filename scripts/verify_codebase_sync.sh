#!/usr/bin/env bash
# Validates CODEBASE.md against the repository tree (CODEBASE.md section 8).
# Checks that every path in the CODEBASE.md directory tree and prose exists,
# that every file under src/, tests/, and scripts/ is named in CODEBASE.md,
# and that root-level files the document promises are present.
#
# Usage: scripts/verify_codebase_sync.sh   (run from anywhere; exits 1 on drift)
set -u
cd "$(dirname "$0")/.." || exit 1
doc=CODEBASE.md
fail=0

if [ ! -f "$doc" ]; then
	echo "FAIL: $doc not found"
	exit 1
fi

# 1. Root-level files the document promises.
for p in AGENTS.md BLUEPRINT.md CHANGELOG.md CODEBASE.md CONTRIBUTING.md \
	README.md VERSION package.json biome.json .gitignore; do
	if [ ! -e "$p" ]; then
		echo "FAIL: missing root file: $p"
		fail=1
	fi
done

# 2. Every src/, tests/, scripts/, docs/ path mentioned in prose or commands.
missing=""
for p in $(grep -oE '(src|tests|scripts|docs)/[A-Za-z0-9._/-]+' "$doc" | sed 's:/*$::' | sort -u); do
	if [ ! -e "$p" ]; then
		missing="$missing $p"
	fi
done
if [ -n "$missing" ]; then
	echo "FAIL: paths listed in $doc but missing from disk:$missing"
	fail=1
fi

# 3. Every entry of the fenced directory tree exists.
tree_paths=$(
	python3 - "$doc" <<'PY'
import re
import sys

stack = {}
in_fence = False
for line in open(sys.argv[1], encoding="utf-8"):
    line = line.rstrip("\n")
    if line.startswith("```"):
        in_fence = not in_fence
        continue
    if not in_fence:
        continue
    match = re.match(r"^(.*?)(?:\u251c|\u2514)\u2500\u2500 (.*)$", line)
    if not match:
        continue
    depth = len(match.group(1)) + 1
    name = match.group(2).split()[0].rstrip("/")
    stack[depth] = name
    for level in [key for key in stack if key > depth]:
        del stack[level]
    if depth == 1:
        continue
    print("/".join(stack[key] for key in sorted(stack)))
PY
)
if [ -n "$tree_paths" ]; then
	for p in $tree_paths; do
		if [ ! -e "$p" ]; then
			echo "FAIL: tree path missing from disk: $p"
			fail=1
		fi
	done
else
	echo "FAIL: no directory tree found in $doc"
	fail=1
fi

# 4. No source file is absent from the document (matched by file name).
for p in $(find src tests scripts -type f | sort); do
	if ! grep -qF "$(basename "$p")" "$doc"; then
		echo "FAIL: not named in $doc: $p"
		fail=1
	fi
done

if [ "$fail" -eq 0 ]; then
	echo "OK: $doc matches the repository tree."
fi
exit "$fail"
