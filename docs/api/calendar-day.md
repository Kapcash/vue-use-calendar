# CalendarDay

The day model, and the periods that hold days: `Month`, `MonthWeek` and `Week`. All are plain
objects; the generic `T` is the type of your [`meta`](/guide/custom-metadata).

## CalendarDay

```ts
interface CalendarDay<T = unknown> {
  readonly date: Date;
  readonly id: CalendarDayId;
  readonly state: CalendarDayState;
  readonly isPadding: boolean;
  readonly meta: T;
  readonly isToday: boolean;
  readonly isWeekend: boolean;
  readonly dayOfWeek: number;
}

type CalendarDayId = string;
```

| Field | Type | Description |
|---|---|---|
| `date` | `Date` | The day at local midnight. Treat it as immutable. |
| `id` | `CalendarDayId` | `"YYYY-MM-DD"`. Stable, unique per calendar day, sorts chronologically. Use it as `:key`; `dayAttrs` puts it on `data-day`. |
| `state` | `CalendarDayState` | Reactive selection and availability flags, below. |
| `isPadding` | `boolean` | A day shown from an adjacent month to fill a week row. Never true in the weekly view. |
| `meta` | `T` | Whatever your `meta` option returned for this date. Computed lazily, cached per day id, reactive. |
| `isToday` | `boolean` | The day is the calendar's [`today`](/guide/ssr). |
| `isWeekend` | `boolean` | The day is in [`weekendDays`](/guide/localization#weekends). |
| `dayOfWeek` | `number` | `0` = Sunday … `6` = Saturday. |

## CalendarDayState

```ts
interface CalendarDayState {
  readonly selected: boolean;
  readonly hovered: boolean;
  readonly inRange: boolean;
  readonly disabled: boolean;
  readonly unavailable: boolean;
  readonly disabledReason?: DisabledReason;
  readonly isRangeStart: boolean;
  readonly isRangeEnd: boolean;
}
```

Every field is `readonly`: the calendar owns the state, and a write would put the day out of
step with the selection. Change it through `select`, `selectDate`, `clearSelection` and the
other selection functions.

| Field | Type | Meaning |
|---|---|---|
| `selected` | `boolean` | The day is selected. |
| `hovered` | `boolean` | The day is in the range hover preview. |
| `inRange` | `boolean` | The day lies strictly between two range endpoints. |
| `disabled` | `boolean` | Out of bounds or listed in `disabled`. Not selectable, skipped by keyboard focus. |
| `unavailable` | `boolean` | Matched by `unavailable`. Not selectable, but focusable. |
| `disabledReason` | `DisabledReason \| undefined` | `'before-min' \| 'after-max' \| 'listed' \| 'predicate' \| 'unavailable'`, or `undefined` when selectable. |
| `isRangeStart` / `isRangeEnd` | `boolean` | The earlier / later range endpoint. Range decoration only. |

`state` is shared: the same calendar day appearing twice (a padding day and the same day in
its own month) points at **one** state object, so both copies always agree. It is updated by
the library; treat it as read-only.

`dayAttrs(day)` turns `state` into attributes; see [dayAttrs](/api/day-attrs).

## Month

```ts
interface Month<T = unknown> {
  readonly id: MonthId;
  readonly month: number; // 0-11
  readonly year: number;
  readonly days: CalendarDay<T>[];
  readonly weeks: MonthWeek<T>[];
}

type MonthId = number;
```

| Field | Type | Description |
|---|---|---|
| `id` | `MonthId` | `year * 12 + month`. |
| `month` | `number` | 0-indexed. |
| `year` | `number` | |
| `days` | `CalendarDay<T>[]` | Every day in the grid, in order — padding included when `fullWeeks` or `fixedWeeks` is on. |
| `weeks` | `MonthWeek<T>[]` | The same days split into rows of seven. Use them for `role="row"`. |

Note the difference with the composable: `Month.days` is one month's grid, padding included;
the composable's `days` / `gridDays` span every cached month.

## MonthWeek

One row of a month grid.

```ts
interface MonthWeek<T = unknown> {
  readonly weekNumber: number;
  readonly days: CalendarDay<T>[];
}
```

| Field | Type | Description |
|---|---|---|
| `weekNumber` | `number` | The row's week number, under the locale's numbering scheme. |
| `days` | `CalendarDay<T>[]` | Seven days; fewer in the first and last rows when `fullWeeks` is off. |

## Week

```ts
interface Week<T = unknown> {
  readonly id: WeekId;
  readonly weekNumber: number;
  readonly startMonth: number;
  readonly year: number;
  readonly days: CalendarDay<T>[];
}

type WeekId = number;
```

| Field | Type | Description |
|---|---|---|
| `id` | `WeekId` | `weekYear * 100 + weekNumber`. |
| `weekNumber` | `number` | Under the locale's numbering scheme (ISO for ISO locales, US otherwise). |
| `startMonth` | `number` | The month the week **starts** in, 0-indexed. A week can span two. |
| `year` | `number` | The week-year, matching `id`. Can differ from the calendar year of some of its days. |
| `days` | `CalendarDay<T>[]` | Seven days, from `firstDayOfWeek`. |

## See also

- [Core concepts](/guide/core-concepts)
- [Utilities](/api/utilities) — converting between dates and ids
