---
outline: false
---

<script setup>
import Demo from '../components/localization/Demo.vue';
</script>

# Localization and RTL

Switch the locale in the controls: month and weekday names, the first day of the week, the
weekend and the arrow keys all follow, live.

<Demo />

## Source

<<< @/components/localization/Calendar.vue

## What to notice

- `locale` takes a [date-fns locale](https://date-fns.org/docs/I18n) and is reactive: pass a
  `computed` and the calendar re-renders in place.
- `firstDayOfWeek` is not passed, so it defaults from the locale: Monday for `fr` and `de`,
  Sunday for `en-US`, `ar-SA` and `he`.
- `weekendDays` defaults from the browser's `Intl.Locale` week info, so `ar-SA` and `he` get
  a Friday–Saturday weekend. Firefox has no week info and falls back to Saturday–Sunday; a
  server-rendered app should pass `weekendDays` explicitly. See
  [localization](/guide/localization).
- `direction: 'rtl'` only swaps what `←` and `→` do. Layout mirroring is CSS: the template
  sets `dir="rtl"` and the grid flows right to left.
