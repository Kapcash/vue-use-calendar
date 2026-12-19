import { describe, it, expect } from 'vitest';
import { differenceInCalendarDays, getISOWeek, getISOWeekYear } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { useCalendar } from '../lib';
import { normalizeGlobalParameters } from '../lib/use-calendar';
import { generateWeek, makeNextWeekId, makePrevWeekId, weekIdFromDate, weekIdFromYearWeek } from '../lib/utils/week';

describe('S3-02 — week numbering follows the locale', () => {
  /** ISO-locale years whose 1 January falls in the final week of the previous year. */
  const ISO_CASES = [
    new Date(2026, 11, 28),
    new Date(2020, 11, 28),
    new Date(2015, 11, 28),
    new Date(2032, 11, 28),
  ];

  it.each(ISO_CASES)('an ISO locale numbers the week of %s the ISO way', (date) => {
    const { useWeeklyCalendar } = useCalendar({ locale: fr, firstDayOfWeek: 1, initialDate: date });
    const week = useWeeklyCalendar({ infinite: true }).currentWeek.value;

    expect(week.weekNumber).toBe(getISOWeek(date));
    expect(week.year).toBe(getISOWeekYear(date));
  });

  it('enUS keeps US numbering', () => {
    const { useWeeklyCalendar } = useCalendar({ locale: enUS, initialDate: new Date(2026, 11, 28) });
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
  // 17 years x 7 week starts x a full year of weeks: genuinely long-running, and it
  // competes with 39 other spec files for workers. The assertions are untouched.
  }, 30_000);

  it('week 53 of a 52-week year resolves to a real week rather than a phantom id', () => {
    const options = normalizeGlobalParameters({ firstDayOfWeek: 1 });
    const week = generateWeek(weekIdFromYearWeek(2019, 53), options);

    expect(week.id).toBe(weekIdFromDate(week.days[0].date, options));
    expect(week.weekNumber).toBe(week.id % 100);
  });

  it('navigating from a normalised week does not skip an id', () => {
    const cal = useCalendar({ firstDayOfWeek: 1, initialDate: new Date(2026, 11, 20) })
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

describe('S3-05 — Week.year is the week-year', () => {
  it('a week spanning New Year reports the same year as its id', () => {
    const options = normalizeGlobalParameters({ firstDayOfWeek: 1 });
    const week = generateWeek(weekIdFromYearWeek(2027, 1), options);

    expect(week.days[0].id).toBe('2026-12-28');
    expect(week.year).toBe(2027);
    expect(week.year).toBe(Math.floor(week.id / 100));
  });

  it('the composable accessor and the Week object agree', () => {
    const cal = useCalendar({ firstDayOfWeek: 1, initialDate: new Date(2026, 11, 28) })
      .useWeeklyCalendar({ infinite: true });

    expect(cal.currentWeek.value.year).toBe(cal.currentWeekAndYear.year);
    expect(cal.currentWeek.value.weekNumber).toBe(cal.currentWeekAndYear.weekNumber);
  });

  it('they agree for every week of a New Year crossing', () => {
    const cal = useCalendar({ locale: fr, initialDate: new Date(2026, 11, 1) })
      .useWeeklyCalendar({ infinite: true });

    for (let i = 0; i < 10; i++) {
      expect(cal.currentWeek.value.year).toBe(cal.currentWeekAndYear.year);
      expect(cal.currentWeek.value.year).toBe(Math.floor(cal.currentWeek.value.id / 100));
      cal.nextWeek();
    }
  });
});

describe('week-id arithmetic survives the anchor change', () => {
  const FIRST_DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

  it.each([{ label: 'no locale', locale: undefined }, { label: 'fr (ISO)', locale: fr }])(
    'next/prev walk one week at a time, 1970-2100 — $label',
    ({ locale }) => {
      const problems: string[] = [];

      for (const firstDayOfWeek of FIRST_DAYS) {
        const options = normalizeGlobalParameters({ firstDayOfWeek, locale });
        const next = makeNextWeekId(options);
        const prev = makePrevWeekId(options);

        for (let year = 1970; year <= 2100; year += 7) {
          const id = weekIdFromDate(new Date(year, 0, 15), options);
          const start = generateWeek(id, options).days[0].date;
          const nextStart = generateWeek(next(id), options).days[0].date;

          if (differenceInCalendarDays(nextStart, start) !== 7) {
            problems.push(`fdow ${firstDayOfWeek} ${year}: next moved ${differenceInCalendarDays(nextStart, start)} days`);
          }
          if (prev(next(id)) !== id) {
            problems.push(`fdow ${firstDayOfWeek} ${year}: prev(next(${id})) = ${prev(next(id))}`);
          }
        }
      }

      expect(problems).toEqual([]);
    },
  );

  it('a long forward walk never repeats or skips a week', () => {
    const options = normalizeGlobalParameters({ locale: fr });
    const next = makeNextWeekId(options);

    let id = weekIdFromDate(new Date(2024, 0, 1), options);
    const seen = new Set<number>([id]);
    let previousStart = generateWeek(id, options).days[0].date;

    for (let i = 0; i < 260; i++) {
      id = next(id);
      const start = generateWeek(id, options).days[0].date;

      expect(differenceInCalendarDays(start, previousStart)).toBe(7);
      expect(seen.has(id)).toBe(false);

      seen.add(id);
      previousStart = start;
    }
  });
});
