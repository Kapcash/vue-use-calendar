---
paths:
  - "tests/**"
---

# Tests

- Vitest, `describe` / `it` / `expect`. One spec file per topic: `tests/<topic>.spec.ts`.
- Freeze the clock with `vi.setSystemTime()` (usually in `beforeAll`), or pass the `today`
  option. Never depend on the real date.
- Create composables inside `effectScope().run()` — they warn outside a scope, by design.
- When a test covers an audit finding, put its id first in the `describe`:
  `describe('S4-05 — a rejected range click leaves the hover band clear', …)`.
- Shared helpers go in `tests/helpers.ts` (date helpers) or `tests/meta-helpers.ts`.
- Public surface changes must update `tests/public-api.spec.ts`; it fails on any drift in
  the runtime exports.

## What "done" means

- Every bug fix comes with a test that **fails without the fix**. Check it does.
- Never weaken, skip or delete a test to make a change pass. A failing test is information:
  report it.
- A green suite is not proof of correctness — the pre-1.0 audit found dozens of issues in a
  suite that was entirely green. Test the behaviour the change is about, not just that nothing crashed.
- Before calling any change done, run and report:

  ```bash
  yarn lint && yarn typecheck && yarn test:run && yarn test:tz
  ```

  `test:tz` runs the suite under UTC, `America/Santiago` and `Pacific/Kiritimati`. Date code
  that passes in one timezone and fails in another is the most common bug in this library.
