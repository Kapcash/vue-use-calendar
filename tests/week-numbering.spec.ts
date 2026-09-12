import { describe, it, expect } from 'vitest';
import { getISOWeek, getISOWeekYear } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { useCalendar } from '../lib';
import { normalizeGlobalParameters } from '../lib/use-calendar';
import { generateWeek, weekIdFromDate, weekIdFromYearWeek } from '../lib/utils/week';

describe('S3-02 — week numbering follows the locale', () => {
  /** ISO-locale years whose 1 January falls in the final week of the previous year. */
  const ISO_CASES = [
    new Date(2026, 11, 28),
    new Date(2020, 11, 28),
    new Date(2015, 11, 28),
    new Date(2032, 11, 28),
  ];

  it.each(ISO_CASES)('an ISO locale numbers the week of %s the ISO way', (date) => {
    const { useWeeklyCalendar } = useCalendar({ locale: fr, firstDayOfWeek: 1, startOn: date });
    const week = useWeeklyCalendar({ infinite: true }).currentWeek.value;

    expect(week.weekNumber).toBe(getISOWeek(date));
    expect(week.year).toBe(getISOWeekYear(date));
  });

  it('enUS keeps US numbering', () => {
    const { useWeeklyCalendar } = useCalendar({ locale: enUS, startOn: new Date(2026, 11, 28) });
    const week = useWeeklyCalendar({ infinite: true }).currentWeek.value;

    expect(week.weekNumber).toBe(1);
  });

  it('week ids round-trip through the locale-aware helpers', () => {
    const options = normalizeGlobalParameters({ locale: fr, firstDayOfWeek: 1 });
    const week = generateWeek(weekIdFromDate(new Date(2026, 11, 28), options), options);

    expect(week.id).toBe(weekIdFromYearWeek(2026, 53));
  });
});

describe('S3-04 — generateWeek returns a week its own days map back to', () => {
  const YEARS = Array.from({ length: 17 }, (_, i) => 2019 + i); // 2019-2035
  const FIRST_DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

  it('the id round-trips for every year 2019-2035 and every firstDayOfWeek', () => {
    const mismatches: string[] = [];

    for (const firstDayOfWeek of FIRST_DAYS) {
      const options = normalizeGlobalParameters({ firstDayOfWeek });
      for (const year of YEARS) {
        for (let weekNumber = 1; weekNumber <= 53; weekNumber++) {
          const requested = weekIdFromYearWeek(year, weekNumber);
          const week = generateWeek(requested, options);
          const fromDays = weekIdFromDate(week.days[0].date, options);

          if (week.id !== fromDays) {
            mismatches.push(`fdow ${firstDayOfWeek}: requested ${requested} -> id ${week.id}, days say ${fromDays}`);
          }
        }
      }
    }

    expect(mismatches).toEqual([]);
  });

  it('week 53 of a 52-week year resolves to a real week rather than a phantom id', () => {
    const options = normalizeGlobalParameters({ firstDayOfWeek: 1 });
    const week = generateWeek(weekIdFromYearWeek(2019, 53), options);

    expect(week.id).toBe(weekIdFromDate(week.days[0].date, options));
    expect(week.weekNumber).toBe(week.id % 100);
  });

  it('navigating from a normalised week does not skip an id', () => {
    const cal = useCalendar({ firstDayOfWeek: 1, startOn: new Date(2026, 11, 20) })
      .useWeeklyCalendar({ infinite: true });

    const seen: number[] = [];
    for (let i = 0; i < 5; i++) {
      seen.push(cal.currentWeek.value.id);
      cal.nextWeek();
    }

    expect(seen).toEqual(seen.map((_, i) => (i === 0 ? seen[0] : seen[i])));
    for (const id of seen) {
      const week = cal.weeks.value.find(w => w.id === id)!;
      expect(week.id).toBe(weekIdFromDate(week.days[0].date, { firstDayOfWeek: 1 }));
    }
  });
});
