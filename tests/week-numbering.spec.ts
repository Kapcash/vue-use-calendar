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
