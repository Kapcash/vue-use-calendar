# Two-way binding (v-model)

Pass a writable `Ref<Date[]>` as `modelValue` and the calendar's selection stays in sync with
it, in both directions: clicking updates the ref, writing to the ref updates the calendar.

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { useCalendar } from 'vue-use-calendar';

const dates = ref<Date[]>([]);

const { useMonthlyCalendar } = useCalendar();
const { currentMonth, dayAttrs, dayHandlers } = useMonthlyCalendar({
  mode: 'multiple',
  modelValue: dates,
});

function reset() {
  dates.value = [];
}
</script>
```

Live: [form with v-model](/examples/v-model).

## In a component with `defineModel`

`defineModel()` returns a writable ref, so it can be passed straight through. This is the
usual way to build a date-picker component that works with `v-model`:

```vue
<!-- DatePicker.vue -->
<script setup lang="ts">
import { useCalendar } from 'vue-use-calendar';

const model = defineModel<Date[]>({ default: () => [] });

const { useMonthlyCalendar } = useCalendar();
const calendar = useMonthlyCalendar({ mode: 'range', modelValue: model });
</script>
```

```vue
<DatePicker v-model="stay" />
```

## Writable only

The library writes to the ref, so it must be writable: a `ref()`, a `defineModel()` ref, or a
`computed({ get, set })`. A getter-only `computed()` is a type error, and at runtime it is
ignored with a warning in development.

To bind a single `Date` rather than an array, adapt it with a writable computed:

```ts
import { computed } from 'vue';

const date = defineModel<Date | null>({ default: null });

const asArray = computed({
  get: () => (date.value ? [date.value] : []),
  set: (dates) => { date.value = dates[0] ?? null; },
});

const calendar = useMonthlyCalendar({ mode: 'single', modelValue: asArray });
```

## How the sync behaves

- **Order.** The calendar writes the selection in chronological order. In range mode the ref
  holds zero, one or two dates: the endpoints, not every day between.
- **Validation.** A value written to the ref goes through the same filter as a
  [preset](/guide/presets#what-a-preset-can-select): blocked dates are dropped and the list is
  cut to what the mode can hold. If anything was dropped, the ref is rewritten with what the
  calendar actually holds, so the two never disagree.
- **In-place changes.** The ref is watched deeply, so `dates.value.push(date)` is honoured as
  well as reassignment.
- **No feedback loop.** The calendar writes only when the selection actually changed, and
  compares by calendar day, so a time of day in your dates survives a round trip.
- **Navigation.** Writing a date does not navigate. Call `goToDate()` if the new selection
  should come into view.

## With `preSelection`

At creation, a non-empty `modelValue` wins over the global `preSelection`. An empty
`modelValue` defers to it, and is immediately written with the pre-selected dates.

## `onSelect`

`onSelect` fires on user-driven changes and on writes to the ref that change the selection.
It does not fire for the initial sync at creation.

## See also

- [Selection modes](/guide/selection-modes)
- [`WritableModelValue` type](/api/types#selection)
