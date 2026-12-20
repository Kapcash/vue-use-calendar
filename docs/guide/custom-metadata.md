# Custom metadata

Real calendars show more than a number per day: a price, a booking count, a holiday name. The
`meta` option attaches your own data to every day, typed.

```ts
import { useCalendar } from 'vue-use-calendar';

interface Price {
  amount: number;
  currency: string;
}

const { useMonthlyCalendar } = useCalendar({
  meta: (date): Price => ({ amount: priceFor(date), currency: 'EUR' }),
});

const { currentMonth } = useMonthlyCalendar();
currentMonth.value.days[0].meta.amount; // number
```

```vue
<button v-for="day in week.days" :key="day.id" v-bind="dayAttrs(day)">
  <span>{{ day.date.getDate() }}</span>
  <small>{{ day.meta.amount }} €</small>
</button>
```

Live: [price calendar](/examples/price-calendar), [booking calendar](/examples/booking-calendar).

## The generic `T`

`useCalendar<T>()` takes one type parameter: the type of `meta`. It is inferred from the
return type of your `meta` function, or you can pass it explicitly:

```ts
const { useMonthlyCalendar } = useCalendar<Price>({
  meta: (date) => ({ amount: priceFor(date), currency: 'EUR' }),
});
```

`T` then flows through everything: `CalendarDay<T>`, `Month<T>`, `Week<T>`, `selectedDates`,
the `onSelect` callback, and the composable return types (`MonthlyCalendarComposable<T>`).
Without `meta`, `T` is `unknown` and `day.meta` is `undefined`.

Days are never subclassed; `meta` is the one extension point.

## When `meta` runs

`meta` is evaluated lazily, the first time a day's `meta` is read, and cached per day id as a
`computed`. Two consequences:

- **One value per day.** With padding, the same calendar day can appear in two months, and a
  monthly and a weekly calendar from the same `useCalendar()` can both show it. Every copy
  reads the same cached value.
- **It is reactive.** Reactive state read inside `meta` is tracked. When it changes, the
  affected days recompute; nothing else does.

```ts
import { ref } from 'vue';
import { useCalendar, dayIdFromDate } from 'vue-use-calendar';

const prices = ref<Record<string, number>>({});

const { useMonthlyCalendar } = useCalendar({
  meta: (date) => ({ price: prices.value[dayIdFromDate(date)] ?? null }),
});

// Later, after a fetch: every rendered day updates.
prices.value = await fetchPrices();
```

Keep `meta` cheap and free of side effects: it runs once per day per change of what it reads.
Fetch data elsewhere and look it up in `meta`, as above, rather than fetching inside it.

The `meta` function itself is not a reactive option: pass one function when calling
`useCalendar()`.

## `meta` and availability

`meta` is for your display data. To make days unselectable, use `disabled` or `unavailable`
— they feed the keyboard, `dayAttrs`, rejections and range contiguity, which `meta` does not.
Both can read the same source:

```ts
const booked = ref(new Set<string>());

useCalendar({
  unavailable: (date) => booked.value.has(dayIdFromDate(date)),
  meta: (date) => ({ guests: bookings.value[dayIdFromDate(date)] ?? [] }),
});
```

## See also

- [Core concepts: CalendarDay](/guide/core-concepts#calendarday)
- [`CalendarDay` reference](/api/calendar-day)
