import { describe, it, expect, beforeAll, vi } from 'vitest';
import { effectScope } from 'vue';
import { fr } from 'date-fns/locale';
import { useCalendar } from '../lib';

const d = (y: number, m: number, day: number) => new Date(y, m, day);
beforeAll(() => { vi.setSystemTime(d(2026, 5, 15)); });
function inScope<R>(fn: () => R): R { return effectScope().run(fn)!; }

describe('S9-10 — month and year pickers', () => {
  it('months carry a Date, a position and their bound state', () => {
    const { useMonthsList } = inScope(() => useCalendar({ minDate: d(2026, 3, 10), maxDate: d(2026, 7, 20) }));
    const items = useMonthsList().value;

    expect(items).toHaveLength(12);
    expect(items[0]).toMatchObject({ label: 'January', month: 0, year: 2026, disabled: true, isCurrent: false });
    expect(items[5]).toMatchObject({ label: 'June', month: 5, isCurrent: true, disabled: false });
    // April and August are only partly in range, so they stay reachable.
    expect(items.filter(m => !m.disabled).map(m => m.month)).toEqual([3, 4, 5, 6, 7]);
    expect(items[3].date).toEqual(d(2026, 3, 1));
  });

  it('months follow the requested year and the locale', () => {
    const { useMonthsList } = inScope(() => useCalendar({ locale: fr }));
    const items = useMonthsList({ year: 2030, format: 'MMM' }).value;
    expect(items[0].label).toBe('janv.');
    expect(items.every(m => m.year === 2030 && !m.isCurrent)).toBe(true);
  });

  it('years carry a Date and their bound state', () => {
    const { useYearsList } = inScope(() => useCalendar({ minDate: d(2026, 0, 1), maxDate: d(2028, 11, 31) }));
    const items = useYearsList({ fromYear: 2024, toYear: 2030 }).value;

    expect(items.map(y => y.year)).toEqual([2024, 2025, 2026, 2027, 2028, 2029, 2030]);
    expect(items.filter(y => !y.disabled).map(y => y.year)).toEqual([2026, 2027, 2028]);
    expect(items.find(y => y.isCurrent)?.year).toBe(2026);
    expect(items[0].date.getFullYear()).toBe(2024);
  });

  it('pages years into decade blocks', () => {
    const { useYearsList } = inScope(() => useCalendar({}));
    const page = (n: number) => useYearsList({ fromYear: 2026, pageSize: 10, page: n }).value.map(y => y.year);

    expect(page(0)[0]).toBe(2020);
    expect(page(0)).toHaveLength(10);
    expect(page(1)[0]).toBe(2030);
    expect(page(-1)[0]).toBe(2010);
  });

  it('weekdays carry the full name for the header abbr', () => {
    const { useWeekdays } = inScope(() => useCalendar({ firstDayOfWeek: 1 }));
    const items = useWeekdays('iiiii').value;

    expect(items.map(w => w.label)).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S']);
    expect(items.map(w => w.abbr)).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
    expect(items.map(w => w.dayOfWeek)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(items.filter(w => w.isWeekend).map(w => w.dayOfWeek)).toEqual([6, 0]);
  });
});

describe('S9-10 — selection presets', () => {
  const presets = [
    { label: 'This week', value: [d(2026, 5, 14), d(2026, 5, 20)] },
    { label: 'Next 3 days', value: () => [d(2026, 5, 15), d(2026, 5, 17)] },
  ];
  const build = (global = {}) => inScope(() => useCalendar({ initialDate: d(2026, 5, 1), ...global })
    .useMonthlyCalendar({ mode: 'range', presets }));

  it('applies a preset by object and by label', () => {
    const cal = build();
    cal.applyPreset('This week');
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-14', '2026-06-20']);

    cal.applyPreset(presets[1]);
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-15', '2026-06-17']);
  });

  it('resolves a function preset when it is applied, not when it is declared', () => {
    let calls = 0;
    const cal = inScope(() => useCalendar({ initialDate: d(2026, 5, 1) }).useMonthlyCalendar({
      mode: 'single',
      presets: [{ label: 'Today', value: () => { calls++; return [d(2026, 5, 15)]; } }],
    }));

    expect(calls).toBe(0);
    cal.applyPreset('Today');
    expect(calls).toBe(1);
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-15']);
  });

  it('cannot smuggle a blocked date past validation', () => {
    const cal = build({ disabled: [d(2026, 5, 20)] });
    cal.applyPreset('This week');
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-14']);
  });

  it('ignores an unknown label and exposes the configured list', () => {
    const cal = build();
    cal.applyPreset('Nope');
    expect(cal.selectedDates.value).toHaveLength(0);
    expect(cal.presets.map(p => p.label)).toEqual(['This week', 'Next 3 days']);
  });
});
