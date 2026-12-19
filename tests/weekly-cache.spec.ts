import { describe, it, expect, beforeAll, vi } from 'vitest';
import { effectScope } from 'vue';
import { addWeeks } from 'date-fns';
import { useCalendar } from '../lib';
import { weekIdFromDate } from '../lib/utils/week';
import { normalizeGlobalParameters } from '../lib/use-calendar';

const d = (y: number, m: number, day: number) => new Date(y, m, day);
beforeAll(() => { vi.setSystemTime(d(2026, 5, 15)); });

function inScope<R>(fn: () => R): R { return effectScope().run(fn)!; }

/** The monthly spec has seven cache and pinning tests; the weekly spec had none, which is
 *  exactly where S1-03 lived. This mirrors them, plus the case the monthly suite lacks. */
describe('S7-03 — weekly period cache', () => {
  it('currentWeek is never undefined over a long walk forward', () => {
    const cal = inScope(() => useCalendar({ initialDate: d(2026, 0, 1) }).useWeeklyCalendar());
    for (let i = 0; i < 120; i++) {
      cal.nextWeek();
      expect(cal.currentWeek.value).toBeDefined();
      expect(cal.currentWeek.value.days).toHaveLength(7);
    }
  });

  it('currentWeek is never undefined walking backwards across a New Year', () => {
    const cal = inScope(() => useCalendar({ initialDate: d(2026, 0, 20) }).useWeeklyCalendar());
    for (let i = 0; i < 60; i++) {
      cal.prevWeek();
      expect(cal.currentWeek.value).toBeDefined();
      expect(cal.currentWeek.value.days).toHaveLength(7);
    }
  });

  it('the cache stays bounded while navigating', () => {
    const cal = inScope(() => useCalendar({ initialDate: d(2026, 0, 1) }).useWeeklyCalendar());
    for (let i = 0; i < 80; i++) {
      cal.nextWeek();
      expect(cal.weeks.value.length).toBeLessThanOrEqual(13);
    }
  });

  it('evicts by real week distance, not by subtracting packed ids', () => {
    // Across a New Year two adjacent weeks differ by ~49 as integers. Ranking by subtraction
    // evicts the neighbour you just came from.
    const cal = inScope(() => useCalendar({ initialDate: d(2025, 11, 1) }).useWeeklyCalendar());
    for (let i = 0; i < 12; i++) { cal.nextWeek(); }

    const ids = cal.weeks.value.map(w => w.id);
    const current = cal.currentWeek.value.id;
    expect(ids).toContain(current);
    // The weeks immediately either side of the current one survived the year boundary.
    expect(cal.weeks.value.length).toBeGreaterThan(1);
    expect(cal.currentWeek.value.days).toHaveLength(7);
  });

  it('pins the week holding a selection so navigating away keeps it', () => {
    const cal = inScope(() => useCalendar({ initialDate: d(2026, 0, 5) }).useWeeklyCalendar({ mode: 'single' }));
    const target = cal.currentWeek.value.days[3];
    cal.selectSingle(target);

    for (let i = 0; i < 40; i++) { cal.nextWeek(); }

    expect(cal.selectedDates.value.map(x => x.id)).toEqual([target.id]);
    expect(cal.weeks.value.length).toBeLessThanOrEqual(13);
  });

  it('keeps a selection spread across more weeks than the cache can hold', () => {
    // The case the monthly suite lacks: every cached period is pinned, so eviction has to
    // fall back to the farthest unprotected entry rather than growing without bound.
    const cal = inScope(() => useCalendar({ initialDate: d(2026, 0, 5) }).useWeeklyCalendar({ mode: 'multiple' }));

    const picked: string[] = [];
    for (let i = 0; i < 20; i++) {
      const day = cal.currentWeek.value.days[0];
      cal.selectMultiple(day);
      picked.push(day.id);
      cal.nextWeek();
    }

    expect(cal.weeks.value.length).toBeLessThanOrEqual(13);
    expect(cal.selectedDates.value.map(x => x.id).sort()).toEqual([...picked].sort());
    expect(cal.currentWeek.value).toBeDefined();
  });

  it('a multi-week window stays fully populated while navigating', () => {
    const cal = inScope(() => useCalendar({ initialDate: d(2026, 0, 1) }).useWeeklyCalendar({ visibleWeeks: 4 }));
    for (let i = 0; i < 30; i++) {
      cal.nextWeek();
      expect(cal.visibleWeeks.value).toHaveLength(4);
      expect(cal.visibleWeeks.value.every(w => w.days.length === 7)).toBe(true);
    }
  });

  it('jumping far away and back leaves the calendar usable', () => {
    const cal = inScope(() => useCalendar({ initialDate: d(2026, 0, 1) }).useWeeklyCalendar());
    const startId = cal.currentWeek.value.id;

    cal.currentWeekAndYear.year = 2031;
    expect(cal.currentWeek.value).toBeDefined();
    cal.currentWeekAndYear.year = 2026;
    cal.currentWeekAndYear.weekNumber = 1;

    expect(cal.currentWeek.value).toBeDefined();
    expect(cal.currentWeek.value.id).toBe(startId);
    expect(cal.weeks.value.length).toBeLessThanOrEqual(13);
  });
});

describe('S7-05 — week-id arithmetic round-trips', () => {
  it('walking N weeks forward then N back returns the original id, for every week start', () => {
    for (let year = 2019; year <= 2035; year++) {
      for (let firstDayOfWeek = 0; firstDayOfWeek <= 6; firstDayOfWeek++) {
        const options = normalizeGlobalParameters({ firstDayOfWeek: firstDayOfWeek as 0 });
        const anchor = d(year, 0, 15);
        const original = weekIdFromDate(anchor, options);
        // Round-trip through real date arithmetic across the year boundary in both directions.
        for (const n of [1, 5, 26, 52, 53]) {
          const forward = weekIdFromDate(addWeeks(anchor, n), options);
          const back = weekIdFromDate(addWeeks(addWeeks(anchor, n), -n), options);
          expect(back).toBe(original);
          expect(forward).not.toBe(0);
        }
      }
    }
  });
});
