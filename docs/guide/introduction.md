# What is vue-use-calendar?

vue-use-calendar is a set of Vue 3 composables for building calendars and date pickers. It
owns the date logic and the selection state; you own every pixel.

It is **headless**: there are no components, no markup and no CSS. You call a composable, get
back reactive days and a handful of functions, and render them however your design system
wants — a month grid, a week strip, a two-month range picker, a booking calendar with prices
on each night.

## What the library does

- **Builds the periods.** Months and weeks as arrays of `CalendarDay` objects, with padding
  days from adjacent months, week rows for an ARIA grid, and week numbers that follow the
  locale.
- **Holds the selection.** Single, range and multiple modes, with constraints
  (`minRange`, `maxRange`, `maxSelections`, …), presets, `v-model` binding, and a typed reason
  every time a gesture is refused.
- **Knows which days are blocked.** `minDate`/`maxDate`, `disabled` and `unavailable`, each
  day carrying the reason it cannot be selected.
- **Implements the keyboard.** One `onKeydown` handler covers the ARIA grid pattern: arrows,
  `Home`/`End`, `PageUp`/`PageDown`, `Shift+PageUp`/`PageDown`, `Enter`/`Space`.
- **Hands you the attributes.** `dayAttrs(day)` returns data attributes to style with plain
  CSS, plus `aria-selected`, `aria-disabled` and a roving `tabindex`.

## What it leaves to you

- The markup: grid roles, rows, cells, headers, buttons.
- The styling, animations and transitions.
- Moving real DOM focus. The library tells you which day should be focused
  (`focusedDayId`); calling `.focus()` on an element is yours. See
  [Accessibility](/guide/accessibility#moving-real-dom-focus).
- The live region that announces the visible period (`gridLabel` gives you the text).

The library never touches `window`, `document` or an element ref, which is what makes it
[safe to render on the server](/guide/ssr).

## Design goals

- **Headless** — state and behaviour only.
- **SSR-safe** — nothing reads the DOM, and the clock is injectable.
- **Fully typed** — strict TypeScript, with your own day metadata typed end to end through
  the `meta` option.
- **Small** — Vue and `date-fns` are peer dependencies; nothing else is pulled in.

## Requirements

| Dependency | Version |
|---|---|
| Vue | `>=3.4` |
| date-fns | `^4` (peer dependency) |

`date-fns` is a peer rather than a direct dependency because its `Locale` type crosses this
library's public API: two copies in one dependency tree produce type errors that are very hard
to read.

## Where to go next

- [Getting started](/guide/getting-started) — install it and render a month.
- [Core concepts](/guide/core-concepts) — the day model, ids and the navigation cache.
- [Examples](/examples/basic-month) — live demos with their source.
- [API reference](/api/use-calendar) — every option and return value.
- Upgrading from `0.0.2`? Read [Migrating from 0.0.2](/guide/migration) first: the day
  model changed, and some renames compile cleanly and change meaning.
