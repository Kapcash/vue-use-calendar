# Changelog

## 1.0.0

The first stable release, and a rewrite of the day model since `0.0.2`. Upgrading? Follow
the [migration guide](https://kapcash.github.io/vue-use-calendar/guide/migration): it has the
full rename tables and a before/after for each change. This entry summarises them.

### Breaking

**Dependencies.** `date-fns` is a peer dependency, at v4 (it was a v2 dependency). Install it
alongside the library: its `Locale` type crosses the public API, so two copies in one tree
produce unreadable type errors. Vue must be `>=3.4`.

**The day object.** `ICalendarDate` is replaced by `CalendarDay`, a plain object whose reactive
flags live in one `state` object:

| 0.0.2 | 1.0 |
|---|---|
| `day.isSelected.value` | `day.state.selected` |
| `day.isBetween.value` | `day.state.inRange` |
| `day.isHovered.value` | `day.state.hovered` |
| `day.disabled.value` | `day.state.disabled` |
| `day.otherMonth`, `day._copied` | `day.isPadding` |
| `day.dayId` (`"2022-2-4"`) | `day.id` (`"2022-03-04"`) |
| `day.monthYearIndex` | `monthIdFromDate(day.date)` |

Day ids are now ISO dates; convert any you stored. `state` is typed read-only: change the
selection through the composable's functions.

**`factory` became `meta`.** Instead of returning an extended copy of the day, `meta(date)`
returns your data, which lands on `day.meta`. The type parameter of `useCalendar` is now that
data's type.

**Options.** `startOn` is renamed `initialDate`. `infinite` is deprecated and does nothing:
navigation is bounded by `minDate`/`maxDate` only, and an absent bound means unbounded. It is
still accepted so old code compiles, and will be removed in 2.0.

**What the composables return.**

| 0.0.2 | 1.0 |
|---|---|
| `listeners.selectSingle` / `selectRange` / `selectMultiple` / `resetHover` | flat on the return, same names |
| `listeners.hoverMultiple` | `hoverRange` |
| `nextMonth` / `prevMonth`, `nextWeek` / `prevWeek` | `next` / `prev` |
| `nextMonthEnabled` / `prevMonthEnabled`, `nextWeekEnabled` / `prevWeekEnabled` | `nextEnabled` / `prevEnabled` |
| monthly `days` | `gridDays` |
| `selectedDates`: reactive `Date[]` | `selectedDates`: `ComputedRef<CalendarDay[]>`, sorted by date |
| `months` / `weeks`: reactive arrays | `ComputedRef` |
| `Month.index`, `Week.index` | `Month.id`, `Week.id` |
| `Week.month` | `Week.startMonth` |
| `currentWeekIndex` | removed: `currentWeek.value.id`, or `currentWeekAndYear` |
| `useWeekdays()`: `string[]` | `ComputedRef<WeekdayItem[]>` |

On the monthly calendar, **`days` still exists with a new meaning**: it is the month's own
days, without padding. Code that reads `days` keeps compiling and silently loses its padding.
Rename it to `gridDays` first.

**Exports.** `ICalendarDate` → `CalendarDay`, `MontlyOptions` → `MonthlyOptions`,
`dateToMonthYear` → `monthIdFromDate` / `monthIdFromYearMonth`, `yearFromMonthYear` →
`yearFromMonthId`, `monthFromMonthYear` → `monthFromMonthId`. `Listeners`, `Selectors`,
`Computeds`, `WrappedDays`, `WeekdaysComposable` and `NormalizedCalendarOptions` are no longer
exported. The package has an `exports` map and is `"type": "module"`: import from
`'vue-use-calendar'`, not from `dist/`.

**Behaviour you get without changing a line.**

- Disabled days cannot be selected. 0.0.2 selected whatever was clicked; 1.0 refuses the
  gesture and reports why through `onReject` / `lastRejection`.
- A range cannot cross a blocked day. Opt out with `allowNonContiguousRanges: true`.
- Without `initialDate`, the calendar opens on today, moved into `minDate`/`maxDate` when it
  falls outside them. 0.0.2 opened on `minDate` whenever one was set.
- Navigation stops at `minDate` / `maxDate`; an infinite 0.0.2 calendar went past them.
- A weekly calendar navigates freely. In 0.0.2 it defaulted to `infinite: false` and, without
  `maxDate`, was stuck on its first week.
- With a `locale` and no `firstDayOfWeek`, the week starts on the locale's day rather than
  Sunday. Pass `firstDayOfWeek: 0` to keep Sunday.
- `isWeekend` follows the locale (or the new `weekendDays` option), defaulting to Saturday
  and Sunday.
- Week numbers follow the locale, and a week belongs to its week-year.

### Fixed

- **Date strings are parsed as ISO local days.** `"2022-05-12"` went through `new Date()`, which
  reads it as UTC midnight: the previous day west of Greenwich. An unparseable string now
  throws, naming the option, instead of becoming `Invalid Date`.
- **`isWeekend` flagged only Sundays.**
- **Week numbering ignored the locale**, so an ISO-locale calendar disagreed with itself at a
  year boundary.
- **A far `maxDate` built every month up front.** A `maxDate` centuries away generated every
  month in between at construction. The calendar now builds what is on screen and generates
  the rest lazily, in a bounded cache.

### Added

- **Selection modes.** `mode: 'single' | 'range' | 'multiple'` on each calendar, with
  `select(day)` and `dayHandlers(day)` — a handler map to bind with `v-on`, hover preview
  included in range mode.
- **Programmatic selection and `v-model`.** `selectDate`, `toggleDate`, `clearSelection`, and a
  two-way `modelValue`. `onSelect` reports every committed change.
- **Constraints.** `minRange`, `maxRange`, `minSelections`, `maxSelections`,
  `preventDeselect` and `readonly`. Every refusal has a reason, via `onReject` and
  `lastRejection`.
- **`unavailable`**, separate from `disabled`: a booked night is in range but not selectable,
  and stays reachable by keyboard with `aria-disabled`. Every day carries
  `state.disabledReason`, and `disabled` / `unavailable` accept a predicate as well as a list.
- **Reactive options.** Every `useCalendar` option except `meta` accepts a ref or a getter and
  is applied in place.
- **Accessibility.** `dayAttrs(day)` gives data attributes for styling plus `aria-selected`,
  `aria-disabled` and a roving `tabindex`; `gridLabel` names the visible period; one
  `onKeydown` implements the APG grid keyboard model (arrows, `Home`/`End`,
  `PageUp`/`PageDown`, `Shift+PageUp`/`PageDown`, `Enter`/`Space`), with `moveFocus`,
  `focusToday`, `selectFocused` and `focusedDayId` for custom bindings, and `direction: 'rtl'`.
- **Layout.** `Month.weeks` gives the grid's rows with their week numbers; `fixedWeeks` pins
  the grid to six rows; `visibleMonths` / `monthsPerStep` and `visibleWeeks` / `weeksPerStep`
  show several periods at once.
- **Navigation.** `goToDate(date)` and `goToToday()`, clamped to the bounds;
  `currentWeekAndYear`, writable like `currentMonthAndYear`.
- **Pickers.** `useMonthsList` and `useYearsList`, whose items carry a `Date`, `isCurrent` and
  `disabled`; `useYearsList` pages with `pageSize` / `page` for a decade grid. `useWeekdays`
  gives the full name as `abbr`, for `<th abbr>`.
- **Presets.** `presets` and `applyPreset` for named shortcuts such as "Next 7 days".
- **`today`**, an injectable clock, so server and client agree on the current day.
- **`weekendDays`**, and `firstDayOfWeek` / `mode` readable on the return.
- **Id helpers.** `dayIdFromDate`, `monthIdFromDate`, `monthIdFromYearMonth`,
  `yearFromMonthId`, `monthFromMonthId`, `weekIdFromDate`, `weekIdFromYearWeek`,
  `yearFromWeekId`, `weekFromWeekId`.

## 0.0.2

Fixed the next and previous month with `firstDayOfWeek: 1`.

## 0.0.1-beta.0

First published version.
