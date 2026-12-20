# Migrating from 0.0.2

`0.0.2` (November 2022) is the only version published before `1.0.0`. The 1.0 day model is
new: days are plain objects with a reactive `state`, extra data goes through `meta`, and the
selection functions sit flat on the return. This page lists everything a `0.0.2` app has to
change, roughly in the order you will meet it. The full list of fixes is in the
[changelog](https://github.com/kapcash/vue-use-calendar/blob/main/CHANGELOG.md).

## Dependencies

`date-fns` is now a **peer** dependency, at v4 (0.0.2 bundled v2). Vue must be `>=3.4`.

```bash
npm install vue-use-calendar@^1 date-fns@^4
```

Import your locales from that same `date-fns`: its `Locale` type crosses the public API, so
two copies in one tree produce unreadable type errors.

## The day object

`ICalendarDate` is replaced by [`CalendarDay`](/api/calendar-day). The per-day refs moved into
one reactive `state` object, so there is no `.value` to read:

| 0.0.2 | 1.0 |
|---|---|
| `day.isSelected.value` | `day.state.selected` |
| `day.isBetween.value` | `day.state.inRange` |
| `day.isHovered.value` | `day.state.hovered` |
| `day.disabled.value` | `day.state.disabled` (see also [`unavailable`](/guide/date-bounds)) |
| `day.otherMonth`, `day._copied` | `day.isPadding` |
| `day.dayId` | `day.id` |
| `day.monthYearIndex` | `monthIdFromDate(day.date)` |
| `day.date`, `day.isToday`, `day.isWeekend` | unchanged |

::: warning Day ids changed format
`dayId` was `"2022-2-4"`: a zero-based, unpadded month. `id` is `"2022-03-04"`, an ISO date
that sorts chronologically. Convert any id you stored or put in a URL.
:::

`state` is owned by the calendar, and its fields are typed `readonly`: read it, and change
the selection through the functions below. 0.0.2 let you write `day.isSelected.value`; that
has no 1.0 equivalent.

For styling, [`dayAttrs(day)`](/api/day-attrs) turns the state into data attributes
(`data-selected`, `data-in-range`, `data-outside-view`…), so a `v-bind` replaces the class
bindings you wrote by hand.

## `factory` became `meta`

`factory` received the generated day and had to return it, extended. `meta` receives the
date and returns only your data, which lands on `day.meta`. The type parameter of
`useCalendar` is now that data's type, not a day subtype.

```ts
// 0.0.2
const { useMonthlyCalendar } = useCalendar<CustomDate>({
  factory: day => ({ ...day, price: priceFor(day.date) }),
});
// template: {{ day.price }}

// 1.0
const { useMonthlyCalendar } = useCalendar({
  meta: date => ({ price: priceFor(date) }),
});
// template: {{ day.meta.price }}
```

Reactive state read inside `meta` is tracked: the value updates when your data does. See
[Custom metadata](/guide/custom-metadata).

## Options

| 0.0.2 | 1.0 |
|---|---|
| `startOn` | `initialDate` |
| `factory` | `meta` |
| `infinite` (on `useMonthlyCalendar` / `useWeeklyCalendar`) | deprecated, does nothing: delete it |

Every global option now also accepts a `ref` or a getter and is applied in place when it
changes. `useCalendar()` can be called with no argument.

### `infinite` is gone

0.0.2 decided how far you could navigate with `infinite`. 1.0 bounds navigation with
`minDate` and `maxDate` only, and an absent bound means unbounded:

- `infinite: true` (the monthly default): drop it.
- `infinite: false`: set `minDate` / `maxDate` to the range you meant.
- `useWeeklyCalendar` defaulted to `infinite: false`. A weekly calendar without `maxDate` was
  stuck on one week; it now navigates freely.

`infinite` is still accepted so old code compiles. It will be removed in 2.0.

## What the composables return

| 0.0.2 | 1.0 |
|---|---|
| `listeners.selectSingle(day)` | `selectSingle(day)` |
| `listeners.selectRange(day)` | `selectRange(day)` |
| `listeners.selectMultiple(day)` | `selectMultiple(day)` |
| `listeners.hoverMultiple(day)` | `hoverRange(day)` |
| `listeners.resetHover()` | `resetHover()` |
| `nextMonth` / `prevMonth`, `nextWeek` / `prevWeek` | `next` / `prev` |
| `nextMonthEnabled` / `prevMonthEnabled`, `nextWeekEnabled` / `prevWeekEnabled` | `nextEnabled` / `prevEnabled` |
| monthly `days` | `gridDays` |
| `selectedDates` — reactive `Date[]` | `selectedDates` — `ComputedRef<CalendarDay[]>` |
| `months` / `weeks` — reactive arrays | `months` / `weeks` — `ComputedRef` |
| `Month.index`, `Week.index` | `Month.id`, `Week.id` |
| `Week.month` | `Week.startMonth` |
| `currentWeekIndex` | removed: use `currentWeek.value.id` or `currentWeekAndYear` |
| `useWeekdays()` — `string[]` | `useWeekdays()` — `ComputedRef<WeekdayItem[]>` |

`next`/`prev` are the same names on both composables, so one navigation component drives
either view. `currentMonthAndYear` is unchanged.

### `days` became `gridDays`

::: danger The name `days` still exists, with a new meaning
On `useMonthlyCalendar`, 0.0.2's `days` — every generated day, padding included — is now
`gridDays`. `days` is now the **unpadded** list. Code that reads `days` keeps compiling and
silently loses its padding days. Rename every monthly `days` to `gridDays`, then use `days`
only where you want the month's own days.
:::

`currentMonth.days` (`Month.days`) still includes the padding, as before. A week has no
padding, so on `useWeeklyCalendar` `days` and `gridDays` are the same list.

### `selectedDates` holds days

`selectedDates` is a computed list of `CalendarDay`, sorted chronologically (0.0.2 kept the
order of the clicks). Map it for plain dates:

```ts
const dates = computed(() => selectedDates.value.map(day => day.date));
```

For two-way binding to a `Date[]`, pass [`modelValue`](/guide/v-model) instead.

### A selection mode replaces picking a listener

0.0.2 left it to your template to call the right listener. 1.0 takes a
[`mode`](/guide/selection-modes) and gives you one handler for it:

```vue
<!-- 0.0.2 -->
<button v-for="day in currentMonth.days" :key="day.dayId"
        :class="{ selected: day.isSelected.value }"
        @click="listeners.selectRange(day)"
        @mouseenter="listeners.hoverMultiple(day)">

<!-- 1.0, with useMonthlyCalendar({ mode: 'range' }) -->
<button v-for="day in currentMonth.days" :key="day.id"
        v-bind="dayAttrs(day)" v-on="dayHandlers(day)">
```

`dayHandlers(day)` returns the click handler, plus the hover preview in range mode.
`select(day)` does the same from script. The individual gestures are still on the return.

### `useWeekdays` returns objects

```ts
// 0.0.2
const weekdays = useWeekdays('iii'); // string[]

// 1.0
const weekdays = useWeekdays('iii'); // ComputedRef<WeekdayItem[]>
weekdays.value.map(w => w.label);
```

Each item also has `abbr` (the full name, for `<th abbr>`), `dayOfWeek` and `isWeekend`.

## Imports

| 0.0.2 | 1.0 |
|---|---|
| `ICalendarDate` | `CalendarDay` |
| `MontlyOptions` | `MonthlyOptions` |
| `dateToMonthYear(date)` | `monthIdFromDate(date)` |
| `dateToMonthYear(year, month)` | `monthIdFromYearMonth(year, month)` |
| `yearFromMonthYear` / `monthFromMonthYear` | `yearFromMonthId` / `monthFromMonthId` |
| `Listeners`, `Selectors`, `Computeds`, `WrappedDays`, `WeekdaysComposable`, `NormalizedCalendarOptions` | removed |

The public types are an explicit list; see [Types](/api/types). Import from
`'vue-use-calendar'` only: the package now has an `exports` map, so `dist/` paths no longer
resolve.

## Behaviour changes

These compile without a change and behave differently. Check each against your app.

- **Disabled days cannot be selected.** 0.0.2 selected whatever you clicked, and a template
  had to guard disabled days itself. 1.0 refuses the gesture and reports a
  [reason](/guide/constraints) through `onReject` / `lastRejection`.
- **A range cannot cross a blocked day.** Clicking past a disabled day refuses the second
  endpoint. Opt out with `allowNonContiguousRanges: true`.
- **The calendar opens on today, even with a `minDate`.** Without `startOn`, 0.0.2 opened on
  `minDate` when one was set. 1.0 opens on today, moved into the bounds when it falls
  outside them. Pass `initialDate: minDate` to keep the old behaviour.
- **Navigation stops at `minDate` / `maxDate`.** In 0.0.2, an infinite calendar navigated
  past them and only disabled the days.
- **Date strings are parsed as ISO local days.** `"2022-05-12"` went through `new Date()`,
  which reads it as UTC midnight: the previous day west of Greenwich. An unparseable string
  now throws instead of producing `Invalid Date`.
- **The week starts where the locale says.** With a `locale` and no `firstDayOfWeek`, 0.0.2
  started on Sunday; 1.0 uses the locale's week start (Monday for `fr`, `de`, `en-GB`…).
  Pass `firstDayOfWeek: 0` to keep Sunday.
- **`isWeekend` follows the locale.** 0.0.2 only flagged Sundays, a bug. 1.0 flags the
  locale's weekend, or Saturday and Sunday; override it with
  [`weekendDays`](/guide/localization#weekends).
- **Week numbers follow the locale**, and a week belongs to its week-year: the week of
  1 January can be week 53 of the previous year.
- **The calendar knows about the keyboard.** Bind `onKeydown` on the grid to get the arrow,
  `Home`/`End`, `PageUp`/`PageDown` and `Enter` handling; see
  [Accessibility](/guide/accessibility).

## New in 1.0

Selection modes and `dayHandlers`, `modelValue`, `selectDate` / `toggleDate` /
`clearSelection`, constraints (`minRange`, `maxRange`, `minSelections`, `maxSelections`,
`preventDeselect`, `readonly`), `unavailable` and `disabledReason`, `onReject` /
`lastRejection`, `dayAttrs`, `gridLabel`, the keyboard model, `Month.weeks`, `fixedWeeks`,
`visibleMonths` / `monthsPerStep` (and their weekly twins), `goToDate` / `goToToday`,
presets, `today` for SSR, `weekendDays`, `direction`, `useMonthsList` and `useYearsList`
pickers. The [guide](/guide/introduction) covers each of them.
