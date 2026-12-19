import { describe, it, expect } from 'vitest';
import { ar, de, enUS, fr } from 'date-fns/locale';
import { useCalendar } from '../lib';
import { normalizeGlobalParameters } from '../lib/use-calendar';

const labels = (list: { value: { label: string }[] }) => list.value.map(i => i.label);

describe('S3-03 — firstDayOfWeek falls back to the locale', () => {
  it('a French locale starts the week on Monday', () => {
    expect(normalizeGlobalParameters({ locale: fr }).firstDayOfWeek).toBe(1);
  });

  it('enUS keeps Sunday', () => {
    expect(normalizeGlobalParameters({ locale: enUS }).firstDayOfWeek).toBe(0);
  });

  it('no locale keeps Sunday', () => {
    expect(normalizeGlobalParameters({}).firstDayOfWeek).toBe(0);
  });

  it('an explicit firstDayOfWeek wins over the locale', () => {
    expect(normalizeGlobalParameters({ locale: fr, firstDayOfWeek: 3 }).firstDayOfWeek).toBe(3);
  });

  it('an explicit 0 is honoured, not treated as unset', () => {
    expect(normalizeGlobalParameters({ locale: fr, firstDayOfWeek: 0 }).firstDayOfWeek).toBe(0);
  });

  it('an Arabic locale starts the week on Saturday', () => {
    expect(normalizeGlobalParameters({ locale: ar }).firstDayOfWeek).toBe(6);
  });

  it('the French month grid starts on lundi', () => {
    const { useMonthlyCalendar } = useCalendar({ locale: fr, initialDate: new Date(2026, 4, 1) });
    const days = useMonthlyCalendar({ infinite: true, fullWeeks: true }).gridDays.value;

    expect(days[0].dayOfWeek).toBe(1);
    expect(days[0].id).toBe('2026-04-27');
    expect(days).toHaveLength(35);
  });

  it('French weekday names start on lundi', () => {
    const { useWeekdays } = useCalendar({ locale: fr });

    expect(labels(useWeekdays('iii'))).toEqual(['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']);
  });

  it('a German locale gets ISO week numbering once its week start is applied', () => {
    const { useWeeklyCalendar } = useCalendar({ locale: de, initialDate: new Date(2026, 11, 28) });

    expect(useWeeklyCalendar({ infinite: true }).currentWeek.value.weekNumber).toBe(53);
  });
});
