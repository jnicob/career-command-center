---
name: nico-code-review
description: Use when reviewing a pull request, branch, diff, or local changes for correctness, regressions, maintainability, error handling, and missing tests
---

# Code Review

Review the actual change and the behavior around it. Repository-local rules
override this skill.

## Review contract

1. Inspect the real diff, relevant surrounding code, call sites, tests, and
   repository guidance. Follow behavior beyond changed lines when needed to
   assess impact.
2. Prioritize correctness, regressions, data loss, security, and failure
   handling before maintainability or style.
3. Inspect success, boundary, and failure paths. Check that tests exercise
   behavior and would catch the regression, not merely execute changed lines.
4. Report findings in descending severity. Every finding must include:
   - severity;
   - precise `file:line` evidence;
   - the concrete impact and conditions that trigger it;
   - the smallest justified remediation or missing test.
5. Do not report preference as defect. If evidence is incomplete, investigate
   further or label the uncertainty instead of inventing a finding.
6. Run available relevant checks when authorized. State exactly which tests,
   lint, type checks, or CI results were inspected or run, and which were not.

## Scope and mode

- **Review:** remain read-only unless implementation is explicitly requested;
  return findings first, then verification gaps and residual risks.
- **Diagnosis:** establish a specific root cause with evidence; do not present a
  broad review or implement a fix unless requested.
- **Implementation:** make only authorized changes, verify them, and report the
  result; do not disguise implementation as review.

If no actionable finding remains, say so explicitly and still report untested
paths or unavailable verification. Never let a narrow diff, deadline, or
“minimal change” request hide required fixes in directly affected code or tests.
