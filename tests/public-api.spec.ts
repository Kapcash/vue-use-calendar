import { describe, it, expect } from 'vitest';
import * as api from '../lib';
import type { CalendarDayState } from '../lib';

/** S8-07. The entry point is the only thing a consumer can import, and until 1.0 nothing
 *  exercised it — which is exactly how `weekIdFromDate` went missing while `monthIdFromDate`
 *  shipped. These tests fail if the surface drifts in either direction. */
describe('S8-07 — the public entry point', () => {
  it('exports the composable and every ID helper', () => {
    expect(Object.keys(api).sort()).toEqual([
      'dayIdFromDate',
      'monthFromMonthId',
      'monthIdFromDate',
      'monthIdFromYearMonth',
      'useCalendar',
      'weekFromWeekId',
      'weekIdFromDate',
      'weekIdFromYearWeek',
      'yearFromMonthId',
      'yearFromWeekId',
    ]);
  });

  it('every runtime export is callable', () => {
    for (const [name, value] of Object.entries(api)) {
      expect(typeof value, name).toBe('function');
    }
  });

  it('the ID helpers round-trip', () => {
    const date = new Date(2026, 5, 15);
    expect(api.dayIdFromDate(date)).toBe('2026-06-15');

    const monthId = api.monthIdFromDate(date);
    expect(api.yearFromMonthId(monthId)).toBe(2026);
    expect(api.monthFromMonthId(monthId)).toBe(5);
    expect(api.monthIdFromYearMonth(2026, 5)).toBe(monthId);

    const weekId = api.weekIdFromDate(date, { firstDayOfWeek: 1 });
    expect(api.weekIdFromYearWeek(api.yearFromWeekId(weekId), api.weekFromWeekId(weekId)))
      .toBe(weekId);
  });

  it('builds a working calendar through the entry point alone', () => {
    const { useMonthlyCalendar } = api.useCalendar({ initialDate: new Date(2026, 5, 1) });
    const cal = useMonthlyCalendar({ mode: 'range' });

    expect(cal.days.value).toHaveLength(30);
    expect(cal.currentMonth.value.weeks).toHaveLength(5);
    expect(cal.gridLabel.value).toBe('June 2026');
  });

  it('day state is read-only to consumers: the calendar owns it', () => {
    // Checked by `yarn typecheck`: each write must be a type error.
    function write(state: CalendarDayState) {
      // @ts-expect-error read-only
      state.selected = true;
      // @ts-expect-error read-only
      state.disabled = false;
    }
    expect(typeof write).toBe('function');
  });
});
