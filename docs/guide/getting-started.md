# Getting started

## Install

::: code-group

```bash [npm]
npm install vue-use-calendar date-fns
```

```bash [yarn]
yarn add vue-use-calendar date-fns
```

```bash [pnpm]
pnpm add vue-use-calendar date-fns
```

:::

`date-fns` v4 is a peer dependency, so install it alongside. Vue `>=3.4` is required.

## Your first calendar

`useCalendar()` is the single entry point. It takes the global options — bounds, locale,
blocked dates — and returns the sub-composables. Call it, then call the view you want.

```vue
<script setup lang="ts">
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar, useWeekdays } = useCalendar({
  firstDayOfWeek: 1, // Monday
});

const {
  currentMonth, gridLabel,
  prev, next, prevEnabled, nextEnabled,
  dayAttrs, dayHandlers, onKeydown,
} = useMonthlyCalendar({ mode: 'single' });

const weekdays = useWeekdays('iii');
</script>

<template>
  <div class="calendar">
    <header>
      <button :disabled="!prevEnabled" aria-label="Previous month" @click="prev">‹</button>
      <h2 aria-live="polite">{{ gridLabel }}</h2>
      <button :disabled="!nextEnabled" aria-label="Next month" @click="next">›</button>
    </header>

    <div role="grid" :aria-label="gridLabel" @keydown="onKeydown">
      <div role="row">
        <span v-for="wd in weekdays" :key="wd.dayOfWeek" role="columnheader" :abbr="wd.abbr">
          {{ wd.label }}
        </span>
      </div>
      <div v-for="week in currentMonth.weeks" :key="week.weekNumber" role="row">
        <button
          v-for="day in week.days"
          :key="day.id"
          role="gridcell"
          v-bind="{ ...dayAttrs(day), ...dayHandlers(day) }"
        >
          {{ day.date.getDate() }}
        </button>
      </div>
    </div>
  </div>
</template>

<style>
.calendar [data-selected] { background: #333; color: #fff; }
.calendar [data-outside-view] { opacity: 0.4; }
.calendar [data-disabled] { color: #aaa; }
.calendar [data-today] { font-weight: bold; }
</style>
```

What each piece does:

- `currentMonth.weeks` gives the month as rows of seven days, padding included — exactly
  what an ARIA grid needs.
- `dayAttrs(day)` returns `data-*` attributes describing the day's state, plus
  `aria-selected`, `aria-disabled` and a roving `tabindex`. Style with attribute selectors.
- `dayHandlers(day)` is a listener map to spread with `v-bind`: `{ onClick }`, plus hover
  handlers in range mode. The click selects the day according to `mode`.
- `onKeydown` on the grid gives you the full keyboard model.
- `gridLabel` is the visible period as text — `"June 2026"` — for the heading, the grid's
  accessible name and a live region.

See it running in the [basic month example](/examples/basic-month).

## Calling the composables

The composables use Vue effects (`watch`, `computed`), so call them where an effect scope is
active: inside `setup()` / `<script setup>`, or inside your own composable called from there.
Outside a scope they warn in development, because their effects could never be stopped.

`useCalendar()` itself does no rendering work. It normalises the options and hands back
factories; each `useMonthlyCalendar()` or `useWeeklyCalendar()` call creates its own,
independent selection state. Two calls give two calendars that do not share a selection.

## Reactive options

Every global option except `meta` accepts a plain value, a `ref`, or a getter. Pass a getter
and the calendar updates in place:

```ts
import type { Locale } from 'date-fns';
import { useCalendar } from 'vue-use-calendar';

const props = defineProps<{ minDate?: Date; locale?: Locale }>();

const { useMonthlyCalendar } = useCalendar({
  minDate: () => props.minDate,
  locale: () => props.locale,
});
```

The options of `useMonthlyCalendar()` / `useWeeklyCalendar()` (`mode`, `visibleMonths`,
`fullWeeks`, the selection constraints, …) are read **once**, when the calendar is created.
To change one of those, create the calendar again — for instance with a `:key` on the
component that owns it.

## Next steps

- [Core concepts](/guide/core-concepts) — what a `CalendarDay` is, and `days` vs `gridDays`.
- [Monthly calendar](/guide/monthly-calendar) and [weekly calendar](/guide/weekly-calendar).
- [Selection modes](/guide/selection-modes).
- [Accessibility and keyboard](/guide/accessibility).
