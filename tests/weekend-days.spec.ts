import { ref } from 'vue';
import { describe, it, expect, vi } from 'vitest';
import { arSA, enUS, faIR, fr, he } from 'date-fns/locale';
import { useCalendar } from '../lib';
import { normalizeGlobalParameters } from '../lib/use-calendar';
import { weekendDaysOfLocale } from '../lib/utils/date';

/** 2026-05-01 is a Friday, 05-02 Saturday, 05-03 Sunday. */
function weekendIds (options: Parameters<typeof useCalendar>[0]) {
  const { useMonthlyCalendar } = useCalendar({ initialDate: new Date(2026, 4, 1), ...options });
  return useMonthlyCalendar({ infinite: true, fullWeeks: false })
    .currentMonth.value.days.filter(d => d.isWeekend).map(d => d.id).slice(0, 3);
}

describe('S3-06 — weekend days follow the locale, with an explicit override', () => {
  it('defaults to Saturday and Sunday with no locale', () => {
    expect(normalizeGlobalParameters({}).weekendDays).toEqual([0, 6]);
    expect(weekendIds({})).toEqual(['2026-05-02', '2026-05-03', '2026-05-09']);
  });

  it('enUS is Saturday and Sunday', () => {
    expect(normalizeGlobalParameters({ locale: enUS }).weekendDays.slice().sort()).toEqual([0, 6]);
  });

  it('fr is Saturday and Sunday', () => {
    expect(normalizeGlobalParameters({ locale: fr }).weekendDays.slice().sort()).toEqual([0, 6]);
  });

  it('an Arabic (Saudi) locale is Friday and Saturday', () => {
    expect(normalizeGlobalParameters({ locale: arSA }).weekendDays.slice().sort()).toEqual([5, 6]);
    expect(weekendIds({ locale: arSA })).toEqual(['2026-05-01', '2026-05-02', '2026-05-08']);
  });

  it('a Hebrew locale is Friday and Saturday', () => {
    expect(normalizeGlobalParameters({ locale: he }).weekendDays.slice().sort()).toEqual([5, 6]);
  });

  it('a Persian locale is Friday only', () => {
    expect(normalizeGlobalParameters({ locale: faIR }).weekendDays).toEqual([5]);
  });

  it('an explicit weekendDays overrides the locale', () => {
    expect(normalizeGlobalParameters({ locale: arSA, weekendDays: [0, 6] }).weekendDays).toEqual([0, 6]);
    expect(weekendIds({ locale: arSA, weekendDays: [0, 6] })).toEqual(['2026-05-02', '2026-05-03', '2026-05-09']);
  });

  it('an explicit empty weekendDays means no weekend', () => {
    expect(normalizeGlobalParameters({ weekendDays: [] }).weekendDays).toEqual([]);
    expect(weekendIds({ weekendDays: [] })).toEqual([]);
  });

  it('weekendDays accepts a getter and stays reactive', () => {
    // Backed by a ref: a getter is reactive only through the reactive state it reads, and the
    // resolved value is memoised on that basis.
    const days = ref([0, 6]);
    const options = normalizeGlobalParameters({ weekendDays: () => days.value });

    expect(options.weekendDays).toEqual([0, 6]);
    days.value = [5];
    expect(options.weekendDays).toEqual([5]);
  });

  it('the reported Gulf case: 2026-05-01 is a weekend day, 2026-05-03 is not', () => {
    const { useMonthlyCalendar } = useCalendar({ locale: arSA, firstDayOfWeek: 6, initialDate: new Date(2026, 4, 1) });
    const days = useMonthlyCalendar({ infinite: true, fullWeeks: false }).currentMonth.value.days;

    expect(days.find(d => d.id === '2026-05-01')!.isWeekend).toBe(true);
    expect(days.find(d => d.id === '2026-05-03')!.isWeekend).toBe(false);
  });
});

describe('Review — the locale weekend lookup is memoised', () => {
  it('builds an Intl.Locale once per locale code', () => {
    const spy = vi.spyOn(Intl, 'Locale');
    try {
      weekendDaysOfLocale('he-IL');
      weekendDaysOfLocale('he-IL');
      weekendDaysOfLocale('he-IL');
      expect(spy.mock.calls.filter(([code]) => code === 'he-IL').length).toBeLessThanOrEqual(1);
    } finally {
      spy.mockRestore();
    }
  });
});
