---
outline: false
---

<script setup>
import Demo from '../components/multiple-selection/Demo.vue';
</script>

# Multiple dates

Pick any number of separate days, up to a cap: shift days for a rota, delivery slots,
class dates.

<Demo />

## Source

<<< @/components/multiple-selection/Calendar.vue

## What to notice

- `mode: 'multiple'` makes each click toggle one day. `selectedDates` stays in chronological
  order, whatever order the days were picked in.
- `maxSelections` refuses the click that would go over the cap, with the
  `above-max-selections` reason. `minSelections` refuses a deselection below the floor.
- Chips call `toggleDate(date)`, the programmatic twin of a click, so removing a chip obeys
  the same rules. `clearSelection()` empties everything.
