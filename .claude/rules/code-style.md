---
paths:
  - "lib/**"
  - "tests/**"
  - "example/**"
---

# Code style

These are the maintainer's rules. Much of the current `lib/` was written by unsupervised agents
and does **not** follow them yet — see "Drift" below. Follow the rules in every line you add or
edit; leave untouched code alone.

## Rules

### 1. Terse comments

Comment only a *why* that the code cannot say, in one or two lines. No section banners, no
multi-paragraph essays, no history ("this used to…", "the audit found…"). An exported function
gets a one-line JSDoc when its name does not say everything.

```ts
// Good
/** Run `fn` as one atomic selection change. Nested calls join the outermost commit. */
function commit<R>(fn: () => R): R {

// Bad — banner, and a paragraph narrating the design
// ── Atomic commits ───────────────────────────────────────────────
// A handler mutates the id set and the per-day `state` in several steps. Observers running
// at `flush: 'sync'` would otherwise see every intermediate — an empty selection between the
// clear and the add, ...
```

### 2. `function` declarations

Named functions are `function` declarations. Arrow functions are for inline callbacks and
one-line getters only.

```ts
// Good
function writeBack() {
  const next = selectedDates.value.map(d => d.date);
  if (!sameDays(next, model.value)) { model.value = next; }
}
const minId = () => toValue(rawMinId);          // one-line getter: fine
days.filter(day => !day.isPadding);             // inline callback: fine

// Bad — a multi-line named arrow
const writeBack = () => {
  ...
};
```

### 3. An options object, not a long argument list

More than three parameters, or an optional one followed by a required one, means a single
options object (destructured in the signature, defaults there). Never call a function with
placeholder `undefined` arguments.

```ts
// Good — lib/core/navigation.ts
export function createNavigation<TId extends number, TPeriod>({
  startId,
  generatePeriod,
  maxCacheSize = 13,
  ...
}: NavigationOptions<TId, TPeriod>) {

// Bad — four positional parameters, two of them option bags
createSelectionState<T>(options.preSelection, mode, { minRange, ... }, options);
```

### 4. Single quotes

Everywhere, imports included. Template literals only when interpolating.

### 5. Imports

- One `import` statement per module.
- `import type` for anything used only as a type. A module used for both gets one value
  import with inline `type` specifiers: `import { computed, type Ref } from 'vue';`
- Order: `vue`, then the date seam (`utils/date-lib`, whatever the relative path), then other
  local modules. No blank lines inside the block.
- `date-fns` is never imported directly under `lib/` — only through `utils/date-lib.ts`
  (the `Locale` type in `types.ts` is the single exception). Elsewhere, take `Locale` from
  the seam: `import type { Locale } from '../utils/date-lib';`

```ts
// Good
import { computed, watch, type Ref } from 'vue';
import { addMonths, format } from '../utils/date-lib';
import type { Month, MonthId, NormalizedCalendarOptions } from '../types';
import { createPeriodCalendar } from '../core/period-calendar';

// Bad — double quotes, type-only names imported as values, a module imported twice
import { ComputedRef, MaybeRefOrGetter, Ref, WritableComputedRef } from "vue";
import type { UnwrapNestedRefs } from "vue";
```

## Already enforced by `yarn lint`

Semicolons, trailing commas on multiline literals, `@typescript-eslint/recommended`. The five
rules above are **not** linted yet, so nothing will catch you: read them.

## Patterns to keep

- Higher-order constructors: `monthlyCalendar(globalOptions)` returns `useMonthlyCalendar`.
- Factories (`createX`) build their state in closures and end with a single `return { … }`
  listing the public members.
- Small pure helpers live in `lib/utils/`; anything reactive lives in `lib/core/` or
  `lib/composables/`.

## Drift — do not copy

These exist in the code today. They are not precedent.

| Drift | Where |
|---|---|
| `// ── Section ──` banners | `lib/types.ts`, `lib/core/selection.ts`, `lib/utils/month.ts`, `lib/utils/week.ts` |
| Multi-paragraph rationale comments | most of `lib/core/`, `lib/use-calendar.ts`, `lib/index.ts`, `eslint.config.js` |
| Double-quoted imports | most files under `lib/` |
| Type-only names imported as values; `vue` imported twice | `lib/types.ts` and most of `lib/` |
| Four positional parameters | `createSelectionState()` in `lib/core/selection.ts` |
| Multi-line named arrow functions | `writeBack` in `lib/core/period-calendar.ts` |

Do not fix these as a side effect of another change. If asked to clean them up, do it as a
style-only commit with no behaviour change, and run the full suite.
