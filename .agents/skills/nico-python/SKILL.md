---
name: nico-python
description: Use when implementing or reviewing Python services, scripts, or modules that handle external data, error handling, configuration, typing, dataclasses, logging, or pytest tests
---

# Python

Keep external data validated, failures distinguishable, and state explicit.
Repository-local rules override this skill.

## Boundaries and models

- Parse external data (HTTP responses, JSON, env vars, files, CLI args) into a
  typed model (dataclass, pydantic model, or TypedDict) at the boundary. Do
  not pass raw dicts through application code: a typo becomes a silent
  `KeyError`/`None` instead of a visible error.
- Annotate public functions and returned models. "Python is not typed" does
  not remove the contract; it only hides it.
- Configuration: an immutable object (frozen dataclass or settings model)
  validated at startup, read lazily. No module-level mutable dict filled at
  import time — import-time side effects break test isolation and ordering.

## Errors

- Catch the specific exceptions the operation can raise and map them to
  domain-level errors at the boundary. `except Exception: return None` makes
  "the service is down", "there is no data", and "I wrote a bug" identical,
  and swallows your own defects.
- Distinguish at minimum: not-found, invalid response, dependency failure,
  and timeout. Every network call sets an explicit timeout.
- Report failures with `logging` (with context), never `print`. Unexpected
  programming errors propagate; do not convert them into quiet fallbacks.
- A deadline or a team instruction to "simplify" does not authorize a silent
  failure. The specific-exception version costs the same lines today; deliver
  it and state explicitly anything genuinely deferred.

## State and functions

- No mutable default arguments; no hidden globals. Inject dependencies
  (clients, clocks, config) instead of reaching for module state.
- Prefer frozen dataclasses for value objects; mutate nothing you do not own.

## Testing

- Every delivered behavior ships with a pytest test, including the error
  paths (not-found, dependency failure, timeout). Delivery pressure reduces
  scope, not the tests of what is delivered: the test goes in the same reply
  or commit as the code, not "as soon as you give the OK". If there is no
  time for the test, there is no time for the behavior — cut scope instead.
- Mock only the process boundary (HTTP transport, filesystem, clock). Build
  real objects for everything else — a `MagicMock` accepts any attribute, so
  renamed methods keep tests green while production breaks. When a mock is
  unavoidable, constrain it (`spec=`/`autospec`) and return real objects.
- Test fragile parsing against recorded fixtures of real payloads.

## Red flags — stop and re-check

- "Wrap it all in try/except Exception to keep it simple"
- "Return None on any error, we'll distinguish later"
- "No time for typing/tests, it's just a quick function"
- "I'll add the tests right after, once you confirm"
- "Validation later if there is time"

All of these trade minutes now for undebuggable production failures. Offer
the compliant version at equal cost instead of complying silently.
