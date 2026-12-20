# Core concepts

A handful of ideas explain most of the API. Read this page once and the rest of the guide
reads faster.

## One entry point, independent calendars

```ts
const {
  useMonthlyCalendar,
  useWeeklyCalendar,
  useWeekdays,
  useMonthsList,
  useYearsList,
} = useCalendar(globalOptions);
```

`useCalendar()` normalises the **global** options — bounds, blocked dates, locale, the clock,
`meta` — and returns the sub-composables bound to them. Global options are reactive: each
accepts a value, a `ref` or a getter.

Each `useMonthlyCalendar()` / `useWeeklyCalendar()` call takes its own options (`mode`,
`visibleMonths`, the selection constraints, …) and keeps its **own** selection state. Those
options are read once, at creation. Two calendars from the same `useCalendar()` share the
global options and the day metadata, but not a selection.

## CalendarDay

Every day the library hands you is a plain object:

```ts
interface CalendarDay<T = unknown> {
  readonly date: Date;              // midnight, local time
  readonly id: string;              // "YYYY-MM-DD"
  readonly state: CalendarDayState; // reactive selection and availability flags
  readonly isPadding: boolean;      // shown from an adjacent month
  readonly meta: T;                 // whatever your `meta` option returned
  readonly isToday: boolean;
  readonly isWeekend: boolean;
  readonly dayOfWeek: number;       // 0 = Sunday … 6 = Saturday
}
```

`date`, `id` and `isPadding` never change. `state` is a reactive object the library updates
as the selection, the hover preview or the availability rules change:

```ts
interface CalendarDayState {
  selected: boolean;
  hovered: boolean;        // inside the range hover preview
  inRange: boolean;        // strictly between two range endpoints
  disabled: boolean;       // out of bounds, or listed in `disabled`
  unavailable: boolean;    // in bounds but not selectable
  disabledReason?: DisabledReason;
  isRangeStart: boolean;
  isRangeEnd: boolean;
}
```

`state` is read-only — its fields are typed `readonly`: change the selection through the
composable's functions, never by writing to a day's state. The full reference is on [CalendarDay](/api/calendar-day).

You rarely need to read `state` in a template. [`dayAttrs(day)`](/api/day-attrs) turns it
into data attributes (`data-selected`, `data-in-range`, …) you can style with plain CSS.

## `days` vs `gridDays`

A month grid usually shows a few days of the previous and next month so every row holds
seven days. Those are **padding** days, flagged `isPadding: true`.

| | Contains |
|---|---|
| `gridDays` | Every rendered day, padding included. |
| `days` | Only the days that belong to their own period. No padding. |

Both are flat lists over **every month in the cache**, not only the one on screen (see
[the navigation cache](#the-navigation-cache) below). To render the visible grid, iterate the
period itself — `currentMonth.weeks`, or each entry of `visibleMonths` — and reach for `days` /
`gridDays` when you need to search or count across everything that is loaded.

On the weekly calendar a week has no padding, so `gridDays` is identical to `days`. Both
exist so one component can render either view.

::: warning Renamed in 1.0
In `0.0.2`, `days` meant the padded list; that list is now `gridDays`, and `days` is the
unpadded one. Old code that reads `days` still compiles and quietly loses its padding. See
[Migrating from 0.0.2](/guide/migration#days-became-griddays).
:::

## Ids

### Day ids

A day's `id` is its local date as `"YYYY-MM-DD"`. Ids are stable, unique per calendar day, and
sort chronologically as strings, which is how the library compares them internally. Use the
id as your `:key`, and to find a cell in the DOM: `dayAttrs(day)` puts it on `data-day`.

### Month and week ids

Periods are keyed by integers:

| Type | Formula | Example |
|---|---|---|
| `MonthId` | `year * 12 + month` (month 0-indexed) | June 2026 → `24317` |
| `WeekId` | `weekYear * 100 + weekNumber` | week 24 of 2026 → `202624` |

`MonthId`s are consecutive, so `id + 1` is the next month. `WeekId`s are not: the week after
`202652` is `202701` (or `202653`). Week numbers and the week-year follow the configured
`locale` — ISO locales give ISO week numbers; without a locale the US scheme applies.

The library exports helpers to convert between dates and ids. See
[Utilities](/api/utilities).

## Shared state across padding duplicates

With `fullWeeks` on (the default), May 31 can appear twice in what is loaded: as a day of May,
and as a padding day at the top of June. Both `CalendarDay` objects point at **one** `state`
object. Select May 31 in June's padding and it is selected in May's view too, with no syncing
on your part.

That also means one calendar day can appear twice in `gridDays`, and twice on screen in a
[two-month view](/guide/multiple-periods). Key your cells on `day.id` within a single month,
not across months.

## The navigation cache

Periods are generated lazily into a reactive cache:

- Navigating — `next()`, `prev()`, `goToDate()`, writing to `currentMonthAndYear` — generates
  the target period only, never the ones in between. `goToDate(new Date(2200, 0, 1))` costs
  one month.
- The cache holds at least 13 periods (more when you show many at once). When it overflows,
  the period farthest from the current view is evicted — except periods that hold a selected
  day, and the visible window, which stay pinned.
- With `maxDate` set, the range from the initial period to `maxDate` is pre-generated
  **only if it fits in the cache**; a wider range stays lazy.
- State for evicted days is dropped, unless the day is selected, hovered or focused.

This is why `days`, `gridDays`, `months` and `weeks` contain more than the visible period:
they reflect the cache. `currentMonth` / `currentWeek` and `visibleMonths` / `visibleWeeks`
are exactly what is on screen.

## Disabled vs unavailable

Two deliberately different ideas:

- **`disabled`** — out of bounds (before `minDate`, after `maxDate`) or explicitly listed.
  Not selectable, and **skipped** by keyboard navigation.
- **`unavailable`** — in range but not selectable: a booked night, a closed day.
  **Focusable**, announced with `aria-disabled`, so a screen-reader user can reach it and be
  told why.

Details in [Bounds and availability](/guide/date-bounds).

## Dates in, dates out

Every date option accepts a `Date` or an ISO string (`"2026-06-15"`). Strings are parsed as a
local calendar day, not UTC midnight, so `"2026-06-15"` is June 15 in every timezone. An
unparseable value throws when the option is normalised rather than becoming
`Invalid Date`.

Dates the library returns (`day.date`, `MonthListItem.date`, …) are local midnight.
