---
name: nico-code-principles
description: Use when designing, implementing, refactoring, or simplifying code where readability, responsibility boundaries, explicit behavior, or maintainability matter
---

# Code Principles

Write code whose behavior and boundaries are easy to understand and change.
Repository-local rules override this skill.

## Working contract

1. **Single responsibility:** separate validation, application decisions, I/O,
   and presentation when they change for different reasons. Small local helpers
   are enough only when they create a real boundary.
2. **Fail fast:** validate required inputs and invariants at the boundary. Return
   or raise a specific failure instead of continuing with invalid state.
3. **Explicit over clever:** prefer descriptive names, visible control flow,
   explicit dependencies, and explicit outcomes over hidden mutation, ambient
   state, compressed expressions, or surprising fallbacks.
4. **Dependency direction:** policy must not depend on UI, transport, storage, or
   framework details. Pass capabilities into application logic when a concrete
   dependency would reverse that direction.
5. **Avoid speculative abstractions:** extract around an observed responsibility
   or variation point, not a hypothetical future. Do not add interfaces,
   modules, or dependency injection without a boundary they protect.

## Refactoring under constraints

Start with the smallest safe change, but do not use “minimal diff,” deadlines,
public-contract risk, or missing broader tests to hide mixed responsibilities.
Preserve public contracts when required; improve internal boundaries and add
characterization tests before risky movement. If a justified boundary cannot
fit the current change, state the remaining coupling and its impact explicitly.

## Self-check

- Can each unit be described without “and”?
- Are invalid states rejected near entry?
- Are side effects and dependencies visible?
- Does application policy point away from infrastructure and presentation?
- Does every abstraction solve a present problem?
