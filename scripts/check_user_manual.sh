#!/usr/bin/env bash
set -euo pipefail

# Verifies that user-facing code changes also update docs/USER_MANUAL.md.
# Usage: ./scripts/check_user_manual.sh [base_ref]

BASE_REF="${1:-origin/main}"

if ! git rev-parse --verify "$BASE_REF" >/dev/null 2>&1; then
  BASE_REF="HEAD~1"
fi

CHANGED_FILES="$(git diff --name-only "$BASE_REF"...HEAD)"

if [[ -z "$CHANGED_FILES" ]]; then
  echo "No changed files compared to ${BASE_REF}."
  exit 0
fi

USER_FACING_REGEX='^(frontend/src/|backend/src/career_command_center/infrastructure/api/)'
TEST_ONLY_REGEX='(\.test\.tsx?$|\.spec\.tsx?$|/test/)'

USER_FACING_CHANGES="$(
  echo "$CHANGED_FILES" \
    | grep -E "$USER_FACING_REGEX" \
    | grep -Ev "$TEST_ONLY_REGEX" || true
)"

if [[ -z "$USER_FACING_CHANGES" ]]; then
  echo "No user-facing source changes detected; docs/USER_MANUAL.md update not required."
  exit 0
fi

if echo "$CHANGED_FILES" | grep -qx "docs/USER_MANUAL.md"; then
  echo "OK: docs/USER_MANUAL.md was updated alongside user-facing changes."
  exit 0
fi

if git log -n 1 --pretty=%B | grep -q '\[docs-skip\]'; then
  echo "Skipping docs/USER_MANUAL.md check due to explicit [docs-skip] marker."
  exit 0
fi

echo "ERROR: User-facing files changed without updating docs/USER_MANUAL.md:" >&2
echo "$USER_FACING_CHANGES" | sed 's/^/  - /' >&2
echo "Update docs/USER_MANUAL.md to document the new/changed behavior (or include [docs-skip] in the commit message if purely internal)." >&2
exit 1
