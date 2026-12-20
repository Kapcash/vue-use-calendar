# Localization

Pass a [date-fns locale](https://date-fns.org/docs/I18n) and the calendar follows it: month
and weekday names, `gridLabel`, week numbering, and the default first day of the week.

```ts
import { fr } from 'date-fns/locale';
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar, useWeekdays } = useCalendar({ locale: fr });

const { gridLabel } = useMonthlyCalendar(); // "juin 2026"
const weekdays = useWeekdays('iii');        // lun., mar., mer., …
```

`locale` is reactive: pass a `ref` or a getter to switch language at runtime.

```ts
const locale = ref(enGB);
const { useMonthlyCalendar } = useCalendar({ locale });
```

Without a locale, date-fns's default (`en-US`) applies.

Live: [localization and RTL](/examples/localization).

## First day of the week

`firstDayOfWeek` is `0`–`6`, `0` being Sunday. Its default comes from the locale
(`enGB`, `fr` and most European locales start on Monday; `enUS` on Sunday), and falls back to
`0` without a locale.

```ts
useCalendar({ locale: enUS, firstDayOfWeek: 1 }); // US names, Monday first
```

It is reactive. The resolved value is on the calendar's return as `firstDayOfWeek`, so a
child component does not need it passed down separately.

It decides the order of `useWeekdays()`, the first column of each `Month.weeks` row, and what
`Home` / `End` mean on the keyboard.

## Week numbers

Week numbers (`MonthWeek.weekNumber`, `Week.weekNumber`) and the week-year follow the locale's
rules. ISO locales give ISO 8601 week numbers; `enUS`, or no locale, gives US numbering. See
[Weekly calendar: week numbering](/guide/weekly-calendar#week-numbering).

## Weekends

`day.isWeekend`, `WeekdayItem.isWeekend` and `data-weekend` follow `weekendDays`, a list of JS
day numbers (`0` = Sunday).

```ts
useCalendar({ weekendDays: [5, 6] }); // Friday and Saturday
```

By default it comes from the locale's own week information, via `Intl.Locale`, and falls back
to `[0, 6]` (Saturday and Sunday) where the runtime has none.

::: warning Firefox and SSR
`Intl.Locale` week information is not available in every runtime — Firefox lacks it — so the
default can differ between browsers, and between your server and a client. A server-rendered
app, or any app that must look the same everywhere, should pass `weekendDays` explicitly.
:::

## Weekday headers: `useWeekdays`

`useWeekdays(format?)` returns the seven weekday headers in order from `firstDayOfWeek`:

```ts
const weekdays = useWeekdays('iii');
// [{ label: 'Mon', abbr: 'Monday', dayOfWeek: 1, isWeekend: false }, …]
```

`format` is a date-fns weekday token, reactive:

| Format | English example |
|---|---|
| `'iiiii'` (default) | `M` |
| `'iiiiii'` | `Mo` |
| `'iii'` | `Mon` |
| `'iiii'` | `Monday` |
| `'i'` | `1` (ISO day number) |
| `'io'` | `1st` |
| `'ii'` | `01` |

`abbr` is always the full name. Put it on the header (`<th abbr="Monday">`, or `:abbr` on a
`role="columnheader"` element): a screen reader announcing a column as "M" is not usable.

## Month and year names

[`useMonthsList`](/api/use-months-list) and [`useYearsList`](/api/use-years-list) take a
date-fns month or year token as `format`, and format with the calendar's locale:

```ts
const months = useMonthsList({ format: 'LLLL' }); // stand-alone form: "juin", "Juni"
```

For languages that inflect month names, prefer the stand-alone `L…` tokens for a list of
months, and the formatting `M…` tokens inside a date.

## Right-to-left

The library has no layout, so right-to-left is mostly your CSS (`dir="rtl"` on the
container). One RTL concern is state rather than styling: which way the arrow keys move.

```ts
useCalendar({ locale: arSA, direction: 'rtl' });
```

With `direction: 'rtl'`, `←` and `→` swap, so the arrow points the way focus moves on screen.
Nothing else changes. `direction` is reactive and defaults to `'ltr'`.

## See also

- [`useWeekdays` reference](/api/use-weekdays)
- [`useCalendar` options](/api/use-calendar#options)
