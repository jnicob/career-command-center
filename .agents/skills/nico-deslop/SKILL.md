---
name: nico-deslop
description: Use when about to present, hand off, or commit AI-generated code that may carry slop such as noise comments that restate the code, changelog-style comments, unnecessary defensive checks or try/catch, any or type-escape casts, generic naming, dead code, one-use abstractions, or style inconsistent with the surrounding file; triggers include "/deslop", "clean up the PR", "remove slop", "de-slop this branch", "limpia el PR", "quita el slop"
---

# Remove AI Code Slop

Check the diff of the current branch against the main branch and remove AI-generated slop
introduced in this branch, so the change reads as if a careful human wrote it — consistent with
the file's existing style, no defensive bloat, no noise. This is a quality pass, not a bug hunt.

Repository-local rules override this skill.

## What to Remove

1. **Unnecessary comments** that a human wouldn't add:
   - Comments that restate what the code does (`# Create the task` above `task = create_task()`).
   - Changelog-style comments (`# Added in v2`, `# New: support for X`).
   - Comments explaining framework behavior (`# This is a dependency injection`).
   - Docstrings on simple/obvious private functions where logic is self-evident.
   - Agent-added `# TODO:` comments the user didn't ask for.

2. **Excessive defensive checks** that are abnormal for that area of the codebase:
   - Try/catch blocks wrapping code that can't fail in context, especially on trusted/validated
     codepaths.
   - Null checks on values already guaranteed by the framework (e.g. validated request fields).
   - Redundant type assertions after schema/model validation.

3. **Type escape hatches**:
   - `Any` / `as any` casts to get around type issues — fix the type instead.
   - `# type: ignore`, `@ts-ignore`, `@ts-expect-error` without a justifying comment.

4. **Style inconsistent with the file**:
   - Quote style (single vs double), spacing, indentation that doesn't match the file.
   - Import organization that doesn't match the existing pattern.
   - Brace placement / whitespace that doesn't match the surrounding class or module.

5. **Unnecessary abstractions**:
   - Helper functions used exactly once.
   - Constants for strings used once.
   - Wrapper classes/functions that add no value.

6. **Debug residue**:
   - `console.log` / `print` / stray logging that wasn't in similar existing handlers.

## Process

### Step 1 — Get changed files

```bash
# Detect the main branch, then the branch's changes since it diverged
MAIN_BRANCH=$(git remote show origin | sed -n 's/.*HEAD branch: //p')
MERGE_BASE=$(git merge-base "$MAIN_BRANCH" HEAD)
git diff "$MERGE_BASE"..HEAD --name-only
```

### Step 2 — For each changed file

1. Read the **full file** (not just the diff) to learn its existing style and conventions.
2. Read the diff to see what was added.
3. Check each addition against the slop patterns above.
4. Remove slop while preserving all functional code and matching the file's style.

### Step 3 — Language cues (apply the ones that fit the file)

- **Python:** drop docstrings on private methods unless the logic is non-obvious; keep error
  handling that matches sibling handlers; remove logging that similar handlers don't have.
- **YAML / OpenAPI:** remove redundant inline comments on obvious fields; keep comments that
  explain a non-obvious business rule (e.g. why a default value is needed).
- **PHP:** match the existing class style exactly; remove PHPDoc that just restates the signature.
- **TypeScript:** remove `as any` — fix the type; drop `console.log`/`console.error` debug lines;
  match the existing import organization.

## Output

Report a **1-3 sentence summary** of what was cleaned. No detailed list needed.

Example:

```
Removed 4 restating comments from the new controller and 1 redundant try/catch in the use case.
Fixed import ordering in the task file to match the module's convention.
```
