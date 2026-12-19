import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { useCalendar } from '../lib';

/** S4-07 / D4-1 option A — `selectDate()` sets: calling it twice with the same date leaves
 *  that date selected. `toggleDate()` keeps the old click-like behaviour, and is what
 *  keyboard selection runs on. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 5, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('S4-07 — selectDate sets rather than toggles', () => {
  it('single mode: selecting the same date twice leaves it selected', () => {
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1) }).useMonthlyCalendar({ mode: 'single' });

    cal.selectDate(new Date(2026, 5, 10));
    cal.selectDate(new Date(2026, 5, 10));

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-10']);
  });

  it('single mode: selecting a different date replaces the selection', () => {
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1) }).useMonthlyCalendar({ mode: 'single' });

    cal.selectDate(new Date(2026, 5, 10));
    cal.selectDate(new Date(2026, 5, 12));

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-12']);
  });

  it('multiple mode: re-selecting a selected date does not remove it', () => {
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1) }).useMonthlyCalendar({ mode: 'multiple' });

    cal.selectDate(new Date(2026, 5, 10));
    cal.selectDate(new Date(2026, 5, 12));
    cal.selectDate(new Date(2026, 5, 10));

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-10', '2026-06-12']);
  });

  it('range mode: re-selecting an endpoint keeps the range intact', () => {
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1) }).useMonthlyCalendar({ mode: 'range' });

    cal.selectDate(new Date(2026, 5, 10));
    cal.selectDate(new Date(2026, 5, 14));
    cal.selectDate(new Date(2026, 5, 10));

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-10', '2026-06-14']);
  });

  it('a set that changes nothing does not fire onSelect', () => {
    const seen: string[][] = [];
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1) })
      .useMonthlyCalendar({ mode: 'single', onSelect: d => seen.push(d.map(x => x.id)) });

    cal.selectDate(new Date(2026, 5, 10));
    cal.selectDate(new Date(2026, 5, 10));

    expect(seen).toEqual([['2026-06-10']]);
  });

  it('still honours the constraints S4-02 added', () => {
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1), disabled: [new Date(2026, 8, 15)] })
      .useMonthlyCalendar({ mode: 'single' });

    cal.selectDate(new Date(2026, 8, 15));

    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });
});

describe('S4-07 — toggleDate keeps the click-like behaviour', () => {
  it('toggles a date off on the second call', () => {
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1) }).useMonthlyCalendar({ mode: 'single' });

    cal.toggleDate(new Date(2026, 5, 10));
    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-10']);

    cal.toggleDate(new Date(2026, 5, 10));
    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });

  it('honours the same constraints as selectDate', () => {
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1), disabled: [new Date(2026, 8, 15)] })
      .useMonthlyCalendar({ mode: 'single' });

    cal.toggleDate(new Date(2026, 8, 15));

    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });

  it('is available on the weekly calendar too', () => {
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1) }).useWeeklyCalendar({ mode: 'single' });

    cal.selectDate(new Date(2026, 5, 3));
    cal.selectDate(new Date(2026, 5, 3));
    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-03']);

    cal.toggleDate(new Date(2026, 5, 3));
    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });

  it('keyboard selectFocused still toggles, as a click does', () => {
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1) }).useMonthlyCalendar({ mode: 'single' });

    cal.focusedDayId.value = '2026-06-10';
    cal.selectFocused();
    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-10']);

    cal.selectFocused();
    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });
});
