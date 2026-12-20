# Accessibility and keyboard

A calendar is an [ARIA grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/): rows of cells,
one tab stop, arrow keys to move between days. The library owns the state behind that
pattern — which day is focused, which cell is tabbable, what each key does. You own the
markup and the DOM.

Live: [accessible keyboard grid](/examples/keyboard-grid).

## A complete grid

```vue
<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar, useWeekdays } = useCalendar({ firstDayOfWeek: 1 });
const {
  currentMonth, gridLabel, prev, next,
  dayAttrs, dayHandlers, onKeydown, focusedDayId,
} = useMonthlyCalendar({ mode: 'single' });
const weekdays = useWeekdays('iii');

const grid = ref<HTMLElement>();

watch(focusedDayId, async (id) => {
  if (!id) return;
  await nextTick();
  grid.value
    ?.querySelector<HTMLElement>(`[data-day="${id}"]:not([data-outside-view])`)
    ?.focus();
});
</script>

<template>
  <header>
    <button aria-label="Previous month" @click="prev">‹</button>
    <h2 id="cal-label">{{ gridLabel }}</h2>
    <button aria-label="Next month" @click="next">›</button>
  </header>

  <!-- Announces the new period after navigation -->
  <div class="visually-hidden" aria-live="polite">{{ gridLabel }}</div>

  <div ref="grid" role="grid" aria-labelledby="cal-label" @keydown="onKeydown">
    <div role="row">
      <span v-for="wd in weekdays" :key="wd.dayOfWeek" role="columnheader" :abbr="wd.abbr">
        {{ wd.label }}
      </span>
    </div>
    <div v-for="week in currentMonth.weeks" :key="week.weekNumber" role="row">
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
</template>
```

## What `dayAttrs` gives you

`dayAttrs(day)` returns, for one cell, data attributes to style with and the three ARIA
attributes that encode state you cannot cheaply recompute:

| Attribute | Set when |
|---|---|
| `data-day` | Always — the day's `"YYYY-MM-DD"` id. |
| `data-selected` | The day is selected. |
| `data-in-range` | The day lies strictly between two range endpoints. |
| `data-range-start` / `data-range-end` | The day is a range endpoint. |
| `data-hovered` | The day is in the range hover preview. |
| `data-disabled` | Out of bounds or explicitly disabled. |
| `data-unavailable` | In range but not selectable. |
| `data-disabled-reason` | Why it cannot be selected: `'before-min'`, `'after-max'`, `'listed'`, `'predicate'` or `'unavailable'`. |
| `data-today` | The day is the calendar's `today`. |
| `data-weekend` | The day is in `weekendDays`. |
| `data-outside-view` | A padding day from an adjacent month. |
| `data-focused` | The day holds keyboard focus (`focusedDayId`). |
| `aria-selected` | Always — `true` or `false`. |
| `aria-disabled` | The day is disabled or unavailable. |
| `tabindex` | `0` on exactly one day of the visible grid, `-1` on the rest. |

Boolean data attributes are present or absent, never `"false"`, so `[data-selected]` is the
whole selector. The full type is on [dayAttrs](/api/day-attrs).

Use `aria-disabled`, not the HTML `disabled` attribute, on the cell: a natively disabled
button cannot receive focus, which defeats the point of
[unavailable days](/guide/date-bounds#disabled-vs-unavailable).

## What you own

The library does not write markup, so these are yours:

- `role="grid"` on the container, `role="row"` on each row and `role="gridcell"` on each day
  (iterate `currentMonth.weeks` for the rows).
- The grid's accessible name: `aria-label` or `aria-labelledby`, with `gridLabel` as the
  text.
- `role="columnheader"` weekday headers with `abbr` — [`useWeekdays()`](/api/use-weekdays)
  gives you the full name for it.
- A polite live region announcing `gridLabel` when the period changes.
- Accessible names for the previous/next buttons.
- Moving real DOM focus, [below](#moving-real-dom-focus).

## Keyboard

Bind `onKeydown` once, on the grid:

```vue
<div role="grid" @keydown="onKeydown">
```

| Key | Action |
|---|---|
| `←` / `→` | Previous / next day (swapped under `direction: 'rtl'`). |
| `↑` / `↓` | Same weekday, previous / next week. |
| `Home` / `End` | First / last day of the week. |
| `PageUp` / `PageDown` | Same day, previous / next period (month, or week in the weekly view). |
| `Shift+PageUp` / `Shift+PageDown` | Same day, previous / next year. |
| `Enter` / `Space` | Select the focused day, as a click would. |

Only those keys are handled, and only they have their default prevented: `Tab`, `Escape`
and typeahead still reach the page.

`Enter` and `Space` call `selectFocused()`, which toggles the focused day exactly like a click:
same mode, same constraints, same [rejections](/guide/constraints).

### Driving focus yourself

| Return | Description |
|---|---|
| `focusedDayId` | `Ref<string \| null>` — the id of the focused day, or `null` before any keyboard interaction. Writable. |
| `moveFocus(direction)` | Move focus as a key would. `direction` is a [`FocusDirection`](/api/types#keyboard-and-direction). |
| `focusToday()` | Focus the calendar's `today`, bringing it into view. |
| `selectFocused()` | Toggle the focused day. |

Use them to add keys of your own:

```ts
function onKeydownWithExtras(event: KeyboardEvent) {
  if (event.key === 't') { focusToday(); event.preventDefault(); return; }
  onKeydown(event);
}
```

## Focus rules

- **Disabled days are skipped, unavailable days are not.** A move that lands on a disabled
  day keeps going in the direction of travel — `↓` steps a week at a time, so focus keeps its
  weekday column. An unavailable day takes focus, so its `aria-disabled` can be announced.
- **Focus never leaves the bounds.** A move past `minDate` or `maxDate` is refused and focus
  stays where it is.
- **Focus never leaves the visible window.** A move into another period first navigates
  there, then assigns focus.
- **Focus moves only on success.** A refused move leaves `focusedDayId` unchanged.
- **The first key press establishes focus.** When nothing is focused yet, or the focused day
  is no longer in view (the user navigated with the mouse), the first arrow key focuses the
  [tab stop](#the-tab-stop) — the day `Tab` landed on — without moving further. `Enter` or
  `Space` at that point selects the tab stop.
- **`focusToday()` stays in bounds.** With today before `minDate` or after `maxDate`, it
  focuses the nearest focusable day inside them.

### The tab stop

Exactly one day of the visible grid has `tabindex="0"`, so `Tab` enters the grid once and
lands on a sensible day:

1. the focused day, if it is in view;
2. otherwise today, if it is in view and not disabled;
3. otherwise the first selected day in view;
4. otherwise the first enabled day in view.

Padding days never hold the tab stop or `data-focused`: with `fullWeeks` and several visible
months, a day rendered twice is focusable only in its own month.

## Moving real DOM focus

`focusedDayId` is state; the browser's focus is DOM. The library cannot call `.focus()` — it
has no element references, by design. Watch `focusedDayId`, wait for the DOM to update (a
move may have navigated to another month), then focus the cell whose `data-day` matches:

```ts
const grid = ref<HTMLElement>();

watch(focusedDayId, async (id) => {
  if (!id) return;
  await nextTick();
  grid.value
    ?.querySelector<HTMLElement>(`[data-day="${id}"]:not([data-outside-view])`)
    ?.focus();
});
```

Two details:

- **Scope the query to your grid**, not `document`, so two calendars on one page do not
  steal each other's focus.
- **Exclude padding days.** With `fullWeeks`, a day can be rendered twice — as a padding day
  and as a day of its own month. `:not([data-outside-view])` picks the one that belongs to
  its month, which is the one keyboard focus refers to.

When the user clicks a day, keep the two in sync by setting `focusedDayId.value = day.id` in
your click handler, so the next arrow key starts from the clicked day.

## See also

- [`DayAttributes` reference](/api/day-attrs)
- [Bounds and availability](/guide/date-bounds)
- [Localization: right-to-left](/guide/localization#right-to-left)
