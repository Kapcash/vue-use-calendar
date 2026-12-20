import { describe, it, expect, beforeAll, vi } from 'vitest';
import { effectScope } from 'vue';
import { useCalendar } from '../lib';

const d = (y: number, m: number, day: number) => new Date(y, m, day);
beforeAll(() => { vi.setSystemTime(d(2026, 5, 15)); });

function inScope<R>(fn: () => R): R { return effectScope().run(fn)!; }

const monthly = (opts = {}, global = {}) =>
  inScope(() => useCalendar({ initialDate: d(2026, 5, 15), ...global }).useMonthlyCalendar(opts));

describe('S7-05 — keyboard focus on the monthly calendar', () => {
  it('starts with no focus and lands on the tab stop, today', () => {
    const cal = monthly();
    expect(cal.focusedDayId.value).toBeNull();

    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-06-15');
  });

  it('with today out of view, the first press lands on the first enabled day', () => {
    const cal = monthly({}, { initialDate: d(2026, 6, 1), disabled: [d(2026, 6, 1)] });
    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-07-02');
  });

  it('left and right move by one day', () => {
    const cal = monthly();
    cal.moveFocus('right');
    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-06-16');
    cal.moveFocus('left');
    expect(cal.focusedDayId.value).toBe('2026-06-15');
  });

  it('up and down move by a whole week', () => {
    const cal = monthly();
    cal.moveFocus('right');
    cal.moveFocus('down');
    expect(cal.focusedDayId.value).toBe('2026-06-22');
    cal.moveFocus('down');
    expect(cal.focusedDayId.value).toBe('2026-06-29');
    cal.moveFocus('up');
    expect(cal.focusedDayId.value).toBe('2026-06-22');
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
    const landed = cal.gridDays.value.find(x => x.id === cal.focusedDayId.value);
    expect(landed?.state.disabled ?? false).toBe(false);
  });
});

describe('S7-05 — keyboard focus on the weekly calendar', () => {
  const weekly = (opts = {}) => inScope(() => useCalendar({ initialDate: d(2026, 5, 15) }).useWeeklyCalendar(opts));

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
    const day = (n: number) => cal.gridDays.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`)!;

    cal.selectRange(day(10));
    cal.hoverRange(day(20));
    const hovered = cal.gridDays.value.filter(x => x.state.hovered && !x.isPadding).map(x => x.id);
    expect(hovered).toEqual(['2026-06-11', '2026-06-12']);

    // A second endpoint beyond maxRange is refused outright.
    cal.selectRange(day(20));
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-10']);
    // And the refused gesture leaves no hover paint behind.
    expect(cal.gridDays.value.filter(x => x.state.hovered)).toHaveLength(0);
  });

  it('minRange refuses a range that is too short and keeps the anchor', () => {
    const cal = monthly({ mode: 'range', minRange: 5 });
    const day = (n: number) => cal.gridDays.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`)!;

    cal.selectRange(day(10));
    cal.selectRange(day(12));
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-10']);

    cal.selectRange(day(14));
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-10', '2026-06-14']);
  });

  it('maxSelections caps multiple mode and leaves earlier picks intact', () => {
    const cal = monthly({ mode: 'multiple', maxSelections: 2 });
    const day = (n: number) => cal.gridDays.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`)!;

    cal.selectMultiple(day(1));
    cal.selectMultiple(day(2));
    cal.selectMultiple(day(3));

    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-01', '2026-06-02']);
  });

  it('range decoration never appears in multiple mode', () => {
    const cal = monthly({ mode: 'multiple' });
    const day = (n: number) => cal.gridDays.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`)!;

    cal.selectMultiple(day(5));
    cal.selectMultiple(day(10));

    expect(cal.gridDays.value.filter(x => x.state.inRange)).toHaveLength(0);
    expect(cal.gridDays.value.filter(x => x.state.isRangeStart)).toHaveLength(0);
    expect(cal.gridDays.value.filter(x => x.state.isRangeEnd)).toHaveLength(0);
  });
});

describe('Keyboard focus starts from the tab stop and stays in view', () => {
  it('the first arrow press focuses the tab stop, where Tab put the user', () => {
    const cal = monthly();
    const tabStop = cal.gridDays.value.find(x => cal.dayAttrs(x).tabindex === 0)!;
    expect(tabStop.id).toBe('2026-06-15');

    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-06-15');
    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-06-16');
  });

  it('focus left behind by mouse navigation restarts from the new tab stop', () => {
    const cal = monthly();
    cal.focusToday();
    cal.next();
    cal.next();

    cal.moveFocus('right');
    expect(cal.currentMonthAndYear.month).toBe(7);
    expect(cal.focusedDayId.value).toBe('2026-08-01');
    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-08-02');
  });

  it('Enter right after Tab selects the tab stop, and never a day the view left', () => {
    const key = (k: string) => ({ key: k, shiftKey: false, preventDefault() {} }) as unknown as KeyboardEvent;

    const fresh = monthly({ mode: 'single' });
    fresh.onKeydown(key('Enter'));
    expect(fresh.selectedDates.value.map(x => x.id)).toEqual(['2026-06-15']);

    const moved = monthly({ mode: 'single' });
    moved.focusToday();
    moved.next();
    moved.selectFocused();
    expect(moved.selectedDates.value).toHaveLength(0);
    moved.onKeydown(key(' '));
    expect(moved.selectedDates.value.map(x => x.id)).toEqual(['2026-07-01']);
  });

  it('focusToday lands on the nearest day inside the bounds when today is outside them', () => {
    const late = monthly({}, { minDate: d(2026, 8, 1) });
    late.focusToday();
    expect(late.focusedDayId.value).toBe('2026-09-01');
    expect(late.currentMonthAndYear.month).toBe(8);

    const early = monthly({}, { maxDate: d(2026, 2, 31) });
    early.focusToday();
    expect(early.focusedDayId.value).toBe('2026-03-31');
    expect(early.currentMonthAndYear.month).toBe(2);
  });

  it('a day rendered twice has one tab stop and one focus marker, on its own month', () => {
    const cal = inScope(() => useCalendar({ today: d(2026, 5, 30) }).useMonthlyCalendar({ visibleMonths: 2 }));
    const rendered = cal.visibleMonths.value.flatMap(m => m.days);

    const stops = rendered.filter(x => cal.dayAttrs(x).tabindex === 0);
    expect(stops.map(x => [x.id, x.isPadding])).toEqual([['2026-06-30', false]]);

    cal.focusToday();
    const marked = rendered.filter(x => cal.dayAttrs(x)['data-focused']);
    expect(marked.map(x => [x.id, x.isPadding])).toEqual([['2026-06-30', false]]);
  });
});
