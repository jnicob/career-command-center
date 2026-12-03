---
name: nico-web-best-practices
description: Use when implementing or reviewing browser-facing behavior involving compatibility, progressive enhancement, hydration, navigation, images, animation, themes, internationalization, or responsive rendering
---

# Web best practices

Keep browser behavior deterministic, semantic, responsive, and aligned with
user preferences. Detect the active framework and repository patterns before
choosing an implementation. Repository-local rules override this skill.

## Browser support

Read the project's support policy (including embedded WebViews) before
choosing a browser API. If a required action depends on it, test a usable
fallback on an affected target. For visual enhancements, verify the base
interaction with the enhancement disabled.

When compatibility or a native interaction is uncertain, consult the
relevant [Modern Web Guidance guide](https://developer.chrome.com/docs/modern-web-guidance)
or browser documentation. Use generic capability names when searching.
Apply the project's types, rendering constraints, and support policy to
examples. A local CLI is optional.

## Rendering and themes

- Keep the server render and the client's first render deterministic. Do not
  suppress genuine hydration mismatches; fix the divergent data or markup.
- Access `window`, `document`, storage, media queries, and other browser APIs
  after mount unless the framework provides an SSR-safe integration.
- Choose initial state deliberately. Depending on the requirement, use an
  explicit server value, cookie, stable fallback, or a small pre-hydration
  script. Account for the trade-off between deterministic markup, a theme
  flash, and script complexity.
- Apply theme state consistently to document attributes, controls, and browser
  chrome. Preserve the user's saved choice when navigating or refreshing.

## Navigation and responsive UI

- Use native links for navigation and buttons for actions. Prefer the active
  framework's link or router APIs when they preserve client navigation,
  history, scroll, focus, prefetching, and modifier-click behavior.
- Preserve meaningful UI state in the URL when users should be able to
  refresh, share, or revisit it. Avoid navigation changes that unexpectedly
  discard form or page state.
- Prefer CSS media and container queries for visual responsiveness. Do not
  branch render output on browser width when CSS can express the layout; if
  JavaScript is necessary, use an SSR-safe external-state strategy.

## Images and motion

- Use a semantic image element for meaningful content. Provide responsive
  sources with `srcset` and accurate `sizes`, intrinsic dimensions or a stable
  aspect ratio, useful alternative text, and repository-supported optimization.
- Load below-the-fold images lazily. Eagerly load or prioritize only likely LCP
  images. Use `<picture>` or the framework equivalent when breakpoints require
  different crops or assets rather than only different resolutions.
- Prefer transform and opacity for animation, avoid unnecessary loops, and
  honor `prefers-reduced-motion` without removing essential information or
  interaction feedback.

## Internationalization and styling

- Make locale and timezone explicit and deterministic anywhere output may
  render on both server and client. Use the repository's internationalization
  layer or `Intl` APIs, and test daylight-saving and boundary cases.
- Keep translatable messages whole when possible. Avoid assembling sentences
  from fragments that translators cannot reorder or inflect correctly.
- When styling is involved, use semantic tokens supplied by the active
  repository.

## Verification

Test server rendering and hydration with realistic persisted state, direct
loads and client navigation, supported breakpoints and image crops, keyboard
navigation, reduced-motion behavior, theme startup and refresh, image loading
and LCP behavior, and supported locales and timezones. Include DST and
date-boundary cases where time affects visible output.
