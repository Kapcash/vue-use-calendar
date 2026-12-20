---
outline: false
---

<script setup>
import Demo from '../components/week-view/Demo.vue';
</script>

# Week planner

A weekly agenda built on [`useWeeklyCalendar`](/api/use-weekly-calendar): seven columns,
each carrying its own events through `meta`.

<Demo />

## Source

<<< @/components/week-view/Calendar.vue

## What to notice

- The weekly composable has the same shape as the monthly one: `next`/`prev`, `gridLabel`,
  `dayAttrs`, `dayHandlers`, `selectedDates`, `goToToday`. One header component can drive
  either view.
- `visibleWeeks` and `weeksPerStep` replace `visibleMonths` and `monthsPerStep`. A week is
  always seven days, so there is no padding to render.
- `week.weekNumber` follows the locale's numbering scheme. Pass a date-fns locale with ISO
  rules to get ISO week numbers.
- Changing `firstDayOfWeek` re-anchors the week live, without a remount.
