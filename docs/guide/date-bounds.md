# Bounds and availability

Four global options decide which days can be selected: `minDate`, `maxDate`, `disabled` and
`unavailable`. They are all reactive — pass a getter or a `ref` and the calendar
re-classifies its days in place.

```ts
import { ref } from 'vue';
import { addMonths } from 'date-fns';
import { useCalendar } from 'vue-use-calendar';

const bookedNights = ref<Date[]>([]);

const { useMonthlyCalendar } = useCalendar({
  minDate: new Date(),
  maxDate: addMonths(new Date(), 6),
  disabled: (date) => date.getDay() === 0,        // closed on Sundays
  unavailable: () => bookedNights.value,          // a reactive list of booked dates
});
```

## `minDate` and `maxDate`

The earliest and latest selectable **and navigable** dates. Both are inclusive and compared
by calendar day.

- Days before `minDate` or after `maxDate` are `disabled`, with `disabledReason` `'before-min'`
  or `'after-max'`.
- Navigation stops at the bounds: `prevEnabled` / `nextEnabled` turn `false`, and `next()` /
  `prev()` do nothing past them.
- `goToDate()`, `goToToday()` and writes to `currentMonthAndYear` / `currentWeekAndYear` are
  clamped to the bounds.
- The keyboard refuses a move that would leave them: focus stays where it is.
- `useMonthsList` / `useYearsList` mark a month or year `disabled` when it lies **entirely**
  outside the bounds.

Without `initialDate`, the calendar opens on the period containing `minDate` when one is
set, otherwise on today. After that, only a change to `initialDate` itself moves the view: a
reactive `minDate` or `maxDate` leaves it where the user put it, unless the new bound shuts
it out, in which case the view moves to the nearest period inside the bounds.

::: tip Open on the current month with a past `minDate`
With a `minDate` in the past — a history view, a report picker — the calendar opens on that
month. Pass `initialDate: today` (or `new Date()`) to open on the current month instead.
:::

An absent bound means unbounded: there is no other switch for "infinite" navigation.

## `disabled` vs `unavailable`

Both make a day unselectable. They differ in what they mean, and in how the keyboard and
assistive technology treat the day.

| | `disabled` | `unavailable` |
|---|---|---|
| Meaning | Out of bounds, or not a real option | A real option that is taken |
| Example | Before today, Sundays when closed | A booked night, a sold-out show |
| Selectable | No | No |
| Keyboard focus | **Skipped** | **Stops on it** |
| `state` flag | `disabled` | `unavailable` |
| `dayAttrs` | `data-disabled`, `aria-disabled` | `data-unavailable`, `aria-disabled` |
| Rejection reason | `'disabled'` | `'unavailable'` |

An unavailable day stays focusable so a screen-reader user can reach it and be told why it
cannot be chosen — "June 14, unavailable" — instead of having it silently skipped.

If a day matches both, `disabled` wins.

## Array or predicate

`disabled` and `unavailable` accept the same forms:

```ts
// A list of dates or ISO strings
useCalendar({ disabled: [new Date(2026, 11, 25), '2026-12-26'] });

// A predicate, called per day
useCalendar({ disabled: (date) => isWeekend(date) });

// A ref or a getter returning either of the above
useCalendar({ unavailable: () => booked.value });
useCalendar({ unavailable: bookedRef });
```

A list is matched by calendar day. A predicate receives each day's `Date` (local midnight) and
returns whether it is blocked. Reactive state the predicate reads is tracked, so it is
re-evaluated when that state changes.

### How a bare function is classified

A bare function is ambiguous: it could be a predicate (`(date) => boolean`) or a getter
returning a list (`() => Date[]`). The library tells them apart by **calling it once with an
arbitrary date** and looking at the result:

- a `boolean` → it is a predicate;
- an array → it is a getter for a list;
- a function → it is a getter returning a predicate.

So a predicate must return a real `boolean`. One that returns `undefined`, a number or a date
for some inputs cannot be classified; it is ignored and a warning is printed in development.

```ts
// Wrong: returns undefined for most dates
disabled: (date) => holidays.get(dayIdFromDate(date))?.closed,

// Right
disabled: (date) => holidays.get(dayIdFromDate(date))?.closed === true,
```

## `disabledReason`

Every day carries why it cannot be selected, in `day.state.disabledReason`, and on the cell
as `data-disabled-reason`:

| Value | Cause |
|---|---|
| `'before-min'` | Before `minDate`. |
| `'after-max'` | After `maxDate`. |
| `'listed'` | In the `disabled` list. |
| `'predicate'` | The `disabled` predicate returned `true`. |
| `'unavailable'` | Matched by `unavailable`. |
| `undefined` | The day is selectable. |

Use it to style or explain a day differently depending on the cause:

```css
[data-disabled-reason="before-min"] { color: #bbb; }
[data-unavailable] { text-decoration: line-through; }
```

## Ranges and blocked days

By default a range cannot span a `disabled` or `unavailable` day. See
[Constraints: ranges cannot cross blocked days](/guide/constraints#ranges-cannot-cross-blocked-days).

## See also

- Live: [booking calendar](/examples/booking-calendar), [date picker](/examples/date-picker)
- [Accessibility: focus rules](/guide/accessibility#focus-rules)
- [`useCalendar` options](/api/use-calendar#options)
