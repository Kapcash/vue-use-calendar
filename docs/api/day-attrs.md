# dayAttrs

`dayAttrs(day)` returns the attributes for one day cell: data attributes that carry its state,
for styling with plain CSS, plus the three ARIA attributes the cell needs. It is returned by
both [`useMonthlyCalendar`](/api/use-monthly-calendar) and
[`useWeeklyCalendar`](/api/use-weekly-calendar).

```ts
dayAttrs(day: CalendarDay<T>): DayAttributes;
```

```vue
<button role="gridcell" v-bind="{ ...dayAttrs(day), ...dayHandlers(day) }">
  {{ day.date.getDate() }}
</button>
```

## DayAttributes

```ts
interface DayAttributes {
  'data-day': CalendarDayId;
  'data-selected'?: true;
  'data-disabled'?: true;
  'data-unavailable'?: true;
  'data-disabled-reason'?: DisabledReason;
  'data-in-range'?: true;
  'data-range-start'?: true;
  'data-range-end'?: true;
  'data-hovered'?: true;
  'data-today'?: true;
  'data-weekend'?: true;
  'data-outside-view'?: true;
  'data-focused'?: true;
  'aria-selected': boolean;
  'aria-disabled'?: true;
  tabindex: 0 | -1;
}
```

| Attribute | Set when | Source |
|---|---|---|
| `data-day` | Always. The day's `"YYYY-MM-DD"` id. | `day.id` |
| `data-selected` | The day is selected. | `state.selected` |
| `data-disabled` | Out of bounds or listed in `disabled`. | `state.disabled` |
| `data-unavailable` | Matched by `unavailable`. | `state.unavailable` |
| `data-disabled-reason` | The day is not selectable: `'before-min'`, `'after-max'`, `'listed'`, `'predicate'` or `'unavailable'`. | `state.disabledReason` |
| `data-in-range` | Strictly between two range endpoints. | `state.inRange` |
| `data-range-start` / `data-range-end` | A range endpoint. | `state.isRangeStart` / `isRangeEnd` |
| `data-hovered` | In the range hover preview. | `state.hovered` |
| `data-today` | The calendar's `today`. | `day.isToday` |
| `data-weekend` | In `weekendDays`. | `day.isWeekend` |
| `data-outside-view` | A padding day from an adjacent month. | `day.isPadding` |
| `data-focused` | The day holds keyboard focus. | `focusedDayId` |
| `aria-selected` | Always: `true` or `false`. | `state.selected` |
| `aria-disabled` | Disabled or unavailable. | `state.disabled \|\| state.unavailable` |
| `tabindex` | `0` on exactly one day of the visible grid, `-1` on the rest. | see below |

Optional data attributes are either `true` (rendered as an empty attribute) or absent —
never `false` — so a bare attribute selector is enough:

```css
[data-selected] { background: var(--accent); color: white; }
[data-in-range], [data-hovered] { background: var(--accent-soft); }
[data-range-start] { border-start-start-radius: 999px; border-end-start-radius: 999px; }
[data-range-end] { border-start-end-radius: 999px; border-end-end-radius: 999px; }
[data-disabled] { color: var(--muted); }
[data-unavailable] { text-decoration: line-through; }
[data-outside-view] { opacity: 0.4; }
[data-today] { font-weight: 700; }
[data-focused] { outline: 2px solid var(--accent); }
```

## The roving tabindex

Exactly one day of the visible grid gets `tabindex="0"`, chosen in this order:

1. the focused day (`focusedDayId`), if it is in view;
2. today, if it is in view and not disabled;
3. the first selected day in view;
4. the first enabled day in view.

Padding days are only considered when there is nothing else. All other cells get `-1`, so
`Tab` enters and leaves the grid in one stop, and the arrow keys move within it.

## What it does not include

`role`, the grid's accessible name, header `abbr`s and the live region are markup, and yours
to write. Neither does it set the HTML `disabled` attribute: a natively disabled button cannot
be focused, which would hide unavailable days from keyboard users. See
[Accessibility: what you own](/guide/accessibility#what-you-own).

## See also

- [Accessibility and keyboard](/guide/accessibility)
- [`CalendarDayState`](/api/calendar-day#calendardaystate)
