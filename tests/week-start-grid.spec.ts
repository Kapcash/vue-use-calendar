import { describe, it, expect, beforeAll, vi } from 'vitest';
import { effectScope } from 'vue';
import { getDaysInMonth } from 'date-fns';
import { useCalendar } from '../lib';
import type { FirstDayOfWeek } from '../lib/types';
import { areConsecutiveDays } from './helpers';

const d = (y: number, m: number, day: number) => new Date(y, m, day);
beforeAll(() => { vi.setSystemTime(d(2026, 5, 15)); });

function inScope<R>(fn: () => R): R { return effectScope().run(fn)!; }

const WEEK_STARTS: FirstDayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
// A month starting on each weekday, so no week start is only ever tested against one shape.
const MONTHS = [d(2026, 1, 1), d(2026, 2, 1), d(2026, 3, 1), d(2026, 4, 1), d(2026, 5, 1), d(2026, 7, 1), d(2026, 8, 1)];

describe('S7-02 — the month grid under every firstDayOfWeek', () => {
  for (const firstDayOfWeek of WEEK_STARTS) {
    describe(`firstDayOfWeek: ${firstDayOfWeek}`, () => {
      it('fullWeeks grid opens on the configured day and holds whole weeks', () => {
        for (const initialDate of MONTHS) {
          const { currentMonth } = inScope(() => useCalendar({ initialDate, firstDayOfWeek }).useMonthlyCalendar({ fullWeeks: true }));
          const days = currentMonth.value.days;

          expect(days[0].dayOfWeek).toBe(firstDayOfWeek);
          expect(days.length % 7).toBe(0);
          expect(days[days.length - 1].dayOfWeek).toBe((firstDayOfWeek + 6) % 7);
          expect(areConsecutiveDays(days)).toBe(true);
        }
      });

      it('fullWeeks grid contains every day of the month exactly once', () => {
        for (const initialDate of MONTHS) {
          const { currentMonth } = inScope(() => useCalendar({ initialDate, firstDayOfWeek }).useMonthlyCalendar({ fullWeeks: true }));
          const own = currentMonth.value.days.filter(x => !x.isPadding);

          expect(own).toHaveLength(getDaysInMonth(initialDate));
          expect(new Set(own.map(x => x.id)).size).toBe(own.length);
          expect(own[0].date.getDate()).toBe(1);
        }
      });

      it('without fullWeeks the grid is exactly the month, with no padding', () => {
        for (const initialDate of MONTHS) {
          const { currentMonth } = inScope(() => useCalendar({ initialDate, firstDayOfWeek }).useMonthlyCalendar({ fullWeeks: false }));
          const days = currentMonth.value.days;

          expect(days).toHaveLength(getDaysInMonth(initialDate));
          expect(days.every(x => !x.isPadding)).toBe(true);
          expect(days[0].date.getDate()).toBe(1);
          expect(days[days.length - 1].date.getDate()).toBe(getDaysInMonth(initialDate));
        }
      });

      it('the weekly grid opens on the configured day', () => {
        const { currentWeek } = inScope(() => useCalendar({ initialDate: d(2026, 5, 15), firstDayOfWeek }).useWeeklyCalendar());
        expect(currentWeek.value.days).toHaveLength(7);
        expect(currentWeek.value.days[0].dayOfWeek).toBe(firstDayOfWeek);
      });

      it('navigation preserves the week start', () => {
        const { currentMonth, nextMonth } = inScope(() => useCalendar({ initialDate: d(2026, 5, 1), firstDayOfWeek }).useMonthlyCalendar({ fullWeeks: true }));
        for (let i = 0; i < 5; i++) {
          nextMonth();
          expect(currentMonth.value.days[0].dayOfWeek).toBe(firstDayOfWeek);
          expect(currentMonth.value.days.length % 7).toBe(0);
        }
      });
    });
  }
});
