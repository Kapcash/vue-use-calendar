# useWeekdays

The seven weekday headers, ordered from the calendar's `firstDayOfWeek`, formatted with its
locale. Returned by [`useCalendar()`](/api/use-calendar).

```ts
useWeekdays(format?: MaybeRefOrGetter<WeekdayInputFormat>): ComputedRef<WeekdayItem[]>;
```

## Parameters

| Parameter | Type | Default | Reactive | Description |
|---|---|---|---|---|
| `format` | `WeekdayInputFormat` | `'iiiii'` | yes | A date-fns weekday token for `label`. |

```ts
type WeekdayInputFormat = 'i' | 'io' | 'ii' | 'iii' | 'iiii' | 'iiiii' | 'iiiiii';
```

| Format | English |
|---|---|
| `'iiiii'` | `M` |
| `'iiiiii'` | `Mo` |
| `'iii'` | `Mon` |
| `'iiii'` | `Monday` |
| `'i'` / `'io'` / `'ii'` | `1` / `1st` / `01` (ISO day number) |

## Returns

A `ComputedRef<WeekdayItem[]>` of seven items. It updates when `format`, `locale`,
`firstDayOfWeek` or `weekendDays` change.

```ts
interface WeekdayItem {
  /** The formatted name, in the requested format. */
  label: string;
  /** The full weekday name, for `<th abbr="...">`. */
  abbr: string;
  /** 0 = Sunday … 6 = Saturday */
  dayOfWeek: number;
  isWeekend: boolean;
}
```

| Field | Description |
|---|---|
| `label` | The name in `format`. |
| `abbr` | Always the full name (`'iiii'`). Put it on the header's `abbr`: a screen reader announcing a column as "M" is not usable. |
| `dayOfWeek` | JS day number. Use it as the `:key`. |
| `isWeekend` | Whether the day is in `weekendDays`. |

## Example

```ts
const { useWeekdays } = useCalendar({ firstDayOfWeek: 1 });
const weekdays = useWeekdays('iii');
// [{ label: 'Mon', abbr: 'Monday', dayOfWeek: 1, isWeekend: false }, …,
//  { label: 'Sun', abbr: 'Sunday', dayOfWeek: 0, isWeekend: true }]
```

```vue
<div role="row">
  <span
    v-for="wd in weekdays"
    :key="wd.dayOfWeek"
    role="columnheader"
    :abbr="wd.abbr"
    :class="{ weekend: wd.isWeekend }"
  >
    {{ wd.label }}
  </span>
</div>
```

## See also

- [Localization](/guide/localization#weekday-headers-useweekdays)
- [Accessibility](/guide/accessibility#what-you-own)
