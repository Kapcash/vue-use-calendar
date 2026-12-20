# Presets

Presets are named shortcuts — "This weekend", "Next 7 days", "This month" — that replace the
selection in one step.

```ts
import { addDays, nextSaturday, nextSunday, startOfMonth, endOfMonth } from 'date-fns';
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar } = useCalendar();

const { presets, applyPreset } = useMonthlyCalendar({
  mode: 'range',
  presets: [
    { label: 'This weekend', value: () => [nextSaturday(new Date()), nextSunday(new Date())] },
    { label: 'Next 7 days', value: () => [new Date(), addDays(new Date(), 6)] },
    { label: 'This month', value: () => [startOfMonth(new Date()), endOfMonth(new Date())] },
  ],
});
```

```vue
<button v-for="p in presets" :key="p.label" @click="applyPreset(p)">
  {{ p.label }}
</button>
```

## `SelectionPreset`

```ts
interface SelectionPreset {
  label: string;
  value: Date[] | (() => Date[]);
}
```

`value` is either the dates themselves or a function returning them. **Use the function form
for anything relative to today**: it is called when the preset is applied, not when it is
declared, so a page left open overnight still means "the next 7 days" from now.

For a calendar with an [injected `today`](/guide/ssr), compute relative presets from that same
value rather than `new Date()`, so presets agree with `isToday`.

## Applying a preset

`applyPreset` takes the preset object or its label:

```ts
applyPreset(presets[1]);
applyPreset('Next 7 days');
```

An unknown label is ignored. `presets` on the return is the array you passed, as given — it
is not reactive.

You do not have to declare presets on the calendar to use `applyPreset`: passing any
`SelectionPreset` object works.

## What a preset can select

A preset replaces the selection wholesale, the same way a [`modelValue`](/guide/v-model)
write does:

- Dates that are `disabled` or `unavailable` are dropped. A preset cannot select a blocked
  day.
- Duplicates are removed.
- The list is cut to what the mode can hold — 1 in `single`, 2 in `range` (the two
  endpoints), `maxSelections` in `multiple` — keeping the first dates.

So a range preset gives its two endpoints, and the days between are decorated `inRange`.

On a `readonly` calendar, `applyPreset` does nothing.

A preset is not a click, so it is not refused and reports no rejection. `minRange`,
`maxRange` and the contiguity check of range mode do not apply to it: write presets that
respect your own constraints.

## See also

- [Selection modes](/guide/selection-modes)
- [Constraints and rejections](/guide/constraints)
- Live: [date range](/examples/date-range)
