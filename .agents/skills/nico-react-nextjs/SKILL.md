---
name: nico-react-nextjs
description: Use when implementing or reviewing React or Next.js components, hooks, SSR, hydration, routing, server-client boundaries, or state synchronization
---

# React and Next.js

First detect whether the repository uses the Pages Router, App Router, both
during a migration, or another React setup. Inspect its directories, imports,
rendering entry points, and local conventions before choosing APIs. Do not
prescribe one Next.js router globally. Repository-local rules override this
skill.

## Rendering boundaries

- In the App Router, keep Server Components as the default. Add `"use client"`
  only at the smallest boundary that needs state, effects, event handlers,
  browser APIs, or client-only hooks. Do not spread it through parent
  components.
- The Pages Router has different rendering and data-loading boundaries; do not
  add `"use client"` there as an architectural rule.
- Pass only serializable values across an App Router server-to-client boundary.
  Keep server-only dependencies and sensitive data on the server.
- Keep server output and the client's first render deterministic. Do not read
  `window`, `document`, storage, media queries, or browser-dependent time and
  locale values during SSR-capable render.
- For browser state, choose an explicit strategy: a stable initial fallback
  updated after mount, server-provided initial data such as a cookie, or an
  SSR-safe external store with a stable server snapshot. Account for any
  post-mount visual change instead of suppressing hydration warnings.

## State ownership and derivation

- Establish one source of truth. Do not copy props into state and then blindly
  synchronize them in an effect.
- If local editing requires a draft, name it as a draft and define what happens
  when upstream props change. Provide an explicit reset, preservation, or
  remount policy so user edits are not silently overwritten.
- Derive values during render. Use `useMemo` only when the computation is
  meaningfully expensive or a stable identity is required; do not use an
  effect plus state for pure derivation.

## Hooks and effects

- Call hooks unconditionally at the top level of React components or custom
  hooks, never inside branches, loops, callbacks, or ordinary functions.
- Use effects only to synchronize with external systems such as subscriptions,
  browser APIs, timers, imperative widgets, or network work that belongs on the
  client. Prefer the router's server data mechanism when it fits.
- Include every reactive value used by an effect. Prefer primitive dependencies
  and create one-use objects inside the effect; memoize shared objects only when
  their identity is part of the contract. Do not disable exhaustive-dependency
  checks to hide unstable design.
- Clean up subscriptions, timers, and listeners. Cancel requests or ignore
  stale responses so late work cannot overwrite newer state. Effects must
  remain correct under development `StrictMode` setup and cleanup cycles.

## Routing and behavior

- Match APIs to the detected router: use `next/router` for Pages Router and
  `next/navigation` plus App Router conventions for the App Router. Introduce
  an adapter only when a component genuinely supports both.
- Use semantic links for navigation and buttons for actions. Keep URL reading
  and imperative navigation in the smallest client boundary that needs them.
- Make loading, empty, and error states explicit. Preserve useful user input,
  avoid exposing internal errors, and provide a recovery or retry path when the
  operation can recover.

## Verification

Test server rendering without browser globals, hydration without mismatches,
and browser state with missing, invalid, denied, and persisted storage. Cover
prop changes and draft reset behavior, pure derivations, effect cleanup,
out-of-order async results, and `StrictMode`. Exercise the router actually in
use, direct loads and client navigation, serializable server-client props, and
visible loading, empty, error, recovery, and retry behavior.
