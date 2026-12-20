---
outline: false
---

<script setup>
import Demo from '../components/keyboard-grid/Demo.vue';
</script>

# Accessible keyboard grid

A complete [ARIA grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/): a table with a
column header per weekday, a roving `tabindex`, a live region, and the full keyboard model.
Tab into the grid, then use the keys below.

<Demo />

| Key | Action |
|---|---|
| `←` `→` | previous / next day (swapped under `direction: 'rtl'`) |
| `↑` `↓` | previous / next week, same weekday |
| `Home` / `End` | first / last day of the week |
| `PageUp` / `PageDown` | previous / next month |
| `Shift+PageUp` / `Shift+PageDown` | previous / next year |
| `Enter` / `Space` | select the focused day |

Sundays are `disabled`: the arrows jump over them, and `↑`/`↓` keep their column by jumping a
whole week. Two days near today are `unavailable` (struck through): focus stops on them, a
screen reader announces them as dimmed, and selecting one is refused.

## Source

<<< @/components/keyboard-grid/Calendar.vue

## What to notice

- `@keydown="onKeydown"` on the grid is the whole keyboard model. Only the keys above are
  handled, so `Tab` still leaves the grid.
- `dayAttrs(day)` gives exactly one cell `tabindex="0"` and the rest `-1`, plus
  `aria-selected` and `aria-disabled`.
- The library never touches the DOM. It updates `focusedDayId`, and the `watch` moves real
  focus to the matching `[data-day]` cell. Without it, the state moves but the browser's
  focus does not.
- A move into another month navigates there first, so focus never leaves the rendered grid;
  a move past `minDate`/`maxDate` is refused.
- Everything else is yours to write: `role="grid"`, its accessible name, `abbr` on headers
  (from `useWeekdays()`) and the polite live region. See
  [accessibility and keyboard](/guide/accessibility).
