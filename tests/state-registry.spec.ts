import { describe, it, expect, beforeAll, vi } from 'vitest';
import { effectScope } from 'vue';
import { useCalendar, normalizeGlobalParameters } from '../lib/use-calendar';
import { createSelectionState } from '../lib/core/selection';
import { createNavigation } from '../lib/core/navigation';
import { generateMonth, monthIdFromDate } from '../lib/utils/month';
import type { MonthId, Month } from '../lib/types';

const d = (y: number, m: number, day: number) => new Date(y, m, day);
const id = (s: string) => s;
/** A day with nothing blocking it. */
const free = { disabled: false, unavailable: false };

beforeAll(() => { vi.setSystemTime(d(2026, 0, 15)); });

/** Run inside an owned scope, so composable effects are stoppable and no warning fires. */
function inScope<R>(fn: () => R): R {
  return effectScope().run(fn)!;
}

/** The monthly composable's wiring, reproduced at the core level. `stateMap` is internal to
 *  `createSelectionState`, so registry size can only be asserted here — the public composables
 *  deliberately do not expose it. The public-API tests below cover the behaviour that matters. */
function wireMonthly(opts: Parameters<typeof normalizeGlobalParameters>[0] = {}) {
  const options = normalizeGlobalParameters(opts);
  const sel = createSelectionState(options.preSelection, undefined, {}, options);
  const nav = createNavigation<MonthId, Month<unknown>>({
    startId: monthIdFromDate(options.initialDate) as MonthId,
    generatePeriod: (mid) => sel.batchStateInserts(() => generateMonth(mid, options, true, sel.getOrCreateState)),
    maxCacheSize: 13,
    onCacheShrink: () => sel.pruneStates(livePeriodDayIds()),
  });
  const livePeriodDayIds = () => {
    const live = new Set<string>();
    for (const month of nav.allPeriods.value) {
      for (const day of month.days) { live.add(day.id); }
    }
    return live;
  };
  return { options, sel, nav };
}

describe('S6-01 — the day-state registry is bounded', () => {
  it('prunes states for days no longer in any cached period', () => {
    const options = normalizeGlobalParameters({ initialDate: d(2026, 0, 1) });
    const sel = createSelectionState(options.preSelection, undefined, {}, options);

    for (let day = 1; day <= 28; day++) {
      const p = String(day).padStart(2, '0');
      sel.getOrCreateState(`2026-01-${p}`, free);
      sel.getOrCreateState(`2026-02-${p}`, free);
      sel.getOrCreateState(`2026-03-${p}`, free);
    }
    expect(sel.stateMap.size).toBe(84);

    const live = new Set(Array.from({ length: 28 }, (_, i) => `2026-03-${String(i + 1).padStart(2, '0')}`));
    sel.pruneStates(live);

    expect(sel.stateMap.size).toBe(28);
    expect(sel.stateMap.has(id('2026-01-10'))).toBe(false);
    expect(sel.stateMap.has(id('2026-03-10'))).toBe(true);
  });

  it('never prunes a selected day, even when its period is gone', () => {
    const options = normalizeGlobalParameters({ initialDate: d(2026, 0, 1) });
    const sel = createSelectionState(options.preSelection, undefined, {}, options);

    sel.getOrCreateState('2026-01-10', free);
    sel.getOrCreateState('2026-03-10', free);
    sel.selectDate(d(2026, 0, 10));

    sel.pruneStates(new Set(['2026-03-10']));

    expect(sel.stateMap.has('2026-01-10')).toBe(true);
    expect(sel.stateMap.get('2026-01-10')!.selected).toBe(true);
  });

  it('never prunes a hovered day', () => {
    const options = normalizeGlobalParameters({ initialDate: d(2026, 0, 1) });
    const sel = createSelectionState(options.preSelection, 'range', {}, options);
    sel.getOrCreateState('2026-01-10', free);
    sel.getOrCreateState('2026-01-15', free);
    sel.getOrCreateState('2026-03-01', free);

    sel.selectDate(d(2026, 0, 10));
    sel.hoverRange({ id: '2026-01-15', state: sel.getOrCreateState('2026-01-15', free) } as never);
    expect(sel.stateMap.get('2026-01-15')!.hovered).toBe(true);

    sel.pruneStates(new Set(['2026-03-01']));
    expect(sel.stateMap.has('2026-01-15')).toBe(true);
  });

  it('stays bounded across 100 navigations', () => {
    const { sel, nav } = wireMonthly({ initialDate: d(2026, 0, 1) });
    for (let i = 0; i < 100; i++) { nav.next(); }
    // 13 cached months of full weeks, so at most 13 * 42 distinct day ids.
    expect(sel.stateMap.size).toBeLessThanOrEqual(13 * 42);
  });
});

describe('S6-01 — pruning does not cost correctness (public API)', () => {
  it('a selection made before navigating far away survives', () => {
    const monthly = inScope(() => useCalendar({ initialDate: d(2026, 0, 1) }).useMonthlyCalendar({ mode: 'single' }));
    monthly.selectDate(d(2026, 0, 10));
    for (let i = 0; i < 40; i++) { monthly.nextMonth(); }
    expect(monthly.selectedDates.value.map(day => day.id)).toEqual(['2026-01-10']);
  });

  it('an open range still paints days in a month revisited after eviction', () => {
    const monthly = inScope(() => useCalendar({ initialDate: d(2026, 0, 1) }).useMonthlyCalendar({ mode: 'range' }));
    const pick = (dayId: string) => monthly.select(monthly.gridDays.value.find(x => x.id === dayId)!);

    pick('2026-01-05');
    for (let i = 0; i < 3; i++) { monthly.nextMonth(); }
    pick('2026-04-01');

    // Walk far away so the months inside the range are evicted, then navigate back into it.
    for (let i = 0; i < 30; i++) { monthly.nextMonth(); }
    monthly.currentMonthAndYear.year = 2026;
    monthly.currentMonthAndYear.month = 1;

    const feb14 = monthly.gridDays.value.find(x => x.id === '2026-02-14');
    expect(feb14).toBeDefined();
    expect(feb14!.state.inRange).toBe(true);
  });
});

describe('S6-02 — the between-sync runs once per period, not once per day', () => {
  it('batches state inserts during period generation', () => {
    const options = normalizeGlobalParameters({ initialDate: d(2026, 0, 1) });
    const sel = createSelectionState(options.preSelection, 'range', {}, options);

    sel.getOrCreateState('2026-01-01', free);
    sel.getOrCreateState('2026-03-01', free);
    sel.selectDate(d(2026, 0, 1));
    sel.selectDate(d(2026, 2, 1));

    const before = sel.inRangeSyncRuns.value;
    sel.batchStateInserts(() => {
      for (let day = 1; day <= 28; day++) {
        sel.getOrCreateState(`2026-02-${String(day).padStart(2, '0')}`, free);
      }
    });

    expect(sel.inRangeSyncRuns.value - before).toBe(1);
    expect(sel.stateMap.get('2026-02-14')!.inRange).toBe(true);
  });

  it('navigating N periods with an open range syncs O(N) times, not O(N x days)', () => {
    const { sel, nav, options } = wireMonthly({ initialDate: d(2026, 0, 1) });
    sel.getOrCreateState('2026-01-05', free);
    sel.selectDate(d(2026, 0, 5));
    sel.selectDate(d(2027, 0, 5));
    void options;

    const before = sel.inRangeSyncRuns.value;
    for (let i = 0; i < 10; i++) { nav.next(); }
    const runs = sel.inRangeSyncRuns.value - before;

    // One per generated period, plus a small constant. Nowhere near 10 * 42.
    expect(runs).toBeLessThanOrEqual(25);
  });
});

describe('Review — the meta registry is pruned with the day states', () => {
  it('re-evaluates meta for a month that was evicted and revisited', () => {
    const meta = vi.fn((date: Date) => date.getDate());
    const cal = effectScope().run(() =>
      useCalendar({ initialDate: new Date(2026, 0, 1), meta }).useMonthlyCalendar())!;
    const firstOfJanuary = () => cal.gridDays.value.find(d => d.id === '2026-01-01')!.meta;

    expect(firstOfJanuary()).toBe(1);
    const callsFor = () => meta.mock.calls.filter(([d]) => d.getFullYear() === 2026 && d.getMonth() === 0 && d.getDate() === 1).length;
    expect(callsFor()).toBe(1);

    // Far enough that January is evicted and its day states pruned.
    for (let i = 0; i < 30; i++) { cal.nextMonth(); }
    cal.goToDate(new Date(2026, 0, 1));

    // A bounded registry dropped January's computed, so the revisit evaluates meta afresh.
    expect(firstOfJanuary()).toBe(1);
    expect(callsFor()).toBe(2);
  });
});
