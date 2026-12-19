import { describe, it, expect, beforeAll, vi } from 'vitest';
import { effectScope } from 'vue';
import { useCalendar } from '../lib';

const d = (y: number, m: number, day: number) => new Date(y, m, day);
beforeAll(() => { vi.setSystemTime(d(2026, 5, 15)); });

function inScope<R>(fn: () => R): R { return effectScope().run(fn)!; }

const monthly = (opts = {}, global = {}) =>
  inScope(() => useCalendar({ startOn: d(2026, 5, 15), ...global }).useMonthlyCalendar(opts));

describe('S7-05 — keyboard focus on the monthly calendar', () => {
  it('starts with no focus and lands on the first enabled day', () => {
    const cal = monthly();
    expect(cal.focusedDayId.value).toBeNull();

    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-06-01');
  });

  it('left and right move by one day', () => {
    const cal = monthly();
    cal.moveFocus('right');
    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-06-02');
    cal.moveFocus('left');
    expect(cal.focusedDayId.value).toBe('2026-06-01');
  });

  it('up and down move by a whole week', () => {
    const cal = monthly();
    cal.moveFocus('right');
    cal.moveFocus('down');
    expect(cal.focusedDayId.value).toBe('2026-06-08');
    cal.moveFocus('down');
    expect(cal.focusedDayId.value).toBe('2026-06-15');
    cal.moveFocus('up');
    expect(cal.focusedDayId.value).toBe('2026-06-08');
  });

  it('focusToday lands on today', () => {
    const cal = monthly();
    cal.focusToday();
    expect(cal.focusedDayId.value).toBe('2026-06-15');
  });

  it('selectFocused toggles the focused day, as a click does', () => {
    const cal = monthly({ mode: 'single' });
    cal.focusToday();
    cal.selectFocused();
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-15']);

    cal.selectFocused();
    expect(cal.selectedDates.value).toHaveLength(0);
  });

  it('selectFocused does nothing with no focus', () => {
    const cal = monthly({ mode: 'single' });
    cal.selectFocused();
    expect(cal.selectedDates.value).toHaveLength(0);
  });

  it('skips over a disabled day in the direction of travel', () => {
    const cal = monthly({}, { disabled: [d(2026, 5, 17), d(2026, 5, 18)] });
    cal.focusToday();
    expect(cal.focusedDayId.value).toBe('2026-06-15');
    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-06-16');
    cal.moveFocus('right');
    // 17 and 18 are disabled, so focus continues to 19.
    expect(cal.focusedDayId.value).toBe('2026-06-19');
  });

  it('terminates rather than hanging when everything is disabled', () => {
    const cal = monthly({}, { disabled: () => true });
    cal.moveFocus('right');
    // The skip loop is bounded; the only contract here is that it returns at all.
    expect(cal.focusedDayId.value).not.toBeUndefined();
  });

  it('moving past the end of the view navigates the calendar', () => {
    const cal = monthly();
    const startMonth = cal.currentMonthAndYear.month;
    cal.focusedDayId.value = '2026-06-30';
    cal.moveFocus('down');
    expect(cal.currentMonthAndYear.month).not.toBe(startMonth);
  });

  it('respects a minDate edge: focus does not land before the bound', () => {
    const cal = monthly({}, { minDate: d(2026, 5, 15) });
    cal.focusToday();
    cal.moveFocus('left');
    // 14 June is before minDate and therefore disabled, so focus must not rest on it.
    const landed = cal.days.value.find(x => x.id === cal.focusedDayId.value);
    expect(landed?.state.disabled ?? false).toBe(false);
  });
});

describe('S7-05 — keyboard focus on the weekly calendar', () => {
  const weekly = (opts = {}) => inScope(() => useCalendar({ startOn: d(2026, 5, 15) }).useWeeklyCalendar(opts));

  it('left and right move within the week', () => {
    const cal = weekly();
    cal.moveFocus('right');
    const first = cal.focusedDayId.value!;
    cal.moveFocus('right');
    expect(cal.focusedDayId.value).not.toBe(first);
  });

  it('down moves a week ahead and navigates the view', () => {
    const cal = weekly();
    cal.focusToday();
    expect(cal.focusedDayId.value).toBe('2026-06-15');
    cal.moveFocus('down');
    expect(cal.focusedDayId.value).toBe('2026-06-22');
  });

  it('up moves a week back', () => {
    const cal = weekly();
    cal.focusToday();
    cal.moveFocus('up');
    expect(cal.focusedDayId.value).toBe('2026-06-08');
  });

  it('selectFocused selects on the weekly calendar too', () => {
    const cal = weekly({ mode: 'single' });
    cal.focusToday();
    cal.selectFocused();
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-15']);
  });
});

describe('S7-05 — selection constraints combined with hover', () => {
  it('maxRange clamps the hover preview and the selection alike', () => {
    const cal = monthly({ mode: 'range', maxRange: 3 });
    const day = (n: number) => cal.days.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`)!;

    cal.listeners.selectRange(day(10));
    cal.listeners.hoverRange(day(20));
    const hovered = cal.days.value.filter(x => x.state.hovered && !x.otherMonth).map(x => x.id);
    expect(hovered).toEqual(['2026-06-11', '2026-06-12']);

    // A second endpoint beyond maxRange is refused outright.
    cal.listeners.selectRange(day(20));
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-10']);
    // And the refused gesture leaves no hover paint behind.
    expect(cal.days.value.filter(x => x.state.hovered)).toHaveLength(0);
  });

  it('minRange refuses a range that is too short and keeps the anchor', () => {
    const cal = monthly({ mode: 'range', minRange: 5 });
    const day = (n: number) => cal.days.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`)!;

    cal.listeners.selectRange(day(10));
    cal.listeners.selectRange(day(12));
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-10']);

    cal.listeners.selectRange(day(14));
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-10', '2026-06-14']);
  });

  it('maxSelections caps multiple mode and leaves earlier picks intact', () => {
    const cal = monthly({ mode: 'multiple', maxSelections: 2 });
    const day = (n: number) => cal.days.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`)!;

    cal.listeners.selectMultiple(day(1));
    cal.listeners.selectMultiple(day(2));
    cal.listeners.selectMultiple(day(3));

    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-01', '2026-06-02']);
  });

  it('range decoration never appears in multiple mode', () => {
    const cal = monthly({ mode: 'multiple' });
    const day = (n: number) => cal.days.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`)!;

    cal.listeners.selectMultiple(day(5));
    cal.listeners.selectMultiple(day(10));

    expect(cal.days.value.filter(x => x.state.between)).toHaveLength(0);
    expect(cal.days.value.filter(x => x.state.isRangeStart)).toHaveLength(0);
    expect(cal.days.value.filter(x => x.state.isRangeEnd)).toHaveLength(0);
  });
});
