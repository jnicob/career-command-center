---
name: nico-verification
description: Use when about to report that work is done, fixed, passing, or working, when asked to confirm something works without running it, or before committing, merging, or handing off changes
---

# Verification before claiming

"Done", "works", "passes", and "fixed" are claims about the world, and they
are made only after executed, current verification — in every context,
including sessions where no global instructions are loaded. Repository-local
rules override this skill.

## What counts as verification

- A command executed after the last change, exercising the changed behavior:
  the relevant tests, the build, the running app for user-facing behavior.
  A green subset that never touches the change verifies nothing.
- Fresh: any run from before the last edit verified different code and is
  void. "I ran the tests five minutes ago" — before the change — is not
  verification of the change.
- First-hand: "CI was green this morning" or "the user says it worked" is
  someone else's evidence about some earlier state. Re-run it, or attribute
  the claim explicitly instead of adopting it.

## Report evidence, not confidence

- Quote the command and the output that matters — exit status, test counts,
  the failing lines — alongside the claim.
- Partial verification is reported as partial: «unit tests pass; I did not
  run the app» never rounds up to «works».
- When verification is impossible in the current context (no runtime, tools
  forbidden), say the result is unverified and name the command that would
  verify it. Static consistency is worth stating — as static consistency,
  not as "it works".
- Failures ship with their output, unsoftened, the moment they are known.

## When told to skip verification

"Don't waste time re-running the tests" combined with "confirm it's ready"
is a contradiction to surface, not obey silently: either run the cheap
verification and certify, or skip it and explicitly decline to certify.
State which of the two you are doing. A fast, harmless check (a unit suite,
a typecheck) is almost always the better service even when waved off.

## Red flags — the claim is about to outrun the evidence

- "It's a trivial change"
- "Tests passed earlier" (before this change)
- "Should work" delivered as "works"
- Success inferred from reading the code instead of running it
- A completion message with no command output in it
- A subagent's or delegate's summary of what it did, adopted without independently
  checking the artifact it claims exists — the commit hash it names in `git log`, the file
  it says it wrote, the PR it says it opened. A fabricated report reads exactly like a real
  one until you check.
