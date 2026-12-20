# useMonthlyCalendar

A month-grid calendar: periods, navigation, selection, `dayAttrs` and the keyboard model.
Returned by [`useCalendar()`](/api/use-calendar).

```ts
useMonthlyCalendar<MV extends Ref<Date[]> = Ref<Date[]>>(
  options?: MonthlyOptions<T, MV>,
): MonthlyCalendarComposable<T>;
```

`T` is the `meta` type given to `useCalendar()`. `MV` is inferred from `modelValue`, and only
exists to reject a getter-only `computed`.

The calendar opens on the month of `initialDate`, which defaults to `minDate` when one is
set, otherwise `today`.

## Options

These options are read **once**, when the calendar is created; they are not reactive. To
change one, create the calendar again.

| Option | Type | Default | Description |
|---|---|---|---|
| `mode` | `SelectionMode` (`'single' \| 'range' \| 'multiple'`) | `undefined` | How a click behaves. Unset behaves like `'single'`, without the hover preview. |
| `fullWeeks` | `boolean` | `true` | Pad the grid with adjacent-month days so every row holds seven. |
| `fixedWeeks` | `boolean` | `false` | Always render six rows, so the grid's height never changes. Implies padding. |
| `visibleMonths` | `number` | `1` | How many consecutive months to show at once. |
| `monthsPerStep` | `number` | `1` | How many months `next` / `prev` move. |
| `modelValue` | `Ref<Date[]>` (writable) | — | Two-way binding. See [v-model](/guide/v-model). |
| `infinite` | `boolean` | — | **Deprecated, no effect.** Bounds come from `minDate` / `maxDate`. |

Plus every [selection option](#selection-options).

### Selection options

`SelectionOptions<T>`, shared with [useWeeklyCalendar](/api/use-weekly-calendar).

| Option | Type | Default | Description |
|---|---|---|---|
| `minRange` | `number` | — | Shortest allowed range, in days, endpoints included. Range mode. |
| `maxRange` | `number` | — | Longest allowed range, endpoints included. Also clamps the hover preview. Range mode. |
| `maxSelections` | `number` | — | Cap on selected days. Multiple mode. |
| `minSelections` | `number` | — | Floor: deselecting below it is refused. Multiple mode. |
| `preventDeselect` | `boolean` | `false` | Clicking a selected day does not clear it. |
| `readonly` | `boolean` | `false` | Display only: every gesture is refused with reason `readonly`, and `applyPreset` does nothing. |
| `allowNonContiguousRanges` | `boolean` | `false` | Permit a range whose interior holds a blocked day. |
| `presets` | `SelectionPreset[]` | `[]` | Named shortcuts. See [Presets](/guide/presets). |
| `onSelect` | `(selectedDates: CalendarDay<T>[]) => void` | — | Called once per committed selection change. |
| `onReject` | `(rejection: SelectionRejection) => void` | — | Called when a gesture is refused, with the reason. |

```ts
interface MonthlyOptions<T = unknown, MV extends Ref<Date[]> = Ref<Date[]>>
  extends SelectionOptions<T> {
  /** @deprecated No effect: bounds come from `minDate`/`maxDate`. */
  infinite?: boolean;
  fullWeeks?: boolean;
  fixedWeeks?: boolean;
  mode?: SelectionMode;
  visibleMonths?: number;
  monthsPerStep?: number;
  modelValue?: WritableModelValue<MV>;
}
```

## Returns

`MonthlyCalendarComposable<T>`.

### Grid

| Property | Type | Description |
|---|---|---|
| `currentMonth` | `ComputedRef<Month<T>>` | The month in view (the first of the window). |
| `visibleMonths` | `ComputedRef<Month<T>[]>` | The months on screen: `visibleMonths` of them, fewer when truncated at `maxDate`. |
| `months` | `ComputedRef<Month<T>[]>` | Every month currently in the navigation cache, sorted. Includes months off screen. |
| `days` | `ComputedRef<CalendarDay<T>[]>` | Every day of every generated month currently cached, padding excluded. |
| `gridDays` | `ComputedRef<CalendarDay<T>[]>` | Every day of every generated month currently cached, padding included. |
| `gridLabel` | `ComputedRef<string>` | The visible period, localised: `"June 2026"`, or `"June 2026 – July 2026"`. |
| `firstDayOfWeek` | `ComputedRef<FirstDayOfWeek>` | The resolved week start. |
| `dayAttrs(day)` | `(day: CalendarDay<T>) => DayAttributes` | Data and ARIA attributes for one cell. See [dayAttrs](/api/day-attrs). |

Render from `currentMonth` / `visibleMonths`. `days` and `gridDays` span the whole cache — after
navigating, or when a bounded range is pre-generated, they hold several months. See
[Core concepts](/guide/core-concepts#days-vs-griddays).

### Navigation

| Property | Type | Description |
|---|---|---|
| `next()` / `prev()` | `() => void` | Move by `monthsPerStep`. Do nothing past a bound. |
| `nextEnabled` / `prevEnabled` | `ComputedRef<boolean>` | `false` when the step would cross `maxDate` / `minDate`. |
| `goToDate(date)` | `(date: Date) => void` | Bring a date's month into view, clamped to the bounds. |
| `goToToday()` | `() => void` | Bring the calendar's `today` into view. |
| `currentMonthAndYear` | `Reactive<{ month: number; year: number }>` | Writable: setting either jumps, clamped to the bounds. `month` is 0-indexed. |

### Selection

| Property | Type | Description |
|---|---|---|
| `select(day)` | `(day: CalendarDay<T>) => void` | Select, dispatching on `mode` at runtime. |
| `dayHandlers(day)` | `(day: CalendarDay<T>) => { click: () => void; mouseenter?: () => void; mouseleave?: () => void }` | A listener map for one cell, to bind with `v-on`. Hover handlers in `range` mode only. |
| `selectSingle(day)` / `selectRange(day)` / `selectMultiple(day)` | `(day: CalendarDay<T>) => void` | The individual gestures, whatever `mode` is. |
| `hoverRange(day)` | `(day: CalendarDay<T>) => void` | Paint the range preview from the anchor to `day`. No-op unless exactly one day is selected, and in `single` and `multiple` mode. |
| `resetHover()` | `() => void` | Clear the range preview. |
| `selectedDates` | `ComputedRef<CalendarDay<T>[]>` | Selected days, in chronological order. **In range mode, only the two endpoints** — the days between have `state.inRange`. Count a range from its endpoints (`differenceInCalendarDays(end, start) + 1`), never from `selectedDates.length`. |
| `mode` | `SelectionMode \| undefined` | The mode the calendar was created with. |
| `lastRejection` | `Ref<SelectionRejection \| null>` | The most recent refused gesture, or `null`. |
| `presets` | `SelectionPreset[]` | The configured presets, as given. |
| `applyPreset(preset)` | `(preset: SelectionPreset \| string) => void` | Apply a preset by object or by label. Unknown labels are ignored. |

### Programmatic

| Property | Type | Description |
|---|---|---|
| `selectDate(date)` | `(date: Date) => void` | Select a date. Idempotent. Goes through the same checks as a click. |
| `toggleDate(date)` | `(date: Date) => void` | Select, or deselect if already selected — what a click does. |
| `clearSelection()` | `() => void` | Deselect everything and clear the hover preview. |

### Keyboard

| Property | Type | Description |
|---|---|---|
| `onKeydown(event)` | `(event: KeyboardEvent) => void` | Bind once on the grid. Implements the ARIA grid keyboard model. |
| `focusedDayId` | `Ref<string \| null>` | The id of the focused day, or `null`. |
| `moveFocus(direction)` | `(direction: FocusDirection) => void` | Move focus as a key would. |
| `focusToday()` | `() => void` | Focus `today`, bringing it into view. |
| `selectFocused()` | `() => void` | Toggle the focused day, as a click would. |

See [Accessibility and keyboard](/guide/accessibility).

## Example

```vue
<script setup lang="ts">
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar } = useCalendar({ minDate: new Date(), firstDayOfWeek: 1 });

const {
  visibleMonths, gridLabel, prev, next, prevEnabled,
  dayAttrs, dayHandlers, onKeydown, selectedDates,
} = useMonthlyCalendar({ mode: 'range', visibleMonths: 2, maxRange: 15 });
</script>

<template>
  <button :disabled="!prevEnabled" @click="prev">‹</button>
  <span aria-live="polite">{{ gridLabel }}</span>
  <button @click="next">›</button>

  <div v-for="month in visibleMonths" :key="month.id" role="grid" @keydown="onKeydown">
    <div v-for="week in month.weeks" :key="week.weekNumber" role="row">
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

  <p>{{ selectedDates.map(d => d.id).join(' → ') }}</p>
</template>
```

## See also

- [Monthly calendar guide](/guide/monthly-calendar)
- [Selection modes](/guide/selection-modes)
- [Constraints and rejections](/guide/constraints)
- [`Month` and `CalendarDay`](/api/calendar-day)
