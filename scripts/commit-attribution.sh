#!/bin/sh
# Keeps AI attribution out of git history.
#   commit-attribution.sh <message-file>   strip attribution lines, reject leftovers
#   commit-attribution.sh --range <range>  reject existing commits (CI)
set -eu

attribution='^[[:space:]]*(co-authored-by|signed-off-by):.*(claude|anthropic)|^[[:space:]]*claude-session:|generated with.*claude'
name='claude|anthropic'
email='@anthropic\.com'

fail() {
  echo "error: $1" >&2
  exit 1
}

if [ "$1" = "--range" ]; then
  commits=$(git rev-list "$2")
  for sha in $commits; do
    if git log -1 --format='%ae %ce' "$sha" | grep -qiE "$email" ||
      git log -1 --format=%B "$sha" | grep -qiE "$name"; then
      fail "commit $sha contains AI attribution"
    fi
  done
  exit 0
fi

file=$1
cleaned=$(mktemp)
trap 'rm -f "$cleaned"' EXIT
grep -viE "$attribution" "$file" >"$cleaned" || [ $? -eq 1 ]
cat "$cleaned" >"$file"

# Ignore the diff that `git commit --verbose` appends, and comment lines.
if sed '/^# -* >8 -*$/,$d' "$file" | grep -v '^#' | grep -qiE "$name"; then
  fail "commit message mentions an AI tool, reword it"
fi
if { git var GIT_AUTHOR_IDENT; git var GIT_COMMITTER_IDENT; } | grep -qiE "$email"; then
  fail "commit author or committer is an AI tool, set your own git user"
fi
