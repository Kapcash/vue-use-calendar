# Vue use-calendar

A Vue 3 composable for building any kind of calendar. It owns the date logic and the
selection state; you own every pixel.

* Renderless — no markup, no CSS, no opinions about your design system
* SSR-safe — inject `today` and the server and client agree
* Fully typed, strict TypeScript
* Extendable per day via the generic `meta` option
* Accessible: ARIA grid attributes and the full APG keyboard model
* Built on [`date-fns`](https://date-fns.org/) v4

## 📚 [Documentation and live examples](https://kapcash.github.io/vue-use-calendar/)

- [Getting started](https://kapcash.github.io/vue-use-calendar/guide/getting-started)
- [Examples](https://kapcash.github.io/vue-use-calendar/examples/basic-month): date picker,
  range, booking calendar, price calendar, week planner, accessible keyboard grid…
- [API reference](https://kapcash.github.io/vue-use-calendar/api/use-calendar)
- [`llms.txt`](https://kapcash.github.io/vue-use-calendar/llms.txt) for AI coding assistants

## Install

```bash
npm install vue-use-calendar date-fns
```

```bash
yarn add vue-use-calendar date-fns
```

**Peer dependencies:** Vue `>=3.4` and `date-fns` `^4`. `date-fns` is a peer rather than a
direct dependency because its `Locale` type crosses this library's public API — two copies in
one tree produce type errors that are very hard to read.

## Basic example

```vue
<script setup lang="ts">
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar, useWeekdays } = useCalendar({
  minDate: new Date(),
  firstDayOfWeek: 1,
});

const {
  currentMonth, next, prev,
  dayHandlers, dayAttrs, gridLabel, onKeydown,
} = useMonthlyCalendar({ mode: 'range' });

const weekdays = useWeekdays();
</script>

<template>
  <div role="application" :aria-label="gridLabel" @keydown="onKeydown">
    <header>
      <button @click="prev">←</button>
      <span aria-live="polite">{{ gridLabel }}</span>
      <button @click="next">→</button>
    </header>

    <div role="grid">
      <div role="row">
        <span v-for="wd in weekdays" :key="wd.dayOfWeek" role="columnheader" :abbr="wd.abbr">
          {{ wd.label }}
        </span>
      </div>
      <div v-for="(week, i) in currentMonth.weeks" :key="i" role="row">
        <button
          v-for="day in week.days"
          :key="day.id"
          role="gridcell"
          v-bind="dayAttrs(day)" v-on="dayHandlers(day)"
        >
          {{ day.date.getDate() }}
        </button>
      </div>
    </div>
  </div>
</template>

<style>
[data-selected] { background: #333; color: #fff; }
[data-in-range]  { background: #eee; }
[data-unavailable] { text-decoration: line-through; }
[data-outside-view] { opacity: .4; }
</style>
```

Every option, return value and type is documented in the
[API reference](https://kapcash.github.io/vue-use-calendar/api/use-calendar).

## Migrating to 1.0

1.0 rewrites the day model of `0.0.2`: per-day refs became one reactive `day.state`,
`factory` became `meta`, the `listeners` moved flat onto the return, and `date-fns` v4 is a
peer dependency. One rename compiles cleanly and changes meaning: the monthly `days` is now
the unpadded list, and the padded one is `gridDays`.

The [migration guide](https://kapcash.github.io/vue-use-calendar/guide/migration) walks
through every change, and [CHANGELOG.md](./CHANGELOG.md) summarises them.

# Contributing

Fork and clone from [GitHub](https://github.com/Kapcash/vue-use-calendar), then:

```bash
yarn install
```

| Task | Command |
|---|---|
| Tests (watch) | `yarn test` |
| Tests (once) | `yarn test:run` |
| Tests in three timezones | `yarn test:tz` |
| Lint | `yarn lint` |
| Type-check the library | `yarn typecheck` |
| Type-check the demo / the docs | `yarn typecheck:example` / `yarn typecheck:docs` |
| Build | `yarn build` |
| Run the demo | `yarn dev:example` |
| Run the docs | `yarn docs:dev` |

The docs live in `docs/` (VitePress). Each live example is a standalone
`docs/components/<example>/Calendar.vue`, shown verbatim on its page. A change to the public
API updates its docs page in the same pull request.

## Submit changes

1. Fork the repository on GitHub
2. Clone your fork
3. Create a branch named after the change
4. Open a Pull Request
