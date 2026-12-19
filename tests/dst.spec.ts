import { describe, it, expect, afterEach, vi } from 'vitest';
import { useCalendar } from '../lib';
import { generateWeek } from '../lib/utils/week';
import { normalizeGlobalParameters } from '../lib/use-calendar';
import { areConsecutiveDays } from './helpers';

/** Timezones where a DST transition happens at local midnight, so `startOfDay` for
 *  the transition day returns 01:00 instead of 00:00. Each entry is a year in which
 *  the given month contains such a transition. */
const DST_MIDNIGHT_CASES = [
  { tz: 'America/Santiago', year: 2026, month: 8 }, // September
  { tz: 'America/Havana', year: 2026, month: 2 }, // March
  { tz: 'Asia/Beirut', year: 2026, month: 2 }, // March
  { tz: 'Africa/Cairo', year: 2026, month: 3 }, // April
];

afterEach(() => {
  vi.unstubAllEnvs();
});

function daysInMonth (year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

describe('S2-02 — DST transitions at local midnight', () => {
  describe.each(DST_MIDNIGHT_CASES)('$tz', ({ tz, year, month }) => {
    it('generates every day of the month', () => {
      vi.stubEnv('TZ', tz);

      const { days, gridDays } = useCalendar({ initialDate: new Date(year, month, 15) })
        .useMonthlyCalendar({ infinite: true });

      const expectedCount = daysInMonth(year, month);
      const lastDayId = `${year}-${String(month + 1).padStart(2, '0')}-${expectedCount}`;

      expect(days.value).toHaveLength(expectedCount);
      expect(days.value.map(d => d.id)).toContain(lastDayId);
      expect(gridDays.value.length % 7).toBe(0);
      expect(areConsecutiveDays(days.value)).toBe(true);
    });

    it('generates seven days for every week of the month', () => {
      vi.stubEnv('TZ', tz);

      const options = normalizeGlobalParameters({ initialDate: new Date(year, month, 1) });
      const { useWeeklyCalendar } = useCalendar({ initialDate: new Date(year, month, 1) });
      const weekly = useWeeklyCalendar({ infinite: true });

      for (let i = 0; i < 6; i++) {
        const week = weekly.currentWeek.value;
        expect(week.days).toHaveLength(7);
        expect(areConsecutiveDays(week.days)).toBe(true);
        // generateWeek is also exercised directly: it is what the weekly composable caches
        expect(generateWeek(week.id, options).days).toHaveLength(7);
        weekly.nextWeek();
      }
    });
  });
});
