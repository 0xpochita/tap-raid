#!/bin/sh
# Runs the attribution guard in a throwaway repository.
set -eu

script=$(cd "$(dirname "$0")" && pwd)/commit-attribution.sh
repo=$(mktemp -d)
trap 'rm -rf "$repo"' EXIT

# Hooks export GIT_* variables that would point back at the real repository.
unset $(git rev-parse --local-env-vars)
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com
export GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
cd "$repo"
git init -q

fail() {
  echo "FAIL: $1" >&2
  exit 1
}

printf 'feat: x\n\nbody\n\nCo-Authored-By: Claude <noreply@anthropic.com>\nCo-Authored-By: Ana <ana@example.com>\nClaude-Session: https://example.com\n' >msg
sh "$script" msg || fail "strippable message was rejected"
[ "$(cat msg)" = "$(printf 'feat: x\n\nbody\n\nCo-Authored-By: Ana <ana@example.com>')" ] ||
  fail "wrong lines stripped"

echo 'feat: written by claude' >msg
! sh "$script" msg 2>/dev/null || fail "mention was accepted"

printf 'feat: x\n# ------------------------ >8 ------------------------\n+claude\n' >msg
sh "$script" msg || fail "verbose diff was inspected"

echo 'feat: x' >msg
! GIT_AUTHOR_EMAIL=noreply@anthropic.com sh "$script" msg 2>/dev/null || fail "AI author was accepted"

git commit -q --allow-empty -m 'feat: clean'
sh "$script" --range HEAD || fail "clean history was rejected"
git commit -q --allow-empty -m 'feat: x' -m 'Co-Authored-By: Claude <noreply@anthropic.com>'
! sh "$script" --range HEAD~1..HEAD 2>/dev/null || fail "dirty history was accepted"
! sh "$script" --range no-such-ref 2>/dev/null || fail "invalid range was accepted"

echo "commit attribution: ok"
