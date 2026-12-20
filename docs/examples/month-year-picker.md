---
outline: false
---

<script setup>
import Demo from '../components/month-year-picker/Demo.vue';
</script>

# Month and year picker

Click the title to zoom out: days, then months, then a page of twelve years. Picking a year
or a month zooms back in. A birth date or an expiry date is much faster to reach this way.

<Demo />

## Source

<<< @/components/month-year-picker/Calendar.vue

## What to notice

- [`useMonthsList`](/api/use-months-list) and [`useYearsList`](/api/use-years-list) return
  items with a `date` to pass straight to `goToDate`, and a `disabled` flag when the whole
  month or year lies outside `minDate`/`maxDate`. A partly available month stays reachable.
- Both lists take getters: here they follow `currentMonthAndYear.year`, so the month view
  always shows the year being browsed.
- `pageSize: 12` with a `page` offset gives a paged year grid, aligned to blocks of twelve.
- `currentMonthAndYear` is writable: `currentMonthAndYear.year++` jumps a year.
- The calendar opens on March 2020 because `initialDate` defaults to `minDate` when one is
  set. Pass `initialDate` to open somewhere else.
