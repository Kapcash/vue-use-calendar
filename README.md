# Vue use-calendar

A Vue 3 composable for building any kind of calendar. It owns the date logic and the
selection state; you own every pixel.

* Renderless — no markup, no CSS, no opinions about your design system
* SSR-safe — inject `today` and the server and client agree
* Fully typed, strict TypeScript
* Extendable per day via the generic `meta` option
* Accessible: ARIA grid attributes and the full APG keyboard model
* Built on [`date-fns`](https://date-fns.org/) v4

## \>\>\> See the [DEMO](https://kapcash.github.io/vue-use-calendar/) <<<

## Install

```bash
npm install vue-use-calendar date-fns
```

```bash
yarn add vue-use-calendar date-fns
```

**Peer dependencies:** Vue `>=3.4` and `date-fns` `^4`. `date-fns` is a peer rather than a
direct dependency because its `Locale` type crosses this library's public API — two copies in
one tree produce type errors that are very hard to read.

> Upgrading from `0.x`? See [Migrating to 1.0](#migrating-to-10) at the bottom.

## Basic example

```vue
<script setup lang="ts">
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar, useWeekdays } = useCalendar({
  minDate: new Date(),
  firstDayOfWeek: 1,
});

const {
  days, currentMonth, nextMonth, prevMonth,
  dayHandlers, dayAttrs, gridLabel, onKeydown,
} = useMonthlyCalendar({ mode: 'range' });

const weekdays = useWeekdays();
</script>

<template>
  <div role="application" :aria-label="gridLabel" @keydown="onKeydown">
    <header>
      <button @click="prevMonth">←</button>
      <span aria-live="polite">{{ gridLabel }}</span>
      <button @click="nextMonth">→</button>
    </header>

    <div role="grid">
      <div role="row">
        <span v-for="wd in weekdays" :key="wd.dayOfWeek" role="columnheader" :abbr="wd.abbr">
          {{ wd.label }}
        </span>
      </div>
      <div v-for="(week, i) in currentMonth.weeks" :key="i" role="row">
        <button
          v-for="day in week.days"
          :key="day.id"
          role="gridcell"
          v-bind="dayAttrs(day)"
          v-on="dayHandlers(day)"
        >
          {{ day.date.getDate() }}
        </button>
      </div>
    </div>
  </div>
</template>

<style>
[data-selected] { background: #333; color: #fff; }
[data-in-range]  { background: #eee; }
[data-unavailable] { text-decoration: line-through; }
[data-outside-view] { opacity: .4; }
</style>
```

---

# The composables

`useCalendar(options)` is the only entry point. It normalises the global options once and
returns the sub-composables. Each `useMonthlyCalendar()` / `useWeeklyCalendar()` call keeps its
own, independent selection state.

```typescript
const {
  useMonthlyCalendar,
  useWeeklyCalendar,
  useWeekdays,
  useMonthsList,
  useYearsList,
} = useCalendar(globalOptions);
```

## Global options

Every option marked *reactive* accepts a plain value, a `ref`, or a getter. Pass a getter
(`() => props.minDate`) and the calendar updates in place — no remount needed.

| Option | Type | Default | Reactive | Description |
|---|---|---|---|---|
| `initialDate` | `Date \| string` | today | yes | Which period the calendar opens on. |
| `minDate` | `Date \| string` | — | yes | Earliest selectable and navigable date. |
| `maxDate` | `Date \| string` | — | yes | Latest selectable and navigable date. |
| `disabled` | `Date[] \| string[] \| (date) => boolean` | `[]` | yes | Days that are **out of bounds**: not selectable, and skipped by keyboard navigation. A bare function is told apart from a getter by calling it once with an arbitrary date, so a predicate must return a real `boolean`. |
| `unavailable` | `Date[] \| string[] \| (date) => boolean` | `[]` | yes | Days that are in range but **not selectable** — a booked night, a closed day. Still focusable, so a screen-reader user can reach them and be told why. |
| `firstDayOfWeek` | `0`–`6` | the locale's, else `0` | yes | `0` = Sunday. |
| `locale` | `Locale` (date-fns) | `en-US` | yes | Drives names, week numbering and the default week start. |
| `preSelection` | `Date \| Date[]` | `[]` | yes | Dates selected on creation. |
| `weekendDays` | `number[]` | the locale's weekend, else `[0, 6]` | yes | Which weekdays set `isWeekend`. The default comes from `Intl.Locale` week info, which some runtimes (Firefox) lack; a server-rendered app should pass it explicitly so server and client agree. |
| `today` | `Date \| string` | the system clock | yes | The calendar's notion of today. **Inject it for SSR**, or server and client disagree. |
| `direction` | `'ltr' \| 'rtl'` | `'ltr'` | yes | Only affects the keyboard: in `rtl` the Left and Right arrows swap. |
| `meta` | `(date: Date) => T` | — | no | Attaches your own data to every day, typed as `T`. |

String dates are parsed as ISO (`"2026-06-15"`). An unparseable value throws at
normalisation rather than silently becoming `Invalid Date`.

---

## `useMonthlyCalendar(options?)`

### Options

In addition to the [selection options](#selection-options) below:

| Option | Type | Default | Description |
|---|---|---|---|
| `mode` | `'single' \| 'range' \| 'multiple'` | `undefined` | How a click behaves. Unset means single-select; `dayHandlers` attaches hover handlers in `range` mode only. |
| `fullWeeks` | `boolean` | `true` | Pad the grid with adjacent-month days so every row holds seven. |
| `fixedWeeks` | `boolean` | `false` | Always render six rows, so the grid's height never changes as you navigate. |
| `visibleMonths` | `number` | `1` | How many consecutive months to show at once. |
| `monthsPerStep` | `number` | `1` | How many months `nextMonth`/`prevMonth` advance. |
| `modelValue` | `Ref<Date[]>` | — | Two-way binding; see [v-model](#two-way-binding-with-v-model). |
| `infinite` | `boolean` | — | **Deprecated, no effect.** Bounds come from `minDate`/`maxDate`. |

### Returns

**The grid**

| Property | Type | Description |
|---|---|---|
| `days` | `ComputedRef<CalendarDay<T>[]>` | The visible months' own days. No padding. |
| `gridDays` | `ComputedRef<CalendarDay<T>[]>` | Every rendered day, padding included. |
| `currentMonth` | `ComputedRef<Month<T>>` | The month in view. |
| `months` | `ComputedRef<Month<T>[]>` | Every month currently in the cache. |
| `visibleMonths` | `ComputedRef<Month<T>[]>` | Just the months on screen (`visibleMonths` of them). |
| `gridLabel` | `ComputedRef<string>` | `"June 2026"` — for the grid's accessible name and a polite live region. |
| `firstDayOfWeek` | `ComputedRef<0-6>` | The resolved week start. |

**Navigation**

| Property | Type | Description |
|---|---|---|
| `nextMonth` / `prevMonth` | `() => void` | Move by `monthsPerStep`. |
| `nextMonthEnabled` / `prevMonthEnabled` | `ComputedRef<boolean>` | False at a bound. |
| `next` / `prev` / `nextEnabled` / `prevEnabled` | — | Period-neutral aliases, so one component can drive the monthly or the weekly composable. |
| `goToDate(date)` | `(date: Date) => void` | Bring a date into view. Clamped to the bounds. |
| `goToToday()` | `() => void` | Bring the calendar's `today` into view. |
| `currentMonthAndYear` | `Reactive<{ month, year }>` | Writable: setting either jumps. |

**Selection**

| Property | Type | Description |
|---|---|---|
| `select(day)` | `(day) => void` | Select, dispatching on `mode` at runtime. Use this when `mode` is a prop. |
| `dayHandlers(day)` | `(day) => handlers` | A DOM handler map for one cell: `v-on="dayHandlers(day)"`. Hover handlers only where hovering means something. |
| `dayAttrs(day)` | `(day) => attrs` | Data and ARIA attributes for one cell: `v-bind="dayAttrs(day)"`. See [Accessibility](#accessibility). |
| `selectSingle` / `selectRange` / `selectMultiple` | `(day) => void` | The individual gestures, when you want one explicitly. |
| `hoverRange(day)` / `resetHover()` | — | Range preview, painted while exactly one day is selected. `dayHandlers` wires them in `range` mode; call them yourself to drive a range by hand. |
| `selectedDates` | `ComputedRef<CalendarDay<T>[]>` | Selected days, in order. |
| `mode` | `M` | The resolved mode, read back. |
| `lastRejection` | `Ref<SelectionRejection \| null>` | Why the last gesture was refused. |
| `presets` / `applyPreset(preset)` | — | See [Presets](#presets). |

**Programmatic**

| Property | Type | Description |
|---|---|---|
| `selectDate(date)` | `(date: Date) => void` | Select. Idempotent. |
| `toggleDate(date)` | `(date: Date) => void` | Select, or deselect if already selected — what a click does. |
| `clearSelection()` | `() => void` | Deselect everything. |

**Keyboard** — see [Keyboard navigation](#keyboard-navigation).

| Property | Type |
|---|---|
| `onKeydown(event)` | `(e: KeyboardEvent) => void` |
| `focusedDayId` | `Ref<string \| null>` |
| `moveFocus(direction)` | `(d: FocusDirection) => void` |
| `focusToday()` / `selectFocused()` | `() => void` |

---

## `useWeeklyCalendar(options?)`

The same shape, by week. `visibleWeeks` and `weeksPerStep` replace `visibleMonths` and
`monthsPerStep`; there is no `fullWeeks` or `fixedWeeks`, because a week is always seven days.

| Property | Type | Description |
|---|---|---|
| `currentWeek` | `ComputedRef<Week<T>>` | The week in view. |
| `weeks` / `visibleWeeks` | `ComputedRef<Week<T>[]>` | Cached and on-screen weeks. |
| `days` / `gridDays` | `ComputedRef<CalendarDay<T>[]>` | Identical here — a week needs no padding. |
| `nextWeek` / `prevWeek` | `() => void` | Move by `weeksPerStep`. |
| `currentWeekAndYear` | `Reactive<{ weekNumber, year }>` | Writable, like `currentMonthAndYear`. |

Everything else — selection, presets, keyboard, `dayAttrs`, `goToDate`, `gridLabel` — matches
the monthly composable.

---

## Selection options

Shared by both calendar composables.

| Option | Type | Description |
|---|---|---|
| `minRange` | `number` | Shortest allowed range, endpoints included. |
| `maxRange` | `number` | Longest allowed range. |
| `maxSelections` | `number` | Cap in `multiple` mode. |
| `minSelections` | `number` | Floor in `multiple` mode: deselecting below it is refused. |
| `preventDeselect` | `boolean` | Clicking the selected day does not clear it. For a required field. |
| `readonly` | `boolean` | Display only: every gesture is refused. |
| `allowNonContiguousRanges` | `boolean` | Permit a range that spans a blocked day. Off by default. |
| `presets` | `SelectionPreset[]` | Named shortcuts. |
| `onSelect` | `(days) => void` | Fires once per committed change, never mid-update. |
| `onReject` | `(rejection) => void` | Fires when a gesture is refused, with the reason. |

### Why a selection can be refused

By default a range cannot be booked straight through a blocked day. Every refusal is
reported, both through `onReject` and on `lastRejection`:

```typescript
type SelectionRejection =
  | { reason: 'disabled';              day: string }
  | { reason: 'unavailable';           day: string }
  | { reason: 'readonly';              day: string }
  | { reason: 'deselect-prevented';    day: string }
  | { reason: 'range-blocked';         day: string; blocked: string }
  | { reason: 'below-min-range';       day: string; length: number; minRange: number }
  | { reason: 'above-max-range';       day: string; length: number; maxRange: number }
  | { reason: 'above-max-selections';  day: string; maxSelections: number }
  | { reason: 'below-min-selections';  day: string; minSelections: number };
```

```typescript
const { lastRejection } = useMonthlyCalendar({
  mode: 'range',
  maxRange: 14,
  onReject: (r) => toast(r.reason === 'above-max-range'
    ? `At most ${r.maxRange} nights.`
    : 'That date is not available.'),
});
```

### Presets

```typescript
const { presets, applyPreset } = useMonthlyCalendar({
  mode: 'range',
  presets: [
    { label: 'This weekend', value: [saturday, sunday] },
    // A function is resolved when applied, not when declared — use it for anything relative.
    { label: 'Next 7 days',  value: () => [new Date(), addDays(new Date(), 6)] },
  ],
});
```

```vue
<button v-for="p in presets" :key="p.label" @click="applyPreset(p)">{{ p.label }}</button>
```

A preset goes through the same validation as a click, so it cannot select a blocked day.

### Two-way binding with v-model

`modelValue` takes a **writable** `Ref<Date[]>` and syncs both ways. A getter-only
`computed()` is rejected, since the library has to write to it.

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { useCalendar } from 'vue-use-calendar';

const dates = ref<Date[]>([]);

const { useMonthlyCalendar } = useCalendar({});
const { days, select } = useMonthlyCalendar({ mode: 'multiple', modelValue: dates });

// Writing to the ref updates the calendar; clicking updates the ref.
function reset() { dates.value = []; }
</script>
```

---

## Accessibility

`dayAttrs(day)` returns the attributes for one cell. Data attributes carry state so you can
style with plain CSS; three ARIA attributes come with them, because they encode state you
would otherwise have to recompute by hand.

```vue
<button role="gridcell" v-bind="dayAttrs(day)" v-on="dayHandlers(day)">
  {{ day.date.getDate() }}
</button>
```

| Attribute | Set when |
|---|---|
| `data-day` | always — the day's `"YYYY-MM-DD"` id |
| `data-selected` | the day is selected |
| `data-in-range` | the day lies between two range endpoints |
| `data-range-start` / `data-range-end` | the day is an endpoint |
| `data-hovered` | the day is in the hover preview |
| `data-disabled` | out of bounds |
| `data-unavailable` | in range but not selectable |
| `data-disabled-reason` | `'before-min' \| 'after-max' \| 'listed' \| 'unavailable'` |
| `data-today` / `data-weekend` | self-explanatory |
| `data-outside-view` | a padding day from an adjacent month |
| `data-focused` | the day holds keyboard focus |
| `aria-selected` | always — `true` or `false` |
| `aria-disabled` | the day is unavailable or disabled |
| `tabindex` | `0` on exactly one cell in the grid, `-1` on the rest |

**What you still own.** The library does not write your markup, so these are yours:
`role="grid"` with `role="row"` / `role="gridcell"` (iterate `currentMonth.weeks` for the
rows), the grid's accessible name, `abbr` on weekday headers (`useWeekdays()` gives you
`abbr`), and a polite live region announcing `gridLabel` when the period changes.

### Keyboard navigation

Bind `onKeydown` once on the grid and you get the whole ARIA grid pattern:

```vue
<div role="grid" @keydown="onKeydown">
```

| Key | Action |
|---|---|
| `←` `→` | ± 1 day (swapped under `direction: 'rtl'`) |
| `↑` `↓` | ± 1 week, keeping the weekday column |
| `Home` / `End` | first / last day of the week |
| `PageUp` / `PageDown` | previous / next period |
| `Shift+PageUp` / `Shift+PageDown` | previous / next year |
| `Enter` / `Space` | select the focused day |

Focus skips `disabled` days but stops on `unavailable` ones, so a screen-reader user can
reach a day and be told it is taken. Focus never leaves the visible window: a move that
needs another period navigates there first, and a move that would leave the bounds is
refused rather than silently applied.

Only those keys are swallowed; `Tab` and typeahead still reach the page.

---

# The list composables

These exist to build month, year and weekday pickers — the "click the header to zoom out"
navigation. Each returns a `ComputedRef` of items, so remember `.value`.

## `useWeekdays(format?)`

`format` is a date-fns weekday token (default `'iiiii'`), reactive.

```typescript
const weekdays = useWeekdays('iii');
// [{ label: 'Mon', abbr: 'Monday', dayOfWeek: 1, isWeekend: false }, …]
```

Ordered from the calendar's `firstDayOfWeek`. `abbr` is the full name, for `<th abbr="...">`
— a header a screen reader announces as "M" is not usable.

## `useMonthsList(options?)`

| Option | Type | Default |
|---|---|---|
| `format` | date-fns month token | `'MMMM'` |
| `year` | `number` | the calendar's current year |

```typescript
const months = useMonthsList();
// [{ label: 'January', month: 0, year: 2026, date: Date, isCurrent: false, disabled: true }, …]
```

`disabled` means the **whole** month lies outside `minDate`/`maxDate`; a partly-available
month stays reachable. `date` is the 1st — pass it straight to `goToDate`.

## `useYearsList(options?)`

| Option | Type | Default | Notes |
|---|---|---|---|
| `format` | date-fns year token | `'yyyy'` | |
| `fromYear` | `number` | the current year | |
| `toYear` | `number` | `fromYear + 10` | **Wins over `amount`** when both are given. |
| `amount` | `number` | `10` | Ignored if `toYear` is set. |
| `pageSize` | `number` | — | Block size for a paged grid, e.g. `12` for a decade view. |
| `page` | `number` | `0` | Which block, relative to the one holding `fromYear`. Needs `pageSize`. |

```typescript
const years = useYearsList({ fromYear: 2026, pageSize: 12, page: 1 });
// [{ label: '2028', year: 2028, date: Date, isCurrent: false, disabled: false }, …]
```

Reversed bounds are swapped rather than producing an empty list.

---

# The day model

```typescript
interface CalendarDay<T> {
  date: Date;
  id: string;           // "YYYY-MM-DD" — stable, and sorts chronologically
  state: CalendarDayState;
  isPadding: boolean;   // a day shown from an adjacent month
  meta: T;              // whatever your `meta` option returned
  isToday: boolean;
  isWeekend: boolean;
  dayOfWeek: number;    // 0 = Sunday
}
```

### `CalendarDayState`

| Field | Type | Meaning |
|---|---|---|
| `selected` | `boolean` | |
| `hovered` | `boolean` | In the range preview. |
| `inRange` | `boolean` | Between two selected endpoints. |
| `disabled` | `boolean` | Out of bounds. |
| `unavailable` | `boolean` | In range but not selectable. |
| `disabledReason` | `DisabledReason \| undefined` | `'before-min' \| 'after-max' \| 'listed' \| 'unavailable'`. |
| `isRangeStart` / `isRangeEnd` | `boolean` | Only meaningful in range mode. |

The state object is shared: with `fullWeeks: true` the same calendar day appears in two
months, and both copies point at one state. Selecting May 31 in June's padding selects it in
May's view too, with no syncing on your part.

## Extending days with `meta`

```typescript
interface Price { amount: number; currency: string }

const { useMonthlyCalendar } = useCalendar<Price>({
  meta: (date) => ({ amount: priceFor(date), currency: 'EUR' }),
});

const { days } = useMonthlyCalendar();
days.value[0].meta.amount; // typed as number
```

## `Month<T>` and `Week<T>`

| `Month` | Type | Description |
|---|---|---|
| `id` | `MonthId` | `year * 12 + month`. |
| `month` / `year` | `number` | `month` is 0-indexed. |
| `days` | `CalendarDay<T>[]` | Every day in the grid, in order. |
| `weeks` | `MonthWeek<T>[]` | The same days as rows: `{ weekNumber, days }`. Use these for `role="row"`. |

| `Week` | Type | Description |
|---|---|---|
| `id` | `WeekId` | `weekYear * 100 + weekNumber`. |
| `weekNumber` | `number` | Under the locale's numbering scheme. |
| `startMonth` | `number` | The month the week **starts** in — a week can span two. |
| `year` | `number` | The week-year. |
| `days` | `CalendarDay<T>[]` | Seven days. |

---

## How navigation works

Periods are generated lazily into a reactive cache. Navigating generates only the target
period, never the ones in between, so `goToDate(someDateIn2200)` costs one month.

The cache holds 13 periods by default; when it overflows, the period farthest from the
current view is evicted — except periods holding a selection or the focused day, which are
pinned. With `minDate`/`maxDate` set, the whole range is pre-generated **only if it fits in
the cache**; a wider range stays lazy.

## SSR

Inject `today`. Without it the server renders against its own clock and the client against
the browser's, and if they straddle midnight the markup differs and hydration fails.

```typescript
const { useMonthlyCalendar } = useCalendar({ today: serverSuppliedDate });
```

## Utility exports

```typescript
import {
  dayIdFromDate,        // Date → "YYYY-MM-DD"
  monthIdFromDate,      // Date → MonthId
  monthIdFromYearMonth, // (year, month) → MonthId
  yearFromMonthId,      // MonthId → year
  monthFromMonthId,     // MonthId → month (0-indexed)
  weekIdFromDate,       // (Date, { firstDayOfWeek, locale }) → WeekId
  weekIdFromYearWeek,   // (year, week) → WeekId
  yearFromWeekId,       // WeekId → year
  weekFromWeekId,       // WeekId → week number
} from 'vue-use-calendar';
```

---

## Migrating to 1.0

`0.x` was never a stable API. The short version:

| Before | After |
|---|---|
| `startOn` | `initialDate` |
| `count` / `step` | `visibleMonths` / `monthsPerStep` (and `visibleWeeks` / `weeksPerStep`) |
| `day.otherMonth` | `day.isPadding` |
| `day.state.between` | `day.state.inRange` |
| `pureDays` | `days` |
| `days` | `gridDays` |
| `Week.month` | `Week.startMonth` |
| `listeners.selectSingle(day)` | `select(day)`, or `v-on="dayHandlers(day)"` |
| `useWeekdays().value` → `string[]` | `WeekdayItem[]` — use `.label` |
| `infinite` | no longer does anything; bounds come from `minDate`/`maxDate` |

**Watch out for one of these.** `days` and `pureDays` swapped names, so existing code using
`days` keeps compiling and quietly changes meaning. Rename `days` → `gridDays` first, then
`pureDays` → `days`.

`date-fns` is now a peer dependency: install it alongside the library.

See [CHANGELOG.md](./CHANGELOG.md) for the behavioural changes.

---

# Contributing

Fork and clone from [GitHub](https://github.com/Kapcash/vue-use-calendar), then:

```bash
yarn install
```

| Task | Command |
|---|---|
| Tests (watch) | `yarn test` |
| Tests (once) | `yarn test:run` |
| Tests in three timezones | `yarn test:tz` |
| Lint | `yarn lint` |
| Type-check the library | `yarn typecheck` |
| Type-check the demo | `yarn typecheck:example` |
| Build | `yarn build` |
| Run the demo | `yarn dev:example` |

## Submit changes

1. Fork the repository on GitHub
2. Clone your fork
3. Create a branch named after the change
4. Open a Pull Request
