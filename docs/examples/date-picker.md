---
outline: false
---

<script setup>
import Demo from '../components/date-picker/Demo.vue';
</script>

# Date picker

An input with a popover calendar: the classic form field. Picking a day fills the input and
closes the popover.

<Demo />

## Source

<<< @/components/date-picker/Calendar.vue

## What to notice

- `onSelect` fires once per committed change, so it is the natural place to write the field's
  value and close the popover.
- `preventDeselect: true` keeps a required field from being emptied by a second click on the
  chosen day.
- `minDate` is passed as a getter, so the "disable past dates" control applies live. Past
  days get `data-disabled` and cannot be selected.
- `goToDate(value)` reopens the popover on the chosen month; `goToToday()` jumps back to the
  current one.
- `currentMonth.days` is the month in view as a flat list, padding included, which is all a
  plain CSS grid needs. For a full ARIA grid with rows, see the
  [keyboard example](./keyboard-grid).
