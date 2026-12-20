---
paths:
  - "lib/**"
---

# Writing composables in this library

The library is headless and SSR-safe. Every rule here follows from that, or from Vue 3's
composable conventions.

## Inputs

- Every option a consumer may want to change after construction is typed
  `MaybeRefOrGetter<X>` and resolved with `toValue()` **at read time**: inside a getter, a
  `computed` or an effect. Never read it once into a local `const` at construction.
- Global options are normalised once, in `normalizeGlobalParameters()` (`lib/use-calendar.ts`),
  into an object of getters. Downstream code reads `options.minDate`, never the raw input.
- Anything expensive derived from options (the `disabled`/`unavailable` resolution into
  `availabilityRules`) sits behind a `computed`, so a getter read per day stays cheap.
- `preSelection` is read at construction only. `initialDate` is live and jumps the view.

## Outputs

- A composable returns a **plain object** of refs, computeds and functions — never a
  `reactive()` wrapper — so `const { days, next } = useMonthlyCalendar()` keeps reactivity.
- The two exceptions, `currentMonthAndYear` and `currentWeekAndYear`, are `reactive()` objects
  with getter/setters backed by `nav.currentPeriodId`. Do not add watchers on top of them.
- Every returned member has a type in `MonthlyCalendarComposable` / `WeeklyCalendarComposable`
  (`lib/types.ts`). Keep the monthly and weekly surfaces symmetric.

## Effects and lifetime

- Effects belong to the caller's effect scope (`setup()` or an `effectScope()`). The
  composables expose no `stop()`. `createPeriodCalendar()` calls `warnDev` when there is no
  active scope; keep that behaviour for any new composable that creates effects.
- Use `onScopeDispose` for any listener registered outside Vue's own tracking.
- Development warnings go through `warnDev` / `warnCorrected` in `lib/utils/validate.ts`, which
  are silent in production builds. Never `console.*` directly.

## State

- Per-day state is a `shallowReactive` `CalendarDayState`, obtained **only** through the
  `StateProvider` (`getOrCreateState(id, availability)`) from `createSelectionState()`. One
  calendar day shown in two periods shares one state object.
- `stateMap` must stay `shallowReactive(Map)`; id sets are `reactive(Set)`. Range logic compares
  `"YYYY-MM-DD"` ids as strings, never array indices.
- Only touch the ids that change. No full-map loops on hover or selection.

## Dates

- `date-fns` only through `lib/utils/date-lib.ts`. No raw `Date` arithmetic
  (`setDate`, `setHours`, millisecond maths) — DST will break it.
- Never mutate a `Date` you were given. Build a new one.
- No `new Date()` for "today": read `options.today`, which is the injectable clock.

## Structure

- Shared monthly/weekly behaviour (navigation wiring, selection, `modelValue`, `onSelect`,
  keyboard, `dayAttrs`, pruning) lives in `createPeriodCalendar()` (`lib/core/period-calendar.ts`).
  `use-monthly-calendar.ts` and `use-weekly-calendar.ts` add only what is period-specific.
- Sub-composables are higher-order: `monthlyCalendar(globalOptions)` returns
  `useMonthlyCalendar(opts)`. A new one follows the same shape, is wired in `useCalendar()`,
  and its types join the explicit export list in `lib/index.ts`.
- No runtime dependencies beyond the peers (`vue`, `date-fns`). No DOM, `window` or
  `document` access anywhere under `lib/`.
