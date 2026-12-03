---
name: nico-tailwind
description: Use when a repository uses Tailwind CSS and code handles utility composition, conditional classes, variants, arbitrary values, design tokens, or class conflicts
---

# Tailwind CSS

Treat repository-local styling rules as authoritative. Confirm the installed
toolchain and the component's styling contract before prescribing syntax,
utilities, or dependencies.

## Inspect first

Confirm:

- the exact resolved Tailwind version and whether the repository uses v3, v4,
  or a migration state;
- the active CSS entry point, `tailwind.config.*`, v4 CSS configuration,
  imported presets, plugins, prefix, `important`, breakpoints, dark-mode
  strategy, and custom utilities or variants;
- v3 `content` paths or v4 automatic detection, `source()` base paths,
  `@source` registrations, and ignored or external package sources;
- theme values from v3 `theme`/`theme.extend`, v4 `@theme` variables, CSS
  custom properties, and shared presets;
- existing composition utilities and their exact versions, such as `cn`,
  `clsx`, `classnames`, CVA, or `tailwind-merge`;
- tests, formatter or class-order rules, component-library conventions, and
  repository-local overrides.

Do not assume v4 `@theme` syntax in v3 or JavaScript configuration in v4.
Presets and plugins can alter available utilities, variants, and conflict
groups. Reuse the repository's established composition helper before adding a
dependency.

## Keep classes statically detectable

Tailwind scans source as text; it cannot understand dynamically interpolated
class fragments. Map inputs to complete class strings:

```tsx
const toneClasses = {
  neutral: 'bg-surface text-content hover:bg-surface-hover',
  accent: 'bg-action text-on-action hover:bg-action-hover',
} as const;

function Banner({ tone }: { tone: keyof typeof toneClasses }) {
  return <div className={toneClasses[tone]} />;
}
```

Do not construct fragments such as `` `bg-${tone}-600` ``. Keep every possible
class complete and visible to source detection. If classes originate outside
the detected tree, configure the version-appropriate `content`, `source()`, or
`@source` mechanism rather than hiding generation assumptions in a component.

## Compose deliberately

Separate stable base styles, declarative variants, and consumer overrides.
Prefer the variant utility already used by the repository. If none exists,
small typed maps are sufficient; do not introduce CVA only to replace a clear
local map.

```tsx
const sizeClasses = {
  sm: 'min-h-8 px-3 text-sm',
  md: 'min-h-10 px-4 text-base',
} as const;

const buttonClasses = cn(
  'inline-flex items-center justify-center rounded-md',
  'focus-visible:outline-none focus-visible:ring-2',
  sizeClasses[size],
  disabled && 'cursor-not-allowed opacity-50',
  className,
);
```

Avoid nested template literals, stringified booleans, duplicated conditionals,
and multiple utilities that target the same property and modifier. Conditional
composition helpers join strings; they do not necessarily resolve Tailwind
conflicts.

Use a merge utility only when the repository already establishes it or the
override contract requires conflict resolution. Confirm that its version and
configuration understand the installed Tailwind version, prefixes, custom
scales, and plugin utilities. Test custom conflict groups where applicable.
Do not rely on attribute order or a generic merge helper to make ambiguous
class sets correct.

## Define the override contract

The component owns its required structure, semantics, accessibility states,
and variant behavior. Decide explicitly whether consumer `className` may:

- extend decoration only;
- override visual tokens and spacing;
- override all utilities as a documented escape hatch.

Appending consumer classes last is meaningful only when the chosen merge
strategy enforces that contract. If structural overrides could invalidate the
component, expose named props or slots instead. Keep an escape hatch only when
its flexibility is intentional and tested.

## Prefer active semantic tokens

Use semantic tokens already defined by the active repository instead of
inventing token names or hardcoding values. Prefer intent such as action,
surface, content, border, focus, and overlay over raw palette values when the
repository provides those semantics.

Tailwind supports arbitrary values, but support does not make every value a
good reusable-component decision. Use an arbitrary value only when it is truly
one-off, no active token or utility expresses the requirement, and the reason
is documented. Keep the complete class string static, for example
`top-[117px]`, so source detection can see it.

Promote a repeated or system-level value into the repository's
version-appropriate theme or token source. Treat one-off colors, spacing, and
especially extreme stacking values as review signals. The owner of a layout or
overlay should usually own its positioning and stacking context.

## Responsive and interaction states

Start from the repository's responsive strategy and use configured modifiers,
not assumed default breakpoints. Keep state relationships visible:

```tsx
className={cn(
  'w-full sm:w-auto',
  'hover:bg-action-hover active:bg-action-active',
  'focus-visible:outline-none focus-visible:ring-2',
  'disabled:pointer-events-none disabled:opacity-50',
  'motion-reduce:transition-none',
)}
```

Preserve visible keyboard focus, sufficient contrast in every state, semantic
disabled behavior, and reduced-motion preferences. Do not let consumer
overrides silently remove accessibility-critical behavior. Verify combinations
such as responsive plus hover or focus rather than treating similarly named
utilities with different modifiers as conflicts.

## Verification

Test observable behavior and the public variant contract:

- every supported variant, size, state, and compound combination;
- consumer overrides that the API promises, including expected conflict
  resolution and protected structural behavior;
- coexistence of responsive and state modifiers;
- keyboard focus, contrast, disabled/loading semantics, and reduced motion;
- production build generation for retained arbitrary or externally sourced
  classes;
- visual behavior at relevant breakpoints and interaction states.

Avoid brittle snapshots of entire class strings. Assert complete strings only
for focused static-detection or conflict-regression cases; otherwise test
behavior, variant output, computed results where useful, and visual contracts.
