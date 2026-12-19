import { describe, it, expect, beforeAll, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { useCalendar, normalizeGlobalParameters } from '../lib/use-calendar';

const d = (y: number, m: number, day: number) => new Date(y, m, day);
beforeAll(() => { vi.setSystemTime(d(2026, 0, 15)); });

function inScope<R>(fn: () => R): R { return effectScope().run(fn)!; }

describe('S6-03 — pre-generation is bounded by the cache, not by maxDate', () => {
  it('does not build thousands of months for a far-future maxDate', () => {
    const monthly = inScope(() => useCalendar({
      initialDate: d(2026, 0, 1),
      maxDate: new Date(2200, 0, 1),
    }).useMonthlyCalendar());

    // Previously 2,089 months / 76,104 day objects, built synchronously at construction.
    expect(monthly.months.value.length).toBeLessThanOrEqual(13);
  });

  it('still pre-generates a range that fits in the cache', () => {
    const monthly = inScope(() => useCalendar({
      initialDate: d(2026, 0, 1),
      maxDate: d(2026, 5, 30),
    }).useMonthlyCalendar());

    // Jan..Jun inclusive — small enough to fit, so the fast path is preserved.
    expect(monthly.months.value.length).toBe(6);
  });

  it('bounds the weekly composable the same way', () => {
    const weekly = inScope(() => useCalendar({
      initialDate: d(2026, 0, 1),
      maxDate: new Date(2200, 0, 1),
    }).useWeeklyCalendar());

    expect(weekly.weeks.value.length).toBeLessThanOrEqual(13);
  });

  it('navigation past a far maxDate still evicts rather than growing', () => {
    const monthly = inScope(() => useCalendar({
      initialDate: d(2026, 0, 1),
      maxDate: new Date(2200, 0, 1),
    }).useMonthlyCalendar());

    for (let i = 0; i < 60; i++) { monthly.nextMonth(); }
    expect(monthly.months.value.length).toBeLessThanOrEqual(13);
  });
});

describe('S6-04 — disabledIds is memoised', () => {
  it('returns the same Set across reads while the option is unchanged', () => {
    const options = normalizeGlobalParameters({ disabled: [d(2026, 0, 10), d(2026, 0, 11)] });
    const first = options.availabilityRules.disabledIds;
    expect(options.availabilityRules.disabledIds).toBe(first);
    expect(options.availabilityRules.disabledIds).toBe(first);
    expect(first.has('2026-01-10')).toBe(true);
  });

  it('still rebuilds when the reactive source changes', () => {
    const disabled = ref([d(2026, 0, 10)]);
    const options = normalizeGlobalParameters({ disabled });
    const first = options.availabilityRules.disabledIds;
    expect(first.has('2026-01-10')).toBe(true);
    expect(first.has('2026-01-20')).toBe(false);

    disabled.value = [d(2026, 0, 20)];

    const second = options.availabilityRules.disabledIds;
    expect(second).not.toBe(first);
    expect(second.has('2026-01-20')).toBe(true);
    expect(second.has('2026-01-10')).toBe(false);
  });
});
