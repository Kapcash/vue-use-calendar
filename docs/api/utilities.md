# Utilities

Helpers to convert between dates and the ids the library uses. Day ids are `"YYYY-MM-DD"`
strings; month and week ids are integers.

```ts
import {
  dayIdFromDate,
  monthIdFromDate,
  monthIdFromYearMonth,
  yearFromMonthId,
  monthFromMonthId,
  weekIdFromDate,
  weekIdFromYearWeek,
  yearFromWeekId,
  weekFromWeekId,
} from 'vue-use-calendar';
```

## Days

### dayIdFromDate

```ts
function dayIdFromDate(date: Date): string;
```

The local calendar day of `date` as `"YYYY-MM-DD"` — the same value as `CalendarDay.id` and
`data-day`. The time of day is ignored.

```ts
dayIdFromDate(new Date(2026, 5, 15, 18, 30)); // "2026-06-15"
```

Use it to look days up in your own data, keyed the same way the calendar keys them:

```ts
const booked = new Set(['2026-06-14', '2026-06-15']);
useCalendar({ unavailable: (date) => booked.has(dayIdFromDate(date)) });
```

## Months

`MonthId = year * 12 + month`, with `month` 0-indexed. Consecutive months have consecutive
ids.

### monthIdFromDate

```ts
function monthIdFromDate(date: Date): MonthId;
```

```ts
monthIdFromDate(new Date(2026, 5, 15)); // 24317
```

### monthIdFromYearMonth

```ts
function monthIdFromYearMonth(year: number, month: number): MonthId;
```

`month` is 0-indexed.

```ts
monthIdFromYearMonth(2026, 5); // 24317 (June 2026)
```

### yearFromMonthId

```ts
function yearFromMonthId(monthId: MonthId): number;
```

```ts
yearFromMonthId(24317); // 2026
```

### monthFromMonthId

```ts
function monthFromMonthId(monthId: MonthId): number;
```

Returns the month, 0-indexed.

```ts
monthFromMonthId(24317); // 5 (June)
```

## Weeks

`WeekId = weekYear * 100 + weekNumber`. Ids sort chronologically but are **not**
consecutive across years: the week after `202652` is `202653` or `202701`.

### weekIdFromDate

```ts
function weekIdFromDate(
  date: Date,
  settings: { firstDayOfWeek: FirstDayOfWeek; locale?: Locale },
): WeekId;
```

The id of the week containing `date`, under the given week start and the locale's numbering
scheme. Pass the same `firstDayOfWeek` and `locale` as your calendar, or the result will not
match its `Week.id`. With no `locale`, the US scheme applies.

```ts
import { enGB } from 'date-fns/locale';

weekIdFromDate(new Date(2026, 5, 15), { firstDayOfWeek: 1, locale: enGB }); // 202625
```

### weekIdFromYearWeek

```ts
function weekIdFromYearWeek(year: number, week: number): WeekId;
```

`year` is the week-year.

```ts
weekIdFromYearWeek(2026, 25); // 202625
```

### yearFromWeekId

```ts
function yearFromWeekId(weekId: WeekId): number;
```

Returns the week-year.

```ts
yearFromWeekId(202625); // 2026
```

### weekFromWeekId

```ts
function weekFromWeekId(weekId: WeekId): number;
```

```ts
weekFromWeekId(202625); // 25
```

## See also

- [Core concepts: ids](/guide/core-concepts#ids)
- [Types](/api/types)
