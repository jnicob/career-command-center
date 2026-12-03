---
name: nico-vitest
description: Use when configuring or debugging Vitest or Vite test setups — CSS/raw imports inside tests, ambient/global TypeScript declarations, tsconfig `types` arrays, or unexplained type or module differences between test and app code
---

# Vitest & Vite test config

Vite's transform pipeline and TypeScript's global type resolution both leak across file
boundaries in ways that are easy to miss when writing or debugging tests — a fix that looks
local to one test file can silently change every other file in the program.
Repository-local rules override this skill.

## CSS and raw imports

- Vitest's default `css: false` disables CSS processing and returns an **empty module**
  for any `.css` import reached during a test — including `import raw from './tokens.css?raw'`.
  The `?raw` query does not exempt the import from this default; the file is still matched
  as CSS first, so the raw-loader transform never runs.
- If a test needs the literal file contents (asserting on a design-token file, a generated
  stylesheet, or any text fixture that happens to have a `.css` extension), scope
  `test.css.include` to that specific pattern rather than flipping `css: true` project-wide
  — a global switch slows down every unrelated test.
- When a test unexpectedly receives `{}`, `undefined`, or an empty string for a
  `?raw`/`?inline` import, check the effective `css` config before assuming the fixture
  itself is broken.

## Triple-slash reference directives are global

- `/// <reference types="some-lib" />` is a **compiler-wide directive**, not scoped to the
  file that contains it. Adding one inside a single test file — to silence a missing-types
  error, for instance — pulls those global ambient types into every file TypeScript
  compiles in the same program, application code included.
- Prefer scoping types through `tsconfig` `types`/`include`, a dedicated `.d.ts` file
  referenced from `tsconfig`, or a local generic/cast at the call site over a triple-slash
  directive in application or test source. Reserve triple-slash references for the narrow
  cases TypeScript itself expects them (ambient global declaration files, not ad-hoc fixes).

## `types` array contamination

- Adding `@types/node` to a browser/frontend project's `tsconfig` `types` array — often to
  fix one Node-only test helper — changes ambient globals for the **entire program**: DOM
  timer functions such as `setTimeout`/`setInterval` switch return type from `number` to
  `NodeJS.Timeout`, breaking any browser code that stores, compares, or clears that handle.
- Scope Node-only ambient types to the files that actually need them — a separate
  `tsconfig` for the test project, or a narrowly-imported Node type — instead of widening
  the shared `tsconfig`'s `types` array. After any change to a shared `tsconfig`'s `types`,
  verify DOM-facing call sites still type-check.

## Verification

After touching `vitest.config.*`, any `tsconfig*.json`, or a `types`/`css` option, run the
full test suite and a full typecheck (`tsc --noEmit` or the project's typecheck script) —
not just the one test file that motivated the change. These are program-wide settings; a
narrow rerun will not catch collateral breakage in unrelated files.
