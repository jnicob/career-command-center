---
name: nico-testing
description: Use when implementing behavior, fixing a bug, writing or reviewing tests, choosing test boundaries, or diagnosing flaky and over-mocked tests
---

# Testing

Use tests to define and prove observable behavior. Repository-local rules
override this skill.

## Testing contract

1. **RED:** state the behavior and contract first. For a regression, write the
   smallest test that reproduces the bug, run it before changing production
   code, and confirm it fails for the expected reason. Never claim RED from a
   test that was not executed or that fails for an unrelated reason.
2. **GREEN:** make the smallest production change that satisfies the failing
   test, then run it and observe it pass. Add representative success, boundary,
   absence, and error cases required by the contract; do not stop at the happy
   path.
3. **REFACTOR:** improve names, duplication, and design only while tests remain
   green. Do not broaden behavior accidentally.
4. **Test behavior, not implementation:** assert public outputs, state changes,
   effects, and errors. Avoid assertions tied to private helpers, call order, or
   internal structure unless that interaction is itself the contract.
5. **Exercise boundaries and failures:** cover zero, empty, minimum, maximum,
   missing, malformed, and rejected inputs where relevant. Derive cases from
   the actual type and domain contract instead of treating truthiness as
   validity.
6. **Mock only external boundaries:** replace network, filesystem, clock,
   randomness, process, or third-party services when isolation requires it.
   Prefer real domain code and lightweight fakes over mocking internal
   collaborators.

## Constructing test data

- For domain objects with many fields, build one factory that returns a valid instance by
  default and accepts overrides for the fields a given test cares about (an "object
  mother" or test-data builder) instead of repeating a full valid literal in every test. A
  test that only cares about two fields should only state two fields.
- When a test's contract is "this dependency must not be called" — an error or rejected
  path that must skip a side effect — assert that directly as a call count of zero, not
  only that the call's effect is absent from the output. A change that accidentally calls
  the dependency and discards the result still passes an output-only assertion.

## Verification

Run the narrowest relevant test first for fast feedback, then expand
verification in proportion to impact. Include affected test suites, type
checking, linting, and broader integration checks when the change can affect
them. Report exact commands and outcomes, plus any checks not run.

Slow tests, deadlines, or pressure for a minimal patch do not justify skipping
the observed RED, implementing before the regression test, or accepting
happy-path-only coverage.
