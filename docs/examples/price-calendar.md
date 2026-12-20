---
outline: false
---

<script setup>
import Demo from '../components/price-calendar/Demo.vue';
</script>

# Price calendar

A fare calendar: every day shows its price, the cheapest are highlighted, and the selected
stay is totalled.

<Demo />

## Source

<<< @/components/price-calendar/Calendar.vue

## What to notice

- `meta: (date) => T` attaches your own data to every day, and `useCalendar<Fare>` types it:
  `day.meta.price` is a `number` in the template and in `selectedDates`. See
  [custom metadata](/guide/custom-metadata).
- `meta` is computed once per day and shared by every copy of that day, padding included.
- In range mode `selectedDates` holds the two endpoints, so the total walks the nights
  between them and prices each with the same `fareFor` function that feeds `meta`.
- In a real app `meta` would read from prices you fetched. Keep it synchronous: fetch first,
  then let `meta` read from a reactive map.
