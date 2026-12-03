---
name: nico-typescript
description: Use when designing TypeScript types, generics, discriminated unions, public interfaces, type guards, inference boundaries, or invalid-state prevention
---

# TypeScript

Use the type system to express domain invariants and keep untrusted data out of
typed application code. Repository-local rules override this skill.

## Boundaries and models

- Accept external data as `unknown`. Validate it at runtime, then transform it
  into the typed model used by the application.
- Keep runtime schemas and types derived from one source where practical.
  Avoid independently maintained definitions that can drift.
- Model variants with discriminated unions. Give each variant exactly its
  required fields so contradictory or incomplete states are unrepresentable.
- Mark properties optional only when absence is valid in the domain. Do not use
  optional fields to combine unrelated states into one broad type.
- Use `readonly` properties and collections when mutation would violate domain
  expectations or ownership.

## Narrowing and exhaustiveness

- Narrow through discriminants, control flow, and focused type guards. A type
  guard must perform enough runtime checks to justify its predicate.
- Handle unions exhaustively. Route the unreachable branch through a function
  accepting `never` so new variants fail type checking instead of disappearing
  into a silent default.
- Avoid `as`, `any`, and non-null assertions. Use them only at a justified,
  documented boundary where the invariant cannot be expressed or checked more
  safely.

## APIs and generics

- Prefer local inference for implementation details, but make exported
  functions, public return values, and reusable contracts explicit.
- Introduce a generic only when callers gain a useful relationship between
  inputs and outputs. Constrain it to the capabilities the implementation
  requires; do not add a type parameter that a concrete type would express
  more clearly.
- Prefer an object parameter when named inputs improve clarity or when a
  function has multiple arguments likely to evolve.
- Keep public interfaces minimal. Hide validators, transport DTOs, and
  intermediate representations unless consumers genuinely need them.

## Cancellable async contracts

- A function that accepts an `AbortSignal` — or wraps one with its own timeout — must
  honor it on **every** code path, including a "live"/fallback branch the caller assumes
  is covered by the same signal. A path that ignores the signal turns the caller's timeout
  into a no-op: the caller believes the wait is bounded, but the uncovered branch cannot be
  cancelled.
- Register the abort listener, then remove it on every path that returns before the signal
  fires — the happy path included. A listener left attached after a fast success leaks for
  the lifetime of the original controller and can fire a stale callback later.
- Test the contract directly: assert that aborting mid-call actually stops the pending
  work, not just that the returned promise rejects, and that a listener added during the
  call is removed afterward (assert `removeEventListener` was called, or an exposed
  listener count where the runtime allows inspecting it).

## Verification

Add runtime tests at external boundaries for valid, missing, malformed,
unsupported, and contradictory inputs. Add type tests for narrowing, public
contracts, generic relationships, readonly guarantees, and exhaustiveness.
Whenever a runtime schema produces a typed model, test the transformation and
guard against schema/type drift.
