---
outline: false
---

<script setup>
import Demo from '../components/basic-month/Demo.vue';
</script>

# Basic month

A single-date month view: navigation, weekday headers, keyboard support and styling through
data attributes. Change the controls to see the options react.

<Demo />

`firstDayOfWeek`, `minDate` and `maxDate` are [global options](/api/use-calendar), passed as
getters, so the calendar follows them without a remount. `fullWeeks` and `fixedWeeks` belong
to [`useMonthlyCalendar`](/api/use-monthly-calendar) and are read once, so the demo remounts
the calendar when you change them.

## Source

<<< @/components/basic-month/Calendar.vue

## What to notice

- `dayAttrs(day)` puts every state on the cell as a data attribute (`data-selected`,
  `data-today`, `data-outside-view`…), so the styles are plain CSS selectors. See
  [`dayAttrs`](/api/day-attrs).
- `dayHandlers(day)` is a listener map (`onClick`, plus the hover preview in range mode).
  Both are spread into one `v-bind`.
- `@keydown="onKeydown"` on the grid gives the full keyboard model. The library tracks
  `focusedDayId`; the `watch` moves real DOM focus to that cell.
- Rows come from `currentMonth.weeks`, which is what `role="row"` needs.
