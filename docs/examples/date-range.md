---
outline: false
---

<script setup>
import Demo from '../components/date-range/Demo.vue';
</script>

# Date range

Click a start day, hover to preview, click an end day. Ranges shorter than `minRange` or
longer than `maxRange` are refused, and the reason is shown.

<Demo />

## Source

<<< @/components/date-range/Calendar.vue

## What to notice

- In `mode: 'range'`, `dayHandlers(day)` adds `onMouseenter` / `onMouseleave`, which paint
  the hover preview (`data-hovered`) while exactly one day is selected.
- The committed range is styled with `data-range-start`, `data-range-end` and `data-in-range`.
- A refused gesture sets `lastRejection` with a typed reason; the template maps each reason to
  a message. See [constraints and rejections](/guide/constraints).
- Turn on "disable weekends" and try a range across a Saturday: by default a range cannot
  span a blocked day (`range-blocked`). `allowNonContiguousRanges: true` lifts that rule.
- `disabled` is a getter that returns a predicate, so the rule switches on and off live.
