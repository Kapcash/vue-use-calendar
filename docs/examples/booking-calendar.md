---
outline: false
---

<script setup>
import Demo from '../components/booking-calendar/Demo.vue';
</script>

# Booking calendar

A holiday rental: some nights are already booked, a stay lasts 2 to 14 days, and bookings
open up to six months ahead. Every refusal tells the guest why.

<Demo />

## Source

<<< @/components/booking-calendar/Calendar.vue

## What to notice

- Booked nights are passed as `unavailable`, not `disabled`. They are in range but not
  selectable: they keep keyboard focus and get `aria-disabled`, so a screen-reader user can
  reach one and hear that it is taken. Days before `minDate` or after `maxDate` are
  `disabled` and skipped. See [bounds and availability](/guide/date-bounds).
- Try a stay across a booked night: it is refused with `range-blocked`, which also names the
  blocking day. Tick `allowNonContiguousRanges` in the controls to allow it.
- `onReject` receives a typed `SelectionRejection`; the `switch` narrows it, so
  `r.blocked`, `r.minRange` and `r.maxRange` are typed. See
  [constraints and rejections](/guide/constraints).
