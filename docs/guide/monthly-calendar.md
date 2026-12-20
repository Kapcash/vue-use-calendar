# Monthly calendar

`useMonthlyCalendar()` builds a month grid: the month's days, optionally padded with days from
the adjacent months so every row holds seven, plus navigation, selection and the keyboard.

```ts
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar } = useCalendar({ firstDayOfWeek: 1 });

const {
  currentMonth, gridLabel,
  prev, next, prevEnabled, nextEnabled,
  dayAttrs, dayHandlers, onKeydown,
} = useMonthlyCalendar({ mode: 'single' });
```

Live: [basic month](/examples/basic-month), [date picker](/examples/date-picker).

## Rendering the grid

`currentMonth` is the month on screen. Its `weeks` are the rows of the grid, each with a
`weekNumber` and its `days` — seven when `fullWeeks` is on, otherwise the first and last
rows hold only the month's own days of that week:

```vue
<div role="grid" :aria-label="gridLabel" @keydown="onKeydown">
  <div v-for="week in currentMonth.weeks" :key="week.weekNumber" role="row">
    <button
      v-for="day in week.days"
      :key="day.id"
      role="gridcell"
      v-bind="dayAttrs(day)" v-on="dayHandlers(day)"
    >
      {{ day.date.getDate() }}
    </button>
  </div>
</div>
```

If you would rather lay the grid out with CSS (`grid-template-columns: repeat(7, 1fr)`),
iterate `currentMonth.days` instead — the same days, flat. For an ARIA grid, rows are
better: `role="row"` needs an element to sit on.

::: tip Why not `gridDays`?
`gridDays` and `days` span every month in the navigation cache, not just the visible one.
Render from `currentMonth` (or `visibleMonths` for [several months](/guide/multiple-periods)),
and use `days` / `gridDays` to search across everything loaded. See
[Core concepts](/guide/core-concepts#days-vs-griddays).
:::

## Padding: `fullWeeks` and `fixedWeeks`

| Option | Default | Effect |
|---|---|---|
| `fullWeeks` | `true` | Pad the first and last rows with days from the adjacent months, so every row holds seven days. |
| `fixedWeeks` | `false` | Always render six rows, so the grid's height does not change as you navigate. Implies padding. |

With `fullWeeks: false` the month has only its own days: the first and last rows can be
partial, and you position the first day yourself (for instance with
`grid-column-start: day.dayOfWeek + 1`, adjusted for `firstDayOfWeek`).

Padding days are flagged `isPadding: true` and get `data-outside-view` from `dayAttrs`. They
are real days: they can be selected, and they share their state with the same day in its own
month.

```css
[data-outside-view] { opacity: 0.4; }
```

## Where it opens

The calendar opens on the month of `initialDate`. Its default is `minDate` when one is set,
otherwise `today`.

::: tip
With a `minDate` in the past, pass `initialDate: new Date()` (or your injected `today`) to
open on the current month rather than on the `minDate` month.
:::

## Navigation

| Return | Description |
|---|---|
| `next()` / `prev()` | Move by `monthsPerStep` months (default 1). Safe to bind directly: `@click="next"`. |
| `nextEnabled` / `prevEnabled` | `false` when the step would cross `maxDate` / `minDate`. |
| `goToDate(date)` | Bring a date's month into view, clamped to the bounds. |
| `goToToday()` | Bring the calendar's `today` into view. |
| `currentMonthAndYear` | A reactive `{ month, year }`. Writable: setting either jumps. |

```ts
const { currentMonthAndYear, goToDate } = useMonthlyCalendar();

currentMonthAndYear.month = 11;    // jump to December of the current year
currentMonthAndYear.year = 2030;   // jump to the same month in 2030
goToDate(new Date(2027, 1, 14));   // jump to February 2027
```

`currentMonthAndYear.month` is 0-indexed; an out-of-range value is clamped to 0–11, with a
warning in development. Every jump is clamped to `minDate`/`maxDate`, and none of them
generates the months in between.

The weekly composable uses the same `next`/`prev`/`nextEnabled`/`prevEnabled` names, so one
navigation component can drive either view.

## The label

`gridLabel` is the visible month, formatted with the locale: `"June 2026"`, or
`"June 2026 – July 2026"` when several months are visible. Use it for the visible heading, the
grid's accessible name, and a polite live region that announces navigation:

```vue
<h2 aria-live="polite">{{ gridLabel }}</h2>
```

## Month and year pickers

The "click the title to pick a month" pattern uses the list composables:
[`useMonthsList`](/api/use-months-list) and [`useYearsList`](/api/use-years-list). Each item
carries a `date` you can pass straight to `goToDate`, and a `disabled` flag when the whole
month or year is out of bounds.

```ts
const { useMonthlyCalendar, useMonthsList } = useCalendar({ minDate: '2026-03-01' });
const { goToDate, currentMonthAndYear } = useMonthlyCalendar();
const months = useMonthsList({ year: () => currentMonthAndYear.year, format: 'MMM' });
```

```vue
<button
  v-for="m in months"
  :key="m.month"
  :disabled="m.disabled"
  @click="goToDate(m.date)"
>
  {{ m.label }}
</button>
```

Live: [month and year picker](/examples/month-year-picker).

## Options and returns

The full list is on the [`useMonthlyCalendar` reference](/api/use-monthly-calendar). Selection
options are covered in [Selection modes](/guide/selection-modes) and
[Constraints](/guide/constraints).
