# useMonthsList

The twelve months of a year as items, for a month picker. Returned by
[`useCalendar()`](/api/use-calendar).

```ts
useMonthsList(options?: MonthsListOptions): ComputedRef<MonthListItem[]>;
```

## Options

| Option | Type | Default | Reactive | Description |
|---|---|---|---|---|
| `format` | `MonthInputFormat` | `'MMMM'` | yes | A date-fns month token for `label`. |
| `year` | `number` | the year of `today` | yes | The year the months belong to. Decides `date`, `isCurrent` and `disabled`. |

```ts
interface MonthsListOptions {
  format?: MaybeRefOrGetter<MonthInputFormat>;
  year?: MaybeRefOrGetter<number>;
}

type MonthInputFormat =
  | 'M' | 'Mo' | 'MM' | 'MMM' | 'MMMM' | 'MMMMM'
  | 'Lo' | 'LL' | 'LLL' | 'LLLL' | 'LLLLL';
```

`year` defaults to the year of the calendar's `today`, not the year on screen. For a picker
that follows navigation, pass it as a getter: `year: () => currentMonthAndYear.year`.

For languages that inflect month names, the stand-alone `L…` tokens give the form used on its
own (`'LLLL'`), the `M…` tokens the form used inside a date.

## Returns

A `ComputedRef<MonthListItem[]>` of twelve items, January first.

```ts
interface MonthListItem {
  label: string;
  /** 0-11 */
  month: number;
  year: number;
  /** First of the month: pass straight to `goToDate`. */
  date: Date;
  /** True when this is the month the calendar considers today to be in. */
  isCurrent: boolean;
  /** True when the whole month lies outside `minDate`/`maxDate`. */
  disabled: boolean;
}
```

`disabled` is `true` only when the **whole** month is out of bounds; a partly available month
stays enabled, so the user can reach its available days.

## Example

```vue
<script setup lang="ts">
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar, useMonthsList } = useCalendar({ minDate: '2026-03-15' });
const { goToDate, currentMonthAndYear } = useMonthlyCalendar();
const months = useMonthsList({ format: 'MMM', year: () => currentMonthAndYear.year });
</script>

<template>
  <button
    v-for="m in months"
    :key="m.month"
    :disabled="m.disabled"
    :aria-current="m.month === currentMonthAndYear.month ? 'date' : undefined"
    @click="goToDate(m.date)"
  >
    {{ m.label }}
  </button>
</template>
```

## See also

- [`useYearsList`](/api/use-years-list)
- Live: [month and year picker](/examples/month-year-picker)
