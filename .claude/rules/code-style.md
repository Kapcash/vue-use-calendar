---
paths:
  - "lib/**"
  - "tests/**"
  - "example/**"
---

# Code style

`eslint.config.js` is the source of truth for everything it can check. Run `yarn lint:fix`
before you finish: it fixes quotes and type-only imports itself. Do not restate those rules in
code or review comments — if lint is quiet, the style is fine.

What lint reports and cannot fix for you:

- **More than three parameters** (`max-params`): take one options object, destructured in the
  signature with defaults there. Never pass placeholder `undefined` arguments.
- **A multi-line arrow assigned to a const** (`no-restricted-syntax`): write a `function`
  declaration. One-line getters (`const minId = () => toValue(rawMinId);`) stay arrows.
- **A duplicate import**: merge into one, with inline `type` specifiers for the type names.
- **`date-fns` imported outside `lib/utils/date-lib.ts`**: import from that module instead,
  including the `Locale` type.

## Not linted — you have to follow these

### Terse comments

Comment only a *why* that the code cannot say, in one or two lines. No section banners, no
multi-paragraph essays, no history ("this used to…", "the audit found…"), no references to
`reports/`. An exported function gets a one-line JSDoc when its name does not say everything.

```ts
// Good
/** Run `fn` as one atomic selection change. Nested calls join the outermost commit. */
function commit<R>(fn: () => R): R {

// Bad — a banner, then a paragraph narrating the design
// ── Atomic commits ───────────────────────────────────────────────
// A handler mutates the id set and the per-day `state` in several steps. Observers running
// at `flush: 'sync'` would otherwise see every intermediate — an empty selection between the
// clear and the add, ...
```

### Import order

`vue` first, then the date seam (`utils/date-lib`, whatever the relative path), then other
local modules. One block, no blank lines inside it.

```ts
import { computed, watch, type Ref } from 'vue';
import { addMonths, format } from '../utils/date-lib';
import type { Month, MonthId, NormalizedCalendarOptions } from '../types';
import { createPeriodCalendar } from '../core/period-calendar';
```

## Patterns to keep

- Higher-order constructors: `monthlyCalendar(globalOptions)` returns `useMonthlyCalendar`.
- Factories (`createX`) build their state in closures and end with a single `return { … }`
  listing the public members.
- Small pure helpers live in `lib/utils/`; anything reactive lives in `lib/core/` or
  `lib/composables/`.
