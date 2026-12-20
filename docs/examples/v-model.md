<script setup>
import Demo from '../components/v-model/Demo.vue';
</script>

# Form with v-model

The selection lives in your own `ref`. Clicking a day writes to it; writing to it, even with
`push`, updates the calendar.

<Demo />

## Source

<<< @/components/v-model/Calendar.vue

## What to notice

- `modelValue` takes a **writable** `Ref<Date[]>`. A getter-only `computed()` is a type error,
  because the library has to write to it. Use `computed({ get, set })` to adapt another shape.
- The ref is watched deeply, so `dates.push(...)` syncs without reassigning the array.
- A value written to the ref goes through the same validation as a click: a disabled date
  pushed into the array is dropped.
- A non-empty `modelValue` at creation wins over `preSelection`. An empty one receives the
  `preSelection`. See [two-way binding](/guide/v-model).
- To wrap the calendar in your own component with `v-model`, pass `defineModel<Date[]>()`
  straight to `modelValue`.
