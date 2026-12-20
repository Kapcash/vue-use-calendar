# Selection modes

Each calendar holds its own selection. `mode` decides what a click does:

| `mode` | A click on a day… |
|---|---|
| `'single'` | Selects it, replacing any previous selection. Clicking the selected day deselects it. |
| `'range'` | Sets the first endpoint, then the second. A third click starts a new range. |
| `'multiple'` | Toggles it in or out of the selection. |
| unset | Behaves like `'single'`. |

`mode` is an option of `useMonthlyCalendar()` / `useWeeklyCalendar()`, not of `useCalendar()`,
and like the other calendar options it is read once, at creation.

```ts
const { useMonthlyCalendar } = useCalendar();
const picker = useMonthlyCalendar({ mode: 'range' });
```

Live: [date picker](/examples/date-picker), [date range](/examples/date-range),
[multiple dates](/examples/multiple-selection).

## Wiring the cells: `dayHandlers`

`dayHandlers(day)` is a listener map for one cell, to bind with `v-on`:

```ts
{ click, mouseenter?, mouseleave? }
```

`click` selects the day according to `mode`. In `range` mode the hover handlers are
included too, and paint the [range preview](#the-range-hover-preview). Bind it with
`v-on`, next to `v-bind="dayAttrs(day)"`:

```vue
<button
  v-for="day in week.days"
  :key="day.id"
  v-bind="dayAttrs(day)" v-on="dayHandlers(day)"
>
  {{ day.date.getDate() }}
</button>
```

## Selecting from your own handler: `select`

`select(day)` performs the same gesture as a click, dispatching on `mode` at runtime. Use it
when you write your own handler:

```vue
<button v-bind="dayAttrs(day)" @click="select(day); emit('picked', day.date)">
```

`select` is the one to use when `mode` comes from a prop: it reads the mode the calendar was
created with, so the same template works for every mode.

## The individual gestures

The mode-specific gestures are also on the return, for when you want one explicitly
regardless of `mode`:

| Function | Gesture |
|---|---|
| `selectSingle(day)` | The `single` behaviour. |
| `selectRange(day)` | The `range` behaviour. Also clears the hover preview. |
| `selectMultiple(day)` | The `multiple` behaviour. |
| `hoverRange(day)` | Paint the range preview from the anchor to `day`. A no-op in `single` and `multiple` mode, which never decorate a range. |
| `resetHover()` | Clear the preview. |

A calendar created without a `mode` clicks as `single`, but still decorates a range if you
drive one yourself with `selectRange` — two selected days mark the days between them
`inRange`.

## Reading the selection

| Return | Description |
|---|---|
| `selectedDates` | `ComputedRef<CalendarDay<T>[]>` — the selected days, in chronological order. In range mode, only the two endpoints. Includes days of periods that are no longer cached. |
| `day.state.selected` | Per day. `dayAttrs` exposes it as `data-selected` and `aria-selected`. |
| `onSelect` option | Called with the selected days whenever the selection changes. |

```ts
const { selectedDates } = useMonthlyCalendar({
  mode: 'range',
  onSelect: (days) => console.log(days.map(d => d.id)),
});
```

`onSelect` fires once per committed change, after the gesture completes — never mid-update,
and not when nothing changed (a refused click, a `selectDate` on an already-selected day).

In `range` mode `selectedDates` holds only the endpoints — zero, one or two days — not every
day in between. The days between carry `state.inRange` (`data-in-range`). Count a range's length
from the endpoints, never from `selectedDates.length`:

```ts
import { differenceInCalendarDays } from 'date-fns';

const nights = computed(() => {
  const [start, end] = selectedDates.value;
  return start && end ? differenceInCalendarDays(end.date, start.date) : 0;
});
const rangeLength = computed(() => (nights.value ? nights.value + 1 : 0)); // endpoints included
```

## Range state on each day

In range mode, once two endpoints are chosen:

| Day | `state` | `dayAttrs` |
|---|---|---|
| The earlier endpoint | `selected`, `isRangeStart` | `data-selected`, `data-range-start` |
| The later endpoint | `selected`, `isRangeEnd` | `data-selected`, `data-range-end` |
| Days strictly between | `inRange` | `data-in-range` |

The endpoints are ordered by date, not by click: clicking the 20th then the 12th gives a
range from the 12th to the 20th.

```css
[data-in-range] { background: #eef; }
[data-range-start] { border-radius: 50% 0 0 50%; }
[data-range-end] { border-radius: 0 50% 50% 0; }
```

## The range hover preview

While exactly one endpoint is selected, hovering a day marks the days from the anchor to it
as `hovered` (`data-hovered`), so the user sees the range before committing it. In `range`
mode `dayHandlers` wires this up; to drive it yourself, call `hoverRange(day)` and
`resetHover()`.

With `maxRange` set, the preview is clamped: hovering beyond the limit previews the longest
allowed range in that direction.

## Programmatic selection

When there is no `CalendarDay` at hand — a form reset, a date from the URL, a "Today" button —
work with plain dates:

| Function | Behaviour |
|---|---|
| `selectDate(date)` | Select the date. Idempotent: an already-selected date stays selected. |
| `toggleDate(date)` | Select the date, or deselect it if already selected — what a click does. |
| `clearSelection()` | Deselect everything and clear the hover preview. |

`selectDate` and `toggleDate` go through the same gesture as a click, so they respect `mode`,
every [constraint](/guide/constraints), and report a rejection the same way. The date does not
need to be in a rendered period.

```ts
import { parseISO } from 'date-fns';

const { selectDate, goToDate } = useMonthlyCalendar({ mode: 'single' });

function pickFromUrl(iso: string) {
  const date = parseISO(iso); // "2026-06-15" as a local day, not UTC midnight
  selectDate(date);
  goToDate(date);
}
```

In range mode, `selectDate` builds the range one endpoint at a time, like clicks:
`selectDate(start)` then `selectDate(end)`.

To replace the whole selection at once, bind a [`modelValue`](/guide/v-model) or apply a
[preset](/guide/presets).

## Pre-selection

The global `preSelection` option selects dates when each calendar is created:

```ts
const { useMonthlyCalendar } = useCalendar({ preSelection: [new Date(2026, 5, 12)] });
```

Blocked dates are dropped, duplicates removed, and the list truncated to what the mode can
hold — 1 in `single`, 2 in `range`, `maxSelections` in `multiple` — keeping the **first** dates
in the order written.

## See also

- [Constraints and rejections](/guide/constraints)
- [Presets](/guide/presets)
- [Two-way binding (v-model)](/guide/v-model)
- [`useMonthlyCalendar` returns](/api/use-monthly-calendar#selection)
