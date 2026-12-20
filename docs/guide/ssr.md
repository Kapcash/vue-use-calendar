# SSR and the clock

The library never touches the DOM, `window` or an element ref, so it renders on the server
as-is — in Nuxt, in Vite SSR, or in any `renderToString` setup. Two options need attention
for the server's markup to match the client's.

## Inject `today`

`today` is the calendar's notion of the current date. It decides:

- which period the calendar opens on, when there is no `initialDate` or `minDate`;
- `day.isToday` and `data-today`;
- `goToToday()` and `focusToday()`;
- `isCurrent` in `useMonthsList` / `useYearsList`, and their default year.

By default it reads the system clock. On a server and a client that is two clocks: in
different timezones, or either side of midnight, they disagree about what day it is, the
markup differs and hydration fails. Pass the same value on both sides:

```ts
// Nuxt: computed once on the server, serialised to the client with the payload.
const now = useState('now', () => new Date().toISOString());

const { useMonthlyCalendar } = useCalendar({ today: () => now.value });
```

`today` accepts a `Date` or an ISO string, and is reactive. Only its calendar day matters.
Nothing in the library reads the clock except this option's default.

The same injection makes tests deterministic, and lets you preview the calendar as of
another day.

::: tip
Relative [presets](/guide/presets) and your own `minDate: new Date()` read the clock too.
Derive them from the same injected value.
:::

## Pass `weekendDays` explicitly

The default `weekendDays` comes from `Intl.Locale` week information, which not every runtime
provides (Firefox does not). A Node server and a Firefox client can disagree on which days are
weekend days, and therefore on `data-weekend`. Pass it:

```ts
useCalendar({ today: () => now.value, weekendDays: [0, 6] });
```

`firstDayOfWeek` needs no such care: its default comes from the date-fns locale, which is the
same on both sides.

## No `<ClientOnly>` needed

With `today` (and `weekendDays`) injected, the calendar renders the same markup on both
sides, so there is no reason to wrap it in `<ClientOnly>` or defer it to `onMounted`. The
server-rendered calendar is usable — and readable by crawlers and screen readers — before
hydration.

## Effect scopes

Call the composables inside `setup()`, as usual. They create watchers, which Vue disposes of
with the component. Called outside any effect scope, they warn in development.

## See also

- [`useCalendar` options](/api/use-calendar#options)
- [Localization: weekends](/guide/localization#weekends)
