# Types

Every type exported from `vue-use-calendar`, grouped as the package exports them. All are
type-only exports:

```ts
import type { CalendarDay, SelectionRejection } from 'vue-use-calendar';
```

Anything not listed here is internal and may change without notice.

## Entry point and options

| Type | Documented on |
|---|---|
| `CalendarComposables<T>` | [useCalendar: Returns](/api/use-calendar#returns) |
| `CalendarOptions<T>` | [useCalendar: Options](/api/use-calendar#options) |
| `MonthlyOptions<T, MV>` | [useMonthlyCalendar: Options](/api/use-monthly-calendar#options) |
| `WeeklyOptions<T, MV>` | [useWeeklyCalendar: Options](/api/use-weekly-calendar#options) |
| `SelectionOptions<T>` | [useMonthlyCalendar: Selection options](/api/use-monthly-calendar#selection-options) |
| `MonthsListOptions` | [useMonthsList: Options](/api/use-months-list#options) |
| `YearsListOptions` | [useYearsList: Options](/api/use-years-list#options) |

```ts
interface SelectionOptions<T = unknown> {
  minRange?: number;
  maxRange?: number;
  maxSelections?: number;
  minSelections?: number;
  preventDeselect?: boolean;
  readonly?: boolean;
  allowNonContiguousRanges?: boolean;
  presets?: SelectionPreset[];
  onReject?: (rejection: SelectionRejection) => void;
  onSelect?: (selectedDates: CalendarDay<T>[]) => void;
}
```

## What the composables return

| Type | Documented on |
|---|---|
| `MonthlyCalendarComposable<T>` | [useMonthlyCalendar: Returns](/api/use-monthly-calendar#returns) |
| `WeeklyCalendarComposable<T>` | [useWeeklyCalendar: Returns](/api/use-weekly-calendar#returns) |

Use them to type a calendar passed to a child component:

```ts
import type { MonthlyCalendarComposable } from 'vue-use-calendar';

defineProps<{ calendar: MonthlyCalendarComposable<{ price: number }> }>();
```

## The calendar model

| Type | Definition |
|---|---|
| `CalendarDay<T>` | [CalendarDay](/api/calendar-day#calendarday) |
| `CalendarDayState` | [CalendarDayState](/api/calendar-day#calendardaystate) |
| `CalendarDayId` | `string` — `"YYYY-MM-DD"` |
| `DayAttributes` | [dayAttrs](/api/day-attrs#dayattributes) |
| `Month<T>` | [Month](/api/calendar-day#month) |
| `MonthWeek<T>` | [MonthWeek](/api/calendar-day#monthweek) |
| `MonthId` | `number` — `year * 12 + month` |
| `Week<T>` | [Week](/api/calendar-day#week) |
| `WeekId` | `number` — `weekYear * 100 + weekNumber` |
| `MonthListItem` | [useMonthsList: Returns](/api/use-months-list#returns) |
| `YearListItem` | [useYearsList: Returns](/api/use-years-list#returns) |
| `WeekdayItem` | [useWeekdays: Returns](/api/use-weekdays#returns) |

## Selection

```ts
type SelectionMode = 'single' | 'range' | 'multiple';
```

The handler interfaces describe the individual gestures. They are all present, flat, on both
composable returns; these types exist for code that wants to accept just one of them.

```ts
interface SingleSelectionHandlers<T = unknown> {
  selectSingle: (day: CalendarDay<T>) => void;
}

interface RangeSelectionHandlers<T = unknown> {
  selectRange: (day: CalendarDay<T>) => void;
  hoverRange: (day: CalendarDay<T>) => void;
  resetHover: () => void;
}

interface MultipleSelectionHandlers<T = unknown> {
  selectMultiple: (day: CalendarDay<T>) => void;
}

interface SelectionHandlers<T = unknown> {
  selectSingle: (day: CalendarDay<T>) => void;
  selectRange: (day: CalendarDay<T>) => void;
  selectMultiple: (day: CalendarDay<T>) => void;
  hoverRange: (day: CalendarDay<T>) => void;
  resetHover: () => void;
}
```

```ts
interface SelectionPreset {
  label: string;
  value: Date[] | (() => Date[]);
}
```

See [Presets](/guide/presets).

```ts
type SelectionRejection =
  | { reason: 'readonly'; day: CalendarDayId }
  | { reason: 'disabled'; day: CalendarDayId }
  | { reason: 'unavailable'; day: CalendarDayId }
  | { reason: 'deselect-prevented'; day: CalendarDayId }
  | { reason: 'range-blocked'; day: CalendarDayId; blocked: CalendarDayId }
  | { reason: 'below-min-range'; day: CalendarDayId; length: number; minRange: number }
  | { reason: 'above-max-range'; day: CalendarDayId; length: number; maxRange: number }
  | { reason: 'above-max-selections'; day: CalendarDayId; maxSelections: number }
  | { reason: 'below-min-selections'; day: CalendarDayId; minSelections: number };
```

See [Constraints and rejections](/guide/constraints#selectionrejection).

```ts
type WritableModelValue<R> = R extends ComputedRef<unknown>
  ? R extends WritableComputedRef<unknown>
    ? R
    : { __vueUseCalendar: 'modelValue must be writable: pass a ref(), or computed({ get, set })' }
  : R;
```

The type of the `modelValue` option. A getter-only `computed()` would otherwise pass as a
`Ref<Date[]>`; this turns it into a readable type error instead. See
[v-model](/guide/v-model#writable-only).

## Keyboard and direction

```ts
type FocusDirection =
  | 'up' | 'down' | 'left' | 'right'
  | 'week-start' | 'week-end'
  | 'period-prev' | 'period-next'
  | 'year-prev' | 'year-next';

type TextDirection = 'ltr' | 'rtl';
```

`FocusDirection` is the argument of `moveFocus()`. `left` / `right` are swapped under
`direction: 'rtl'`. See [Accessibility](/guide/accessibility#keyboard).

## Scalars used in option signatures

```ts
type DateInput = Date | string;

type DisabledPredicate = (date: Date) => boolean;

type FirstDayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

type WeekdayInputFormat = 'i' | 'io' | 'ii' | 'iii' | 'iiii' | 'iiiii' | 'iiiiii';

type MonthInputFormat =
  | 'M' | 'Mo' | 'MM' | 'MMM' | 'MMMM' | 'MMMMM'
  | 'Lo' | 'LL' | 'LLL' | 'LLLL' | 'LLLLL';

type YearInputFormat = `y${string}` | `Y${string}` | `R${string}` | `u${string}`;
```

A `DateInput` string is parsed as ISO into a local calendar day. A `DisabledPredicate` must
return a real `boolean`; see
[how a bare function is classified](/guide/date-bounds#how-a-bare-function-is-classified).

## Availability

```ts
type DisabledReason = 'before-min' | 'after-max' | 'listed' | 'predicate' | 'unavailable';

interface DayAvailability {
  /** Out of bounds or explicitly disabled. Not selectable, and skipped by keyboard focus. */
  disabled: boolean;
  /** Present but not selectable — a booked date. Focusable, and announced as such. */
  unavailable: boolean;
  /** Which rule applied, or undefined when the day is selectable. */
  reason?: DisabledReason;
}
```

`DisabledReason` is the type of `state.disabledReason` and `data-disabled-reason`. See
[Bounds and availability](/guide/date-bounds#disabledreason).
