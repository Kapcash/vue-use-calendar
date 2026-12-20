---
outline: false
---

<script setup>
import Demo from '../components/two-months/Demo.vue';
</script>

# Two-month range

The layout booking sites use: two months side by side, a range that can cross from one to the
other, and preset shortcuts.

<Demo />

## Source

<<< @/components/two-months/Calendar.vue

## What to notice

- `visibleMonths: 2` keeps two consecutive months on screen; iterate the returned
  `visibleMonths` (a `ComputedRef<Month[]>`) to render them. See
  [several periods at once](/guide/multiple-periods).
- `monthsPerStep` decides whether `next`/`prev` slide by one month or page by two.
- `gridLabel` covers the whole window ("December 2026 – January 2027"): it feeds a visually
  hidden live region here.
- With `fullWeeks`, a padding day of one month is a real day of the other. Both copies share
  one state object, so the template renders padding as an empty cell rather than twice.
- [Presets](/guide/presets) go through the same validation as a click. Their `value` is a
  function, resolved when the preset is applied.
