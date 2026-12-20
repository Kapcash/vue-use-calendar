# Migrating from 0.x

`0.x` was never a stable API. `1.0.0` settles it: several names changed, some behaviour was
fixed, and a few things were added. This page lists what you need to change. The full list of
fixes is in the [changelog](https://github.com/kapcash/vue-use-calendar/blob/main/CHANGELOG.md).

## Install `date-fns` yourself

`date-fns` is now a **peer** dependency:

```bash
npm install vue-use-calendar date-fns
```

Its `Locale` type crosses the public API, so two copies in one tree produce unreadable type
errors.

## Renames

| Before | After |
|---|---|
| `startOn` | `initialDate` |
| `count` / `step` | `visibleMonths` / `monthsPerStep` (monthly), `visibleWeeks` / `weeksPerStep` (weekly) |
| `day.otherMonth` | `day.isPadding` |
| `day.state.between` | `day.state.inRange` |
| `pureDays` | `days` |
| `days` | `gridDays` |
| `Week.month` | `Week.startMonth` |
| `nextMonth` / `prevMonth` | `next` / `prev` |
| `nextMonthEnabled` / `prevMonthEnabled` | `nextEnabled` / `prevEnabled` |
| `nextWeek` / `prevWeek` | `next` / `prev` |
| `nextWeekEnabled` / `prevWeekEnabled` | `nextEnabled` / `prevEnabled` |
| `listeners.selectSingle(day)` (and the other `listeners.*`) | `select(day)`, `v-bind="dayHandlers(day)"`, or the gesture flat on the return |

### `days` and `pureDays`

::: danger Rename in this order
`days` and `pureDays` traded names. Code that reads `days` **keeps compiling** and silently
gets the unpadded list instead of the padded one.

1. Rename every `days` to `gridDays`.
2. Then rename every `pureDays` to `days`.

Doing it the other way round turns your `pureDays` into `days` and then into `gridDays`.
:::

`Week.month` was the month of the week's first day, which was wrong for any week spanning two
months; `startMonth` says what it is.

## `listeners` is gone

```vue
<!-- 0.x -->
<button v-for="day in days" @click="listeners.selectRange(day)"
        @mouseenter="listeners.hoverRange(day)">

<!-- 1.0 -->
<button v-for="day in currentMonth.days" v-bind="{ ...dayAttrs(day), ...dayHandlers(day) }">
```

- `select(day)` dispatches on the mode at runtime.
- `dayHandlers(day)` is a listener map to spread with `v-bind`: the click, plus the hover
  preview in range mode.
- `selectSingle`, `selectRange`, `selectMultiple`, `hoverRange` and `resetHover` are still
  there, flat on the return.

The `ModeHandlers` type and the mode type parameter are removed: `useMonthlyCalendar` and
`useWeeklyCalendar` no longer narrow their return by `mode`, and the returned `mode` is typed
`SelectionMode | undefined`. The narrowing only worked when `mode` was a literal, which it
rarely is in a real component.

## `mode` moved to the calendar

`mode` is an option of `useMonthlyCalendar()` / `useWeeklyCalendar()`, not of `useCalendar()`:

```ts
// 0.x
const { useMonthlyCalendar } = useCalendar({ mode: 'range' });
const cal = useMonthlyCalendar();

// 1.0
const { useMonthlyCalendar } = useCalendar();
const cal = useMonthlyCalendar({ mode: 'range' });
```

## The list composables return objects

`useWeekdays`, `useMonthsList` and `useYearsList` now return items, not strings:

```ts
// 0.x
const weekdays = useWeekdays(); // ComputedRef<string[]>

// 1.0
const weekdays = useWeekdays(); // ComputedRef<WeekdayItem[]>
weekdays.value.map(w => w.label);
```

Each item carries a `label` plus what a picker needs: a `Date`, `isCurrent`, `disabled`, and
`abbr` for weekdays. See [`useWeekdays`](/api/use-weekdays),
[`useMonthsList`](/api/use-months-list), [`useYearsList`](/api/use-years-list).

## `infinite` does nothing

Navigation bounds come from `minDate` / `maxDate` only; an absent bound means unbounded.
`infinite` is still accepted, deprecated, and will be removed in 2.0. Delete it.

## Import from the package only

The public types are an explicit list. `NormalizedCalendarOptions`, `StateProvider` and
`StringList` are no longer exported. An `exports` map was added: import from
`'vue-use-calendar'`, never from `dist/` or a source path.

## Behaviour changes worth checking

- **Date strings are parsed as ISO.** `"2026-06-15"` is June 15 in every timezone; it used
  to land on June 14 west of Greenwich. An unparseable string now throws instead of becoming
  `Invalid Date`.
- **Week numbers follow the locale.** An ISO locale now gets ISO week numbers and week-years.
- **Navigation respects `minDate` / `maxDate`** in every path, including jumps.
- **Global options are reactive.** Pass a `ref` or a getter and the calendar updates in
  place; you no longer need to remount it.
- **A range cannot cross a blocked day** by default. Opt out with
  `allowNonContiguousRanges: true`.
- **Constraints apply on every path.** `minRange`, `maxRange` and `maxSelections` are
  enforced for clicks, `selectDate` and the keyboard alike, and a refusal reports a
  [reason](/guide/constraints).
- **`selectDate` is idempotent.** It used to toggle. Use `toggleDate` for the click-like
  behaviour.
- **A `disabled` function is classified by probing it** with a date, not by its arity. A
  predicate must return a real `boolean`. See
  [Bounds and availability](/guide/date-bounds#how-a-bare-function-is-classified).
- **Range decoration follows the mode.** A `single` or `multiple` calendar no longer marks
  days `inRange`, and a calendar without `mode` no longer shows a hover preview.

## New in 1.0

`unavailable` and `disabledReason`, `onReject` / `lastRejection`, `dayAttrs`, `gridLabel`,
the full keyboard model, `Month.weeks`, `fixedWeeks`, `goToDate` / `goToToday`, presets,
`preventDeselect` / `readonly` / `minSelections`, `today`, `weekendDays`, `direction`, and
paged year lists. The [guide](/guide/introduction) covers each of them.
