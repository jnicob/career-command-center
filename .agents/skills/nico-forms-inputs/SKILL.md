---
name: nico-forms-inputs
description: Use when building or reviewing forms, inputs, validation, labels, touch targets, mobile keyboards, autocomplete, or submission behavior
---

# Forms and inputs

Make forms understandable, forgiving, and safe across keyboard, touch, and
assistive technology. Repository-local rules override this skill.

## Field contract

1. **Use persistent labels:** associate every control with a visible `<label>`
   when possible. A programmatically associated visually hidden label is an
   acceptable fallback when context remains clear. A placeholder is only a
   hint or example; it is never the label.
2. **Prefer native semantics:** use native inputs, textareas, selects,
   fieldsets, legends, buttons, and form submission before recreating their
   behavior. Preserve paste, selection, undo, and expected keyboard behavior.
3. **Separate type from keyboard hint:** choose `type` for semantics and
   browser behavior; use `inputmode` to request a suitable mobile keyboard.
   For example, email and URL fields normally use their semantic types, while
   formatted numeric text such as currency often needs `type="text"` with
   `inputmode="decimal"`.
4. **Configure autocomplete deliberately:** provide stable `name` attributes
   and valid `autocomplete` tokens in the correct section and context, such as
   `email`, `tel`, `new-password`, or `one-time-code`. Use `off` only when
   stored suggestions would be inappropriate or conflict with an implemented
   interaction; do not omit autocomplete by default.
5. **Make controls touchable:** keep controls and their labels within a usable
   pointer target, normally at least 44 by 44 CSS pixels or the active
   repository's stricter rule. An icon may be smaller inside that target.
   Keep mobile input text large enough to avoid unwanted browser zoom.

## Validation and errors

- Allow intermediate input states instead of rejecting keystrokes. Validate at
  an appropriate boundary, commonly blur and submit; after an error is shown,
  update it without making correction harder.
- Validate on both client and server. Client validation improves feedback but
  is not a trust boundary; server rules remain authoritative.
- Verify three states in a browser. On first focus an empty required field
  has its label and instructions, with no premature error. After an invalid
  submission it visibly shows its error, exposes `aria-invalid="true"`,
  references the message with `aria-describedby`, and receives focus if it
  is the first invalid field. On correction clear the error state and remove
  only the error's description ID, preserving hints and entered values.
- On submit, expose progress, retain actionable server errors, and prevent
  accidental duplicate requests. Use idempotency where repeated mutations
  could have harmful effects; disabling a button alone is not a complete
  guarantee.

## Currency and search

- Keep currency input as a string while editing. Parse according to explicit
  locale and domain rules, reject ambiguous or unsupported forms, enforce the
  currency's allowed precision and bounds, then convert safely to integer minor
  units or the domain's exact decimal representation. Do not use binary
  floating-point arithmetic for money.
- Filter local search promptly. For remote search, debounce proportionally,
  cancel or ignore stale responses, and do not announce every keystroke.
  Respect IME composition before filtering or submitting, expose grouped
  result status through a polite live region, and define expected Enter,
  Escape, and clear behavior.

If styling is mentioned, use only semantic tokens provided by the active
repository.

## Tests

Test labels and accessible names, keyboard and touch operation, autocomplete
context, mobile input modes, paste, intermediate and invalid values, associated
errors, first-invalid focus, client/server disagreement, loading and repeated
submission, and retained values after failure. For currency, cover locale,
precision, boundaries, rounding policy, and exact conversion. For remote
search, cover debounce, stale responses, IME composition, empty results,
announcements, and Enter/Escape behavior.
