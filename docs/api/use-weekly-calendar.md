# useWeeklyCalendar

A week-strip calendar. The same shape as [`useMonthlyCalendar`](/api/use-monthly-calendar),
by week. Returned by [`useCalendar()`](/api/use-calendar).

```ts
useWeeklyCalendar<MV extends Ref<Date[]> = Ref<Date[]>>(
  options?: WeeklyOptions<T, MV>,
): WeeklyCalendarComposable<T>;
```

## Options

Read **once**, when the calendar is created.

| Option | Type | Default | Description |
|---|---|---|---|
| `mode` | `SelectionMode` | `undefined` | How a click behaves. Unset behaves like `'single'`. |
| `visibleWeeks` | `number` | `1` | How many consecutive weeks to show at once. |
| `weeksPerStep` | `number` | `1` | How many weeks `next` / `prev` move. |
| `modelValue` | `Ref<Date[]>` (writable) | — | Two-way binding. See [v-model](/guide/v-model). |
| `infinite` | `boolean` | — | **Deprecated, no effect.** |

Plus every [selection option](/api/use-monthly-calendar#selection-options). There is no
`fullWeeks` or `fixedWeeks`: a week is always seven days.

```ts
interface WeeklyOptions<T = unknown, MV extends Ref<Date[]> = Ref<Date[]>>
  extends SelectionOptions<T> {
  /** @deprecated No effect: bounds come from `minDate`/`maxDate`. */
  infinite?: boolean;
  mode?: SelectionMode;
  visibleWeeks?: number;
  weeksPerStep?: number;
  modelValue?: WritableModelValue<MV>;
}
```

## Returns

`WeeklyCalendarComposable<T>`.

### Grid

| Property | Type | Description |
|---|---|---|
| `currentWeek` | `ComputedRef<Week<T>>` | The week in view (the first of the window). |
| `visibleWeeks` | `ComputedRef<Week<T>[]>` | The weeks on screen. |
| `weeks` | `ComputedRef<Week<T>[]>` | Every week currently in the navigation cache, sorted. |
| `days` | `ComputedRef<CalendarDay<T>[]>` | Every day of every generated week currently cached. |
| `gridDays` | `ComputedRef<CalendarDay<T>[]>` | Identical to `days`: a week has no padding. Present so one component can render either view. |
| `gridLabel` | `ComputedRef<string>` | The visible span, localised: `"8 Jun – 14 Jun 2026"`. |
| `firstDayOfWeek` | `ComputedRef<FirstDayOfWeek>` | The resolved week start. |
| `dayAttrs(day)` | `(day: CalendarDay<T>) => DayAttributes` | See [dayAttrs](/api/day-attrs). |

Render from `currentWeek` / `visibleWeeks`.

### Navigation

| Property | Type | Description |
|---|---|---|
| `next()` / `prev()` | `() => void` | Move by `weeksPerStep`. |
| `nextEnabled` / `prevEnabled` | `ComputedRef<boolean>` | `false` at a bound. |
| `goToDate(date)` | `(date: Date) => void` | Bring a date's week into view, clamped to the bounds. |
| `goToToday()` | `() => void` | Bring `today` into view. |
| `currentWeekAndYear` | `Reactive<{ weekNumber: number; year: number }>` | Writable: setting either jumps. `year` is the week-year; a `weekNumber` past the year's last week is clamped. |

### Selection, programmatic, keyboard

Identical to the monthly calendar: `select`, `dayHandlers`, `selectSingle`, `selectRange`,
`selectMultiple`, `hoverRange`, `resetHover`, `selectedDates`, `mode`, `lastRejection`,
`presets`, `applyPreset`, `selectDate`, `toggleDate`, `clearSelection`, `onKeydown`,
`focusedDayId`, `moveFocus`, `focusToday`, `selectFocused`. See
[useMonthlyCalendar: Selection](/api/use-monthly-calendar#selection).

In the weekly view, `PageUp` / `PageDown` move focus by one week.

## Example

```vue
<script setup lang="ts">
import { enGB } from 'date-fns/locale';
import { useCalendar } from 'vue-use-calendar';

const { useWeeklyCalendar, useWeekdays } = useCalendar({ locale: enGB });
const { currentWeek, currentWeekAndYear, gridLabel, prev, next, dayAttrs, dayHandlers, onKeydown } =
  useWeeklyCalendar({ mode: 'multiple' });
const weekdays = useWeekdays('iii');
</script>

<template>
  <button @click="prev">‹</button>
  <span aria-live="polite">Week {{ currentWeekAndYear.weekNumber }}, {{ gridLabel }}</span>
  <button @click="next">›</button>

  <div role="grid" @keydown="onKeydown">
    <div role="row">
      <span v-for="wd in weekdays" :key="wd.dayOfWeek" role="columnheader" :abbr="wd.abbr">
        {{ wd.label }}
      </span>
    </div>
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
</template>
```

## See also

- [Weekly calendar guide](/guide/weekly-calendar)
- [`Week`](/api/calendar-day#week)
