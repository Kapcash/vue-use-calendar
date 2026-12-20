# AGENTS.md — vue-use-calendar

## Project Overview

**vue-use-calendar** is a Vue 3 composable library for calendar and date-picker state. It is
renderless: it owns all date logic and selection state, and leaves rendering to the consumer.

**Goals:** headless, SSR-safe, fully typed, small. Consumers extend a day through `meta`, never
by subclassing.

**Non-goals:** no DOM access, no `window`, no element refs, no components, no styling. Grid
roles, the live region and moving real DOM focus belong to the consumer; the library only
tells it which day id should be focused and exposes per-day attributes (`dayAttrs`).

- **Peer dependencies:** Vue 3 (`>=3.4`) and `date-fns` v4 — `date-fns` is a *peer*, because its
  `Locale` type crosses the public API and a duplicate copy breaks type identity.
- **Language:** TypeScript, strict
- **Build:** tsup → ESM + CJS + `.d.ts`. Under `"type": "module"` the outputs are
  `index.js` (ESM) and `index.cjs` (CJS); the `exports` map in `package.json` must match.
- **Tests:** Vitest
- **Lint:** ESLint 9 **flat config** (`eslint.config.js`). It also enforces code style: run
  `yarn lint:fix` before finishing.

`package.json` still reads `0.0.2`; the bump to `1.0.0` is its own commit. Once released, the
API is stable and breaking it needs a major.

## Repository Structure

```
lib/                        # Published source
  index.ts                  # Public entry point — an EXPLICIT export list, not `export *`
  use-calendar.ts           # useCalendar() + normalizeGlobalParameters()
  types.ts                  # Every shared type
  core/
    calendar-day.ts         # createCalendarDay<T>(), generateConsecutiveDays<T>(), availabilityOf()
    selection.ts            # createSelectionState<T>() — selection, hover, range, rejections
    navigation.ts           # createNavigation<TId, TPeriod>({ … }) — lazy cache + LRU eviction
    period-calendar.ts      # createPeriodCalendar() — everything monthly and weekly share
    keyboard-navigation.ts  # createKeyboardNavigation() — the APG grid model
    day-attrs.ts            # buildDayAttributes(), resolveTabbableDay()
  composables/
    use-monthly-calendar.ts
    use-weekly-calendar.ts
    use-weekdays.ts         # returns WeekdayItem[]
    use-months-list.ts      # returns MonthListItem[]
    use-years-list.ts       # returns YearListItem[]
  utils/
    date.ts                 # ID conversions, dayAvailability(), parsing, validation
    date-lib.ts             # THE ONLY MODULE THAT MAY IMPORT date-fns
    month.ts                # generateMonth<T>(), week rows, fixedWeeks padding
    week.ts                 # generateWeek<T>() + week-id arithmetic
    validate.ts             # normalizeInt(), warnDev(), warnCorrected() — dev-only warnings

tests/                      # Vitest specs, monthly and weekly
example/                    # Vue 3 + Vite demo: a local playground and type-check target
docs/                       # VitePress site, deployed to GitHub Pages from main
  .vitepress/               # config, theme, playground.ts (Vue Playground links)
  guide/ api/ examples/     # the pages
  components/<example>/     # Calendar.vue (shown verbatim, standalone) + Demo.vue (controls)
reports/                    # The 1.0 release plan and audit. GITIGNORED — local only.
```

The VitePress site in `docs/` is the canonical documentation; `README.md` is a short pitch
that links into it. Each example's `Calendar.vue` is rendered live, shown verbatim on its page
and encoded into an "Open in Playground" link, so it must stay standalone: props with
defaults, its own scoped styles, imports only from `vue`, `vue-use-calendar` and `date-fns`.

## Key Commands

| Task | Command |
|---|---|
| Tests (watch) | `yarn test` |
| Tests (once) | `yarn test:run` |
| Tests in three timezones | `yarn test:tz` |
| Lint (style included) | `yarn lint` / `yarn lint:fix` |
| Type-check the library | `yarn typecheck` |
| Type-check the demo | `yarn typecheck:example` |
| Type-check the docs examples | `yarn typecheck:docs` |
| Build the library | `yarn build` |
| Run the demo | `yarn dev:example` |
| Run / build the docs | `yarn docs:dev` / `yarn docs:build` |

CI runs all of these on Node 18/20/22, plus the three-timezone matrix. Publishing is gated on
a `v*` tag whose version matches `package.json`.

## Architecture

### Entry point

`useCalendar<T>(options)` takes **one** generic — the `meta` type. It normalises the global
options into an object of **getters**, so a `ref` or getter passed in stays reactive, and
returns `useMonthlyCalendar`, `useWeeklyCalendar`, `useWeekdays`, `useMonthsList` and
`useYearsList`. Each monthly/weekly composable keeps its **own** selection state (D4-2,
pinned by `tests/sub-composable-independence.spec.ts`).

`mode` is **not** a global option. It belongs to `MonthlyOptions` / `WeeklyOptions`, along with
the rest of `SelectionOptions`.

### CalendarDay

A plain object, not a class. Consumers attach data through `meta: (date) => T`, never by
subclassing.

```ts
interface CalendarDay<T> {
  date: Date;
  id: string;              // "YYYY-MM-DD" — sorts chronologically
  state: CalendarDayState; // shallowReactive, shared across periods
  isPadding: boolean;
  meta: T;
  isToday: boolean;
  isWeekend: boolean;
  dayOfWeek: number;
}
```

`CalendarDayState` has seven boolean flags plus a reason: `selected`, `hovered`, `inRange`, `disabled`,
`unavailable`, `isRangeStart`, `isRangeEnd`, `disabledReason`.

### disabled vs unavailable

Two different ideas, deliberately separate:

- **`disabled`** — out of bounds (`before-min`, `after-max`, or listed in `disabled`). Not
  selectable, **skipped** by keyboard navigation.
- **`unavailable`** — in range but not selectable. **Focusable**, carries `aria-disabled`, and
  reports why. This is what a booked night is.

### Shared state registry

`createSelectionState()` owns `stateMap: shallowReactive(Map<string, CalendarDayState>)` and
exposes `getOrCreateState(id, availability)` as a `StateProvider`. With `fullWeeks: true` one
calendar day appears in two months and both copies share one state object. Always go through
the provider; never build standalone state for a day that may appear twice.

The map is bounded: `pruneStates()` drops entries for evicted periods unless they are
selected, hovered or focused.

### Selection

- `selectedIds` / `hoveredIds` are `reactive(Set<string>)`.
- `inRangeIds` compares `"YYYY-MM-DD"` ids **lexicographically** over the `stateMap` keys —
  never array indices, which break with padding duplicates.
- A `watchEffect({ flush: 'sync' })` applies only the delta between the previous and next
  `inRangeIds`. There is no full-map sync; `syncAllStates()` does not exist.
- `batchStateInserts()` defers that effect while a period is being generated.
- Public surface: `select(day)` (dispatches on mode at runtime), `dayHandlers(day)` (a DOM
  handler map; hover handlers only in `range` mode), the individual gestures flat on the return, `lastRejection` and `onReject`.
  **There is no `listeners` object and no `ModeHandlers` type** — both were removed in 1.0.

### Navigation

`createNavigation<TId, TPeriod>()` is a generic lazy cache: `shallowReactive(Map)`, periods
built on demand, LRU eviction keyed on distance from the current period, with a `canEvict`
predicate pinning periods that hold a selection. `onCacheShrink` lets the
composable prune day state after eviction; the focused day's state survives the prune.

Pre-generation of a bounded range happens **only if the range fits in the cache**. A
`maxDate` centuries away must not build every month in between.

`MonthId = year * 12 + month`. `WeekId = weekYear * 100 + weekNumber` (`WEEK_ID_RADIX`).

### Keyboard

`createKeyboardNavigation()` implements the ARIA grid pattern: arrows, `Home`/`End`,
`PageUp`/`PageDown`, `Shift+PageUp`/`PageDown`, `Enter`/`Space`, behind one `onKeydown`.

Two invariants worth preserving:
- The disabled-skip steps by **the direction of travel**, not one day, so `↑`/`↓` keep their
  weekday column.
- Focus is assigned **only** when the move succeeded, and always lands inside the rendered
  window — a move into another period navigates there first.

## Conventions

Detailed rules live in `.claude/rules/` — plain Markdown, read them whatever your tool:

- [`code-style.md`](.claude/rules/code-style.md) — what lint enforces, and the style rules it
  cannot (comments, import order).
- [`vue-composables.md`](.claude/rules/vue-composables.md) — how composables are written here.
- [`testing.md`](.claude/rules/testing.md) — how specs are written, and what "done" means.

The structural ones, in short:

- All date work goes through `lib/utils/date-lib.ts`, the only module under `lib/` that may
  import `date-fns` (lint enforces it).
- Date inputs accept `Date` or an ISO string; normalisation happens once, in
  `normalizeGlobalParameters`.
- New public types go in `lib/types.ts` **and** in the explicit export list in `lib/index.ts`.
  `tests/public-api.spec.ts` will fail if the runtime surface drifts.

## Agent rules

- **Never make a public API decision alone.** A public name, a default, a new option, a removed
  one, or anything breaking: present the options with a recommendation and wait for the
  maintainer. Internal helpers that are not exported from `lib/index.ts` are yours to shape,
  within `.claude/rules/code-style.md`.
- **Settled decisions are listed at the end of this file.** Do not reopen them. Anything not
  listed there is open: ask.
- **Stay in scope.** Do not restyle, rename or "tidy" code you are not otherwise changing.
  A style clean-up is its own commit, and only when asked.
- **A public change touches three places:** `lib/types.ts`, the export list in `lib/index.ts`
  (when exported), and its pages under `docs/` (API reference, and the guide that covers it).
- **Do not trust this file over the code.** If they disagree, the code wins: say so and fix
  the doc in the same change.
- `reports/` is gitignored and local to the maintainer's machine. Never cite it in anything
  that ships (code comments, README, CHANGELOG, commit messages meant for users).

## Testing

- Vitest, `describe`/`it`/`expect`. Freeze time with `vi.setSystemTime()`.
- Wrap composables in `effectScope().run()` — they warn outside one, by design.
- Specs are named after the finding they cover where one exists (`S9-04 — …`), which makes the
  audit traceable.
- The suite must pass in all three timezones: `yarn test:tz`.

## Pitfalls

- **`infinite` is deprecated and does nothing.** It is still accepted on `MonthlyOptions` /
  `WeeklyOptions` for compatibility. Navigation bounds come only from `minDate`/`maxDate`; an
  absent bound means unbounded. Do not wire it back up.
- **`days` vs `gridDays`.** `days` is the period's own days; `gridDays` includes padding. They
  swapped names in 1.0, so old code compiles and means something different.
- **Range state is computed by string comparison**, not indices.
- **`stateMap` must stay `shallowReactive`** — that is what makes `inRangeIds` react to periods
  added by navigation.
- **`currentMonthAndYear` / `currentWeekAndYear` are getter/setter objects** backed by
  `nav.currentPeriodId`. Do not add watchers on top of them.
- **The demo and the docs must import `vue-use-calendar`**, aliased in
  `example/vite.config.js` and `docs/.vitepress/config.mts`. Deep imports into `lib/` are how
  a missing export went unnoticed for a whole release.
- **A sub-composable option is read once.** `mode`, `fullWeeks`, `visibleMonths` and the
  selection options are plain values; only `useCalendar`'s options are reactive. A docs demo
  that changes one remounts its calendar with `:key`.
- **Never weaken a test to make a change pass.** If one fails, that is information.

## Decisions settled during the 1.0 release

These were answered by the maintainer and should not be re-litigated:

- Publish `1.0.0` **after** the renames, so the first release has one coherent API.
- Accessibility is exposed as **data attributes** on the day (`dayAttrs`), not prop getters;
  the consumer writes the grid roles and the live region.
- Everything in the plan ships in `1.0.0` rather than being split across releases.
- `date-fns` is a **peer** dependency.
- Tests run in three timezones: UTC, one negative offset, one positive.
- The period cache is pre-generated only when the range fits; evicted day state is pruned.
- The VitePress docs are canonical and replace the demo on GitHub Pages; `README.md` links
  into them. Live examples show their source and open in the Vue Playground. The API
  reference is hand-written.
- `reports/` stays gitignored — the audit is internal.
- A bare function passed as `disabled`/`unavailable` is classified by probing it once with an
  arbitrary date; a predicate must return a real `boolean` (documented, warned about in dev).
- `weekendDays` defaults from `Intl.Locale` week info, falling back to `[0, 6]`; SSR apps should
  pass it explicitly, since Firefox lacks week info.
- `selectDate()` sets and is idempotent; `toggleDate()` keeps the click-like behaviour, and the
  keyboard's `selectFocused()` uses it.
- An over-long `preSelection` keeps the **first N** in the order written, after dropping
  disabled dates.
- `meta` is a `computed` per day id, held in a registry keyed on the normalised options, so
  every copy of a day sees the same value.
- The clock is injectable: `today?: MaybeRefOrGetter<DateInput>`. Nothing under `lib/` reads
  `new Date()` except that option's default.
- `modelValue` is watched `deep`, so an in-place `push` syncs. A non-empty `modelValue` at
  construction wins over `preSelection`; an empty one defers to it and receives it.
- `startOn` became `initialDate`, not `initialMonth` as first agreed: the option is global and
  also seeds the weekly view. The full rename table is in `CHANGELOG.md` and `docs/guide/migration.md`.
- `initialDate` defaults to `today` clamped into `minDate`/`maxDate`, not to `minDate`. Only an
  explicit `initialDate` moves the view after construction.
- `CalendarDayState` is `readonly` in the public type; the library writes through the internal
  `WritableDayState`.
- The orphaned `SelectionHandlers` / `Single…` / `Range…` / `MultipleSelectionHandlers` types
  were removed before 1.0.
- `selectDate`, `toggleDate`, `goToDate` and `preSelection` take `Date` only in 1.0. Widening
  them to `DateInput` is non-breaking and can come later.
- The migration guide and changelog start from `0.0.2`, the only version published before 1.0.
