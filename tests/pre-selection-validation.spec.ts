import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { useCalendar } from '../lib';

/** S4-06 — a calendar must not open in a state the user could never reach by clicking:
 *  pre-selected dates are filtered through the disabled constraints and truncated to the
 *  mode's cardinality, keeping the first N as written. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 5, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('S4-06 — preSelection bypasses disabled and the mode cardinality', () => {
  it('drops a pre-selected date that is disabled', () => {
    const cal = useCalendar({ disabled: [new Date(2026, 5, 14)], preSelection: new Date(2026, 5, 14) })
      .useMonthlyCalendar();
    const day = (id: string) => cal.gridDays.value.find(d => d.id === id)!;

    expect(day('2026-06-14').state.disabled).toBe(true);
    expect(day('2026-06-14').state.selected).toBe(false);
    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });

  it('drops a pre-selected date outside minDate/maxDate', () => {
    const cal = useCalendar({
      minDate: new Date(2026, 5, 10),
      maxDate: new Date(2026, 5, 20),
      preSelection: [new Date(2026, 5, 5), new Date(2026, 5, 15), new Date(2026, 5, 25)],
    }).useMonthlyCalendar({ mode: 'multiple' });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-15']);
  });

  it('drops a pre-selected date refused by a disabled predicate', () => {
    const cal = useCalendar({
      disabled: (date: Date) => date.getDay() === 0,
      preSelection: [new Date(2026, 5, 7), new Date(2026, 5, 8)],
    }).useMonthlyCalendar({ mode: 'multiple' });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-08']);
  });

  it('single mode keeps the first pre-selected date only', () => {
    const cal = useCalendar({ preSelection: [new Date(2026, 5, 5), new Date(2026, 5, 10), new Date(2026, 5, 15)] })
      .useMonthlyCalendar({ mode: 'single' });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-05']);
  });

  it('range mode keeps the first two, and they read as a real range', () => {
    const cal = useCalendar({ preSelection: [new Date(2026, 5, 5), new Date(2026, 5, 10), new Date(2026, 5, 15)] })
      .useMonthlyCalendar({ mode: 'range' });
    const day = (id: string) => cal.gridDays.value.find(d => d.id === id)!;

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-05', '2026-06-10']);
    expect(day('2026-06-07').state.inRange).toBe(true);
    expect(day('2026-06-05').state.isRangeStart).toBe(true);
    expect(day('2026-06-10').state.isRangeEnd).toBe(true);
  });

  it('multiple mode truncates to maxSelections', () => {
    const cal = useCalendar({ preSelection: [new Date(2026, 5, 5), new Date(2026, 5, 10), new Date(2026, 5, 15)] })
      .useMonthlyCalendar({ mode: 'multiple', maxSelections: 2 });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-05', '2026-06-10']);
  });

  it('multiple mode with no maxSelections keeps them all', () => {
    const cal = useCalendar({ preSelection: [new Date(2026, 5, 5), new Date(2026, 5, 10), new Date(2026, 5, 15)] })
      .useMonthlyCalendar({ mode: 'multiple' });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-05', '2026-06-10', '2026-06-15']);
  });

  it('no mode keeps them all, but honours maxSelections when given', () => {
    const opts = { preSelection: [new Date(2026, 5, 5), new Date(2026, 5, 10), new Date(2026, 5, 15)] };

    const free = useCalendar(opts).useMonthlyCalendar();
    expect(free.selectedDates.value.map(d => d.id)).toEqual(['2026-06-05', '2026-06-10', '2026-06-15']);

    const capped = useCalendar(opts).useMonthlyCalendar({ maxSelections: 2 });
    expect(capped.selectedDates.value.map(d => d.id)).toEqual(['2026-06-05', '2026-06-10']);
  });

  it('deduplicates before truncating, so a repeated date does not eat the budget', () => {
    const cal = useCalendar({ preSelection: [new Date(2026, 5, 5), new Date(2026, 5, 5), new Date(2026, 5, 10)] })
      .useMonthlyCalendar({ mode: 'range' });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-05', '2026-06-10']);
  });

  it('the weekly calendar validates preSelection the same way', () => {
    const cal = useCalendar({
      disabled: [new Date(2026, 5, 5)],
      preSelection: [new Date(2026, 5, 5), new Date(2026, 5, 10), new Date(2026, 5, 11)],
    }).useWeeklyCalendar({ mode: 'single' });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-10']);
  });
});
