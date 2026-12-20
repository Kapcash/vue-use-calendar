# useYearsList

A consecutive list of years as items, for a year picker — including paged "decade" grids.
Returned by [`useCalendar()`](/api/use-calendar).

```ts
useYearsList(options?: YearsListOptions): ComputedRef<YearListItem[]>;
```

## Options

All options are reactive.

| Option | Type | Default | Description |
|---|---|---|---|
| `format` | `YearInputFormat` | `'yyyy'` | A date-fns year token for `label`. |
| `fromYear` | `number` | the year of `today` | First year of the list. |
| `toYear` | `number` | see below | Last year, inclusive. **Wins over `amount`** when both are given. |
| `amount` | `number` | see below | Number of years from `fromYear`. Ignored when `toYear` is set. |
| `pageSize` | `number` | — | Block size for a paged grid, e.g. `12`. When set, `fromYear`/`toYear`/`amount` describe the anchor only. |
| `page` | `number` | `0` | Which block, relative to the one containing `fromYear`. Needs `pageSize`. |

```ts
interface YearsListOptions {
  format?: MaybeRefOrGetter<YearInputFormat>;
  fromYear?: MaybeRefOrGetter<number>;
  toYear?: MaybeRefOrGetter<number>;
  amount?: MaybeRefOrGetter<number>;
  pageSize?: MaybeRefOrGetter<number>;
  page?: MaybeRefOrGetter<number>;
}

type YearInputFormat = `y${string}` | `Y${string}` | `R${string}` | `u${string}`;
```

### Which years are listed

- **`toYear` given** — `fromYear` to `toYear`, inclusive. Reversed bounds are swapped rather
  than producing an empty list.
- **`amount` given, no `toYear`** — `amount` years starting at `fromYear`.
- **Neither** — from `fromYear` up to ten years after the year of `today`, inclusive. With
  `fromYear` also left out, that is the current year and the ten that follow.
- **`pageSize` given** — a block of `pageSize` years, aligned to a multiple of `pageSize`.
  The block containing `fromYear` (default: the current year) is page `0`; `page: 1` is the
  next block, `page: -1` the previous.

A list longer than 1000 years is cut, with a warning in development.

```ts
useYearsList({ fromYear: 2020, toYear: 2025 });  // 2020 … 2025
useYearsList({ fromYear: 2020, amount: 3 });     // 2020, 2021, 2022
useYearsList({ fromYear: 2026, pageSize: 12 });  // 2016 … 2027
useYearsList({ fromYear: 2026, pageSize: 12, page: 1 }); // 2028 … 2039
```

## Returns

A `ComputedRef<YearListItem[]>`, in ascending order.

```ts
interface YearListItem {
  label: string;
  year: number;
  /** 1 January of that year: pass straight to `goToDate`. */
  date: Date;
  isCurrent: boolean;
  /** True when the whole year lies outside `minDate`/`maxDate`. */
  disabled: boolean;
}
```

`isCurrent` compares with the year of the calendar's `today`. `disabled` is `true` only when
the **whole** year is out of bounds.

## Example: a decade grid

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar, useYearsList } = useCalendar({ maxDate: '2035-12-31' });
const { currentMonthAndYear } = useMonthlyCalendar();

const page = ref(0);
const years = useYearsList({ pageSize: 12, page });
</script>

<template>
  <button @click="page--">‹</button>
  <button @click="page++">›</button>
  <button
    v-for="y in years"
    :key="y.year"
    :disabled="y.disabled"
    @click="currentMonthAndYear.year = y.year"
  >
    {{ y.label }}
  </button>
</template>
```

## See also

- [`useMonthsList`](/api/use-months-list)
- Live: [month and year picker](/examples/month-year-picker)
