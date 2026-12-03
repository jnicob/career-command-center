---
name: nico-accessibility
description: Use when building or reviewing interactive UI, semantic HTML, keyboard navigation, focus management, ARIA, dialogs, or screen-reader behavior
---

# Accessibility

Make the intended interaction available to keyboard, screen-reader, pointer,
and motion-sensitive users from the first implementation. Repository-local
rules override this skill.

## Implementation contract

1. **Use native semantics first:** choose the native element for the behavior
   (`button` for actions, links for navigation, headings and landmarks for
   structure). Add ARIA only when native semantics cannot express the contract.
2. **Provide accessible names:** every control needs a stable, descriptive
   name. Label icon-only controls with `aria-label` or referenced visible text,
   and hide decorative icons from assistive technology.
3. **Preserve keyboard parity:** every pointer interaction must be operable by
   keyboard with the expected keys and without traps. Keep focus indicators
   visible; style them only with semantic design tokens supplied by the active
   repository.
4. **Manage focus lifecycle:** decide where focus starts, how it moves, and
   where it returns. After asynchronous rendering, move focus only once the
   target exists; cancel stale requests and avoid stealing focus after the
   initiating context has changed.
5. **Announce meaningful updates:** expose asynchronous status and errors
   through an existing live region or an appropriate `role="status"` or
   `role="alert"`. Avoid duplicate or overly aggressive announcements.
6. **Respect user needs:** honor reduced-motion preferences, preserve readable
   contrast, and provide usable pointer targets and spacing.

## Dialog contract

A custom modal dialog must:

- have `role="dialog"`, `aria-modal="true"`, and a name via
  `aria-labelledby` or `aria-label`; reference descriptive text when useful;
- store the trigger before asynchronous work, then place initial focus on a
  safe, usually non-destructive control after the dialog renders;
- contain the focus cycle, including dynamically added focusable elements;
- close on `Escape` unless an active operation makes closing unsafe;
- treat a backdrop click as dismissal only when the backdrop itself is the
  event target;
- make background content inert and unavailable to assistive technology;
- restore focus to the trigger on close, or use a deliberate fallback when the
  trigger no longer exists.

Prefer a proven native or repository-approved accessible primitive when one is
available. If a custom implementation is required, treat focus containment,
background inertness, nesting, portals, and cleanup as correctness concerns.

## Verification

Test manually with keyboard-only navigation, visible focus, focus entry/cycle/
restore, `Escape`, pointer dismissal, asynchronous open/close races, reduced
motion, and a screen reader. Add automated semantic and interaction checks,
including accessible names and focus behavior. Automated checks complement,
but do not replace, manual assistive-technology verification.
