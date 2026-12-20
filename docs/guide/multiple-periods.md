# Several periods at once

A range picker often shows two months side by side; a planner may show two weeks. Both
composables can display a window of consecutive periods and step by any number of them.

| Composable | Window size | Step |
|---|---|---|
| `useMonthlyCalendar` | `visibleMonths` (default `1`) | `monthsPerStep` (default `1`) |
| `useWeeklyCalendar` | `visibleWeeks` (default `1`) | `weeksPerStep` (default `1`) |

Both are read once, at creation. A value that is not a positive integer falls back to `1`,
with a warning in development.

## Two months side by side

```ts
const { useMonthlyCalendar } = useCalendar({ minDate: new Date() });

const { visibleMonths, gridLabel, prev, next, dayAttrs, dayHandlers, onKeydown } =
  useMonthlyCalendar({ mode: 'range', visibleMonths: 2 });
```

```vue
<p aria-live="polite">{{ gridLabel }}</p> <!-- "June 2026 – July 2026" -->

<div class="months" @keydown="onKeydown">
  <div v-for="month in visibleMonths" :key="month.id" role="grid">
    <div v-for="week in month.weeks" :key="week.weekNumber" role="row">
      <button
        v-for="day in week.days"
        :key="day.id"
        role="gridcell"
        :class="{ invisible: day.isPadding }"
        v-bind="{ ...dayAttrs(day), ...dayHandlers(day) }"
      >
        {{ day.date.getDate() }}
      </button>
    </div>
  </div>
</div>
```

`next()` and `prev()` move the window by `monthsPerStep`. With the default of `1`, the second
month slides into the first slot; set `monthsPerStep: 2` to page through two months at a time.

Selection, the range preview and the keyboard work across the whole window: a range can
start in the first month and end in the second, and arrow keys move focus from one month into
the next.

Live: [two-month range](/examples/two-months).

::: tip Padding in a multi-month view
With `fullWeeks` on, the last row of June holds July 1–5 as padding, and July's grid holds
them again as its own days. Both copies share one state, so they always agree, but showing
both is noisy. Most two-month pickers hide padding days visually (keep the cell, hide its
content) — check `day.isPadding`, or style `[data-outside-view]`.
:::

## `visibleMonths` vs `months`

Two similarly named returns:

| Return | Contains |
|---|---|
| `visibleMonths` | The months on screen: `visibleMonths` of them, starting at `currentMonth`. |
| `months` | Every month in the navigation cache, sorted. Includes months off screen. |

Render `visibleMonths`. `months` is there for code that needs to look across everything
loaded. The weekly composable has the same pair: `visibleWeeks` and `weeks`.

`currentMonth` is always the first entry of `visibleMonths`.

## Near `maxDate`

Navigation only requires the **first** period of the window to be within bounds. Close to
`maxDate`, the window is truncated rather than blocked: with `visibleMonths: 2` and a
`maxDate` in August, you can navigate until August is the first month, and `visibleMonths`
then holds one month. If your layout needs a fixed number of columns, render a placeholder
for the missing ones.

## Several weeks

```ts
const { visibleWeeks, gridLabel } = useWeeklyCalendar({ visibleWeeks: 2, weeksPerStep: 2 });
// gridLabel: "8 Jun – 21 Jun 2026"
```

## See also

- [Monthly calendar](/guide/monthly-calendar)
- [Weekly calendar](/guide/weekly-calendar)
- [Core concepts: the navigation cache](/guide/core-concepts#the-navigation-cache)
