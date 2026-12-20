# Constraints and rejections

Selection options shape what a user may select. When a gesture breaks one, it is **refused**:
the selection does not change, and the calendar tells you why.

```ts
const { lastRejection } = useMonthlyCalendar({
  mode: 'range',
  minRange: 2,
  maxRange: 14,
  onReject: (r) => toast(r.reason === 'above-max-range'
    ? `At most ${r.maxRange} nights.`
    : 'That date is not available.'),
});
```

## The options

All of them are options of `useMonthlyCalendar()` / `useWeeklyCalendar()`, read once at
creation.

| Option | Type | Modes | Description |
|---|---|---|---|
| `minRange` | `number` | range | Shortest allowed range, in days, endpoints included. |
| `maxRange` | `number` | range | Longest allowed range, in days, endpoints included. Also clamps the hover preview. |
| `maxSelections` | `number` | multiple | Cap on selected days. |
| `minSelections` | `number` | multiple | Floor: deselecting below it is refused. |
| `preventDeselect` | `boolean` | all | Clicking a selected day does not clear it. For a required field. |
| `readonly` | `boolean` | all | Display only: every gesture is refused, and `applyPreset` does nothing. |
| `allowNonContiguousRanges` | `boolean` | range | Permit a range whose interior holds a blocked day. Off by default. |
| `onReject` | `(rejection) => void` | all | Called whenever a gesture is refused. |

Range lengths count both endpoints: June 12 to June 14 is 3 days. For hotel-style nights,
subtract one — `maxRange: 15` allows 14 nights.

### Ranges cannot cross blocked days

By default, a range cannot be selected straight through a `disabled` or `unavailable` day: a
guest should not be able to book Monday to Friday across a fully booked Wednesday. The second
click is refused with reason `range-blocked`, naming the first blocked day it found.

```ts
useMonthlyCalendar({ mode: 'range', allowNonContiguousRanges: true });
```

turns the check off; the endpoints themselves must still be selectable.

### Required fields

`preventDeselect` stops a stray click from emptying a required field. In `single` mode,
clicking another day still moves the selection; clicking the selected one is refused. In
`multiple` mode, `minSelections` does the same job for a set of dates.

## `onReject` and `lastRejection`

Every refusal is reported twice:

- `onReject(rejection)` is called with it, for a toast or analytics.
- `lastRejection` — a `Ref<SelectionRejection | null>` on the return — holds the most recent
  one, for an inline message without wiring a callback.

```vue
<p v-if="lastRejection?.reason === 'range-blocked'" role="alert">
  {{ lastRejection.blocked }} is already booked.
</p>
```

`lastRejection` is not cleared by a later successful gesture; it is the last refusal, not the
current state. Reset it yourself (`lastRejection.value = null`) when you dismiss the message.

Clicks, `select`, the individual gestures, `selectDate`, `toggleDate` and the keyboard's
`Enter`/`Space` all report the same way.

## `SelectionRejection`

A discriminated union on `reason`. Every variant carries `day`, the id of the day the gesture
targeted.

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

| Reason | When |
|---|---|
| `readonly` | The calendar is `readonly`. Checked first. |
| `disabled` | The day is out of bounds or listed in `disabled`. |
| `unavailable` | The day is listed in `unavailable`. |
| `deselect-prevented` | `preventDeselect` is on and the day is already selected. |
| `range-blocked` | The range would contain a blocked day; `blocked` is the first one found. |
| `below-min-range` | The range would be `length` days, under `minRange`. |
| `above-max-range` | The range would be `length` days, over `maxRange`. |
| `above-max-selections` | `multiple` mode already holds `maxSelections` days. |
| `below-min-selections` | Deselecting would leave fewer than `minSelections` days. |

TypeScript narrows on `reason`, so the extra fields are typed:

```ts
function message(r: SelectionRejection): string {
  switch (r.reason) {
    case 'above-max-range': return `Up to ${r.maxRange} days (you picked ${r.length}).`;
    case 'below-min-range': return `At least ${r.minRange} days.`;
    case 'range-blocked': return `${r.blocked} is not available.`;
    case 'unavailable': return 'Already booked.';
    default: return 'You cannot select that date.';
  }
}
```

## What is not a gesture

[Presets](/guide/presets), [`modelValue`](/guide/v-model) and `preSelection` replace the whole
selection at once rather than clicking. They filter instead of refusing: blocked dates are
dropped, and the list is cut to what the mode can hold. They do not report a rejection, and
they do not check `minRange`, `maxRange` or contiguity.

## See also

- [Bounds and availability](/guide/date-bounds) — what makes a day `disabled` or
  `unavailable`.
- [`SelectionRejection` type](/api/types#selection)
- Live: [booking calendar](/examples/booking-calendar)
