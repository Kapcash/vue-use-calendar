import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { useCalendar } from '../lib';

/** S4-02 — `selectDate()` must evaluate the date against the calendar's own constraints,
 *  not against whatever happens to be in the state map. A day that is not currently
 *  rendered is not thereby enabled. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 5, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('S4-02 — selectDate bypasses disabled, minDate and maxDate for uncached days', () => {
  it('refuses a disabled date whose month has not been cached yet', () => {
    const cal = useCalendar({
      initialDate: new Date(2026, 5, 1),
      disabled: [new Date(2026, 8, 15)],
    }).useMonthlyCalendar({ mode: 'single' });

    cal.selectDate(new Date(2026, 8, 15));   // September not cached yet

    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);

    cal.nextMonth(); cal.nextMonth(); cal.nextMonth();
    const day = cal.gridDays.value.find(d => d.id === '2026-09-15')!;

    expect(day.state.disabled).toBe(true);
    expect(day.state.selected).toBe(false);
    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });

  it('refuses a date rejected by a disabled predicate', () => {
    const cal = useCalendar({
      initialDate: new Date(2026, 5, 1),
      disabled: (date: Date) => date.getDay() === 0,
    }).useMonthlyCalendar({ mode: 'single' });

    cal.selectDate(new Date(2026, 8, 13));   // a Sunday, September not cached

    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });

  it('refuses a date beyond maxDate', () => {
    const cal = useCalendar({
      initialDate: new Date(2026, 5, 1),
      maxDate: new Date(2026, 6, 31),
    }).useMonthlyCalendar({ mode: 'single' });

    cal.selectDate(new Date(2026, 8, 15));

    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });

  it('refuses a date before minDate', () => {
    const cal = useCalendar({
      initialDate: new Date(2026, 5, 1),
      minDate: new Date(2026, 5, 10),
    }).useMonthlyCalendar({ mode: 'single' });

    cal.selectDate(new Date(2026, 5, 3));

    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });

  it('still accepts a legitimate far-off date whose month is not cached', () => {
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1) })
      .useMonthlyCalendar({ mode: 'single' });

    cal.selectDate(new Date(2026, 8, 15));

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-09-15']);
  });
});
