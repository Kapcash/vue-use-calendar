# Weekly calendar

`useWeeklyCalendar()` is the same composable as the monthly one, by week: a strip of seven
days, for week planners, timetables and booking strips.

```ts
import { useCalendar } from 'vue-use-calendar';
import { enGB } from 'date-fns/locale';

const { useWeeklyCalendar, useWeekdays } = useCalendar({ locale: enGB });

const {
  currentWeek, currentWeekAndYear, gridLabel,
  prev, next, dayAttrs, dayHandlers, onKeydown,
} = useWeeklyCalendar({ mode: 'single' });

const weekdays = useWeekdays('iii');
```

```vue
<header>
  <button @click="prev">‹</button>
  <h2 aria-live="polite">Week {{ currentWeekAndYear.weekNumber }} · {{ gridLabel }}</h2>
  <button @click="next">›</button>
</header>

<div role="grid" :aria-label="gridLabel" @keydown="onKeydown">
  <div role="row">
    <button
      v-for="day in currentWeek.days"
      :key="day.id"
      role="gridcell"
      v-bind="{ ...dayAttrs(day), ...dayHandlers(day) }"
    >
      {{ day.date.getDate() }}
    </button>
  </div>
</div>
```

Live: [week planner](/examples/week-view).

## What differs from the monthly calendar

- **No padding.** A week is always seven days, so there is no `fullWeeks` or `fixedWeeks`,
  and `gridDays` is identical to `days`.
- **`visibleWeeks` / `weeksPerStep`** replace `visibleMonths` / `monthsPerStep`. See
  [Several periods at once](/guide/multiple-periods).
- **`currentWeek`, `weeks`, `visibleWeeks`** replace `currentMonth`, `months`,
  `visibleMonths`.
- **`currentWeekAndYear`** replaces `currentMonthAndYear`: a reactive
  `{ weekNumber, year }`, writable. A week number past the end of the year is clamped to the
  year's last week (52 or 53).
- **`gridLabel`** is the span of the visible weeks: `"8 Jun – 14 Jun 2026"`.
- **`PageUp` / `PageDown`** move focus by a week rather than a month.

Everything else — selection, presets, `v-model`, `dayAttrs`, the keyboard, `goToDate`,
`goToToday` — behaves exactly like the monthly calendar. One navigation component can drive
either view, because `next`, `prev`, `nextEnabled` and `prevEnabled` have the same names.

## The `Week` object

| Field | Type | Description |
|---|---|---|
| `id` | `WeekId` | `weekYear * 100 + weekNumber`. |
| `weekNumber` | `number` | Under the locale's numbering scheme. |
| `startMonth` | `number` | The month the week **starts** in (0-indexed). A week can span two. |
| `year` | `number` | The week-year, which can differ from the calendar year of some of its days. |
| `days` | `CalendarDay<T>[]` | Seven days, from `firstDayOfWeek`. |

## Week numbering

Week numbers and the week-year follow the `locale`:

- An ISO locale (`enGB`, `fr`, `de`, …) gives ISO 8601 week numbers: weeks start on Monday,
  and week 1 is the week containing January 4.
- Without a locale, or with `enUS`, the US scheme applies: week 1 is the week containing
  January 1.

Around New Year this decides which year a week belongs to, so a week can have `year: 2027`
while some of its days are in December 2026. Use `Week.year` (the week-year) with
`weekNumber`, and `startMonth` to label the week by month.

Changing `firstDayOfWeek` or `locale` at runtime rebuilds the cached weeks and keeps the
current week in view.

## See also

- [`useWeeklyCalendar` reference](/api/use-weekly-calendar)
- [Localization](/guide/localization)
