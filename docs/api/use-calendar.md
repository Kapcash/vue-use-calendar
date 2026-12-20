# useCalendar

The single entry point. Normalises the global options once and returns the sub-composables
bound to them.

```ts
function useCalendar<T = unknown>(options?: CalendarOptions<T>): CalendarComposables<T>;
```

```ts
import { useCalendar } from 'vue-use-calendar';

const {
  useMonthlyCalendar,
  useWeeklyCalendar,
  useWeekdays,
  useMonthsList,
  useYearsList,
} = useCalendar({ firstDayOfWeek: 1, minDate: new Date() });
```

`T` is the type of each day's `meta`, inferred from the `meta` option or passed explicitly.

## Options

Options marked **reactive** accept a plain value, a `ref`, or a getter
(`MaybeRefOrGetter`). Pass a getter — `() => props.minDate` — and the calendar updates in
place, without a remount.

| Option | Type | Default | Reactive | Description |
|---|---|---|---|---|
| `initialDate` | `DateInput` | `minDate`, else `today` | yes | Which period the calendar opens on. Changing it navigates there; a change to the `minDate` or `today` it defaults to does not. |
| `minDate` | `DateInput` | — | yes | Earliest selectable and navigable date, inclusive. Absent means unbounded. |
| `maxDate` | `DateInput` | — | yes | Latest selectable and navigable date, inclusive. Absent means unbounded. |
| `disabled` | `DateInput[] \| DisabledPredicate` | — | yes | Days that are out of bounds: not selectable, and skipped by keyboard navigation. A bare function is classified by [probing it once](/guide/date-bounds#how-a-bare-function-is-classified), so a predicate must return a real `boolean`. |
| `unavailable` | `DateInput[] \| DisabledPredicate` | — | yes | Days in range but not selectable — a booked night. Still focusable, with `aria-disabled`. Same forms as `disabled`. |
| `firstDayOfWeek` | `FirstDayOfWeek` (`0`–`6`) | the locale's, else `0` | yes | `0` = Sunday. |
| `locale` | `Locale` (date-fns) | date-fns default (`en-US`) | yes | Names, `gridLabel`, week numbering and the default week start. |
| `preSelection` | `Date \| Date[]` | `[]` | yes | Dates selected when each calendar is created. Blocked dates are dropped; an over-long list keeps the first N the mode can hold. |
| `weekendDays` | `number[]` | the locale's weekend, else `[0, 6]` | yes | JS day numbers counted as weekend. The default comes from `Intl.Locale` week info, which some runtimes (Firefox) lack: pass it explicitly for SSR. |
| `today` | `DateInput` | the system clock | yes | The calendar's notion of today. **Inject it for SSR.** |
| `direction` | `TextDirection` (`'ltr' \| 'rtl'`) | `'ltr'` | yes | Only affects the keyboard: in `rtl`, `←` and `→` swap. |
| `meta` | `(date: Date) => T` | — | no | Attaches your own data to every day, typed as `T`. Reactive state read inside it is tracked. |

`DateInput` is `Date | string`. Strings are parsed as ISO (`"2026-06-15"`) into a local
calendar day. An unparseable value throws when the option is normalised.

::: tip `initialDate` and a past `minDate`
`initialDate` defaults to `minDate` when one is set, otherwise `today`. With a `minDate` in the
past, pass `initialDate: today` (or `new Date()`) to open on the current month.
:::

```ts
interface CalendarOptions<T = unknown> {
  initialDate?: MaybeRefOrGetter<DateInput | undefined>;
  minDate?: MaybeRefOrGetter<DateInput | undefined>;
  maxDate?: MaybeRefOrGetter<DateInput | undefined>;
  disabled?: MaybeRefOrGetter<Array<DateInput> | DisabledPredicate | undefined> | DisabledPredicate;
  unavailable?: MaybeRefOrGetter<Array<DateInput> | DisabledPredicate | undefined> | DisabledPredicate;
  firstDayOfWeek?: MaybeRefOrGetter<FirstDayOfWeek | undefined>;
  locale?: MaybeRefOrGetter<Locale | undefined>;
  preSelection?: MaybeRefOrGetter<Array<Date> | Date | undefined>;
  weekendDays?: MaybeRefOrGetter<number[] | undefined>;
  today?: MaybeRefOrGetter<DateInput | undefined>;
  direction?: MaybeRefOrGetter<TextDirection | undefined>;
  meta?: (date: Date) => T;
}
```

## Returns

```ts
interface CalendarComposables<T = unknown> {
  useMonthlyCalendar: <MV extends Ref<Date[]> = Ref<Date[]>>(
    opts?: MonthlyOptions<T, MV>) => MonthlyCalendarComposable<T>;
  useWeeklyCalendar: <MV extends Ref<Date[]> = Ref<Date[]>>(
    opts?: WeeklyOptions<T, MV>) => WeeklyCalendarComposable<T>;
  useWeekdays: (format?: MaybeRefOrGetter<WeekdayInputFormat>) => ComputedRef<WeekdayItem[]>;
  useMonthsList: (opts?: MonthsListOptions) => ComputedRef<MonthListItem[]>;
  useYearsList: (opts?: YearsListOptions) => ComputedRef<YearListItem[]>;
}
```

| Property | Reference |
|---|---|
| `useMonthlyCalendar` | [useMonthlyCalendar](/api/use-monthly-calendar) |
| `useWeeklyCalendar` | [useWeeklyCalendar](/api/use-weekly-calendar) |
| `useWeekdays` | [useWeekdays](/api/use-weekdays) |
| `useMonthsList` | [useMonthsList](/api/use-months-list) |
| `useYearsList` | [useYearsList](/api/use-years-list) |

Each `useMonthlyCalendar()` / `useWeeklyCalendar()` call creates a calendar with its **own**
selection state. Calendars created from one `useCalendar()` share the global options and the
cached `meta` values, but not a selection.

## Example

```ts
import { ref } from 'vue';
import { fr } from 'date-fns/locale';
import { useCalendar } from 'vue-use-calendar';

const booked = ref<string[]>(['2026-06-14', '2026-06-15']);

const { useMonthlyCalendar } = useCalendar({
  locale: fr,
  minDate: '2026-06-01',
  maxDate: '2026-12-31',
  disabled: (date) => date.getDay() === 0,
  unavailable: () => booked.value,
  meta: (date) => ({ price: date.getDay() === 6 ? 120 : 90 }),
});

const stay = useMonthlyCalendar({ mode: 'range', maxRange: 15 });
```

## See also

- [Getting started](/guide/getting-started)
- [Bounds and availability](/guide/date-bounds)
- [SSR and the clock](/guide/ssr)
- [Types](/api/types)
