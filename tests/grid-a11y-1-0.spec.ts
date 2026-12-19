import { describe, it, expect, beforeAll, vi } from 'vitest';
import { effectScope } from 'vue';
import { fr } from 'date-fns/locale';
import { useCalendar } from '../lib';

const d = (y: number, m: number, day: number) => new Date(y, m, day);
beforeAll(() => { vi.setSystemTime(d(2026, 5, 15)); });
function inScope<R>(fn: () => R): R { return effectScope().run(fn)!; }

const build = (opts = {}, global = {}) =>
  inScope(() => useCalendar({ initialDate: d(2026, 5, 1), ...global }).useMonthlyCalendar(opts));
const dayOf = (cal: ReturnType<typeof build>, n: number) =>
  cal.gridDays.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`)!;

describe('S9-09 — week rows', () => {
  it('splits the grid into rows of seven, each with its week number', () => {
    const cal = build();
    const weeks = cal.currentMonth.value.weeks;

    expect(weeks.every(w => w.days.length === 7)).toBe(true);
    expect(weeks.flatMap(w => w.days).map(x => x.id)).toEqual(cal.currentMonth.value.days.map(x => x.id));
    expect(weeks.every(w => typeof w.weekNumber === 'number' && w.weekNumber > 0)).toBe(true);
    expect(new Set(weeks.map(w => w.weekNumber)).size).toBe(weeks.length);
  });

  it('week numbers follow the configured numbering scheme', () => {
    // January 2027 opens on a Friday, so the two schemes genuinely disagree about the
    // first row: ISO calls it week 53 of 2026, the US scheme calls it week 1 of 2027.
    const jan = (global = {}) => inScope(() => useCalendar({ initialDate: d(2027, 0, 1), ...global })
      .useMonthlyCalendar()).currentMonth.value.weeks.map(w => w.weekNumber);

    expect(jan()[0]).toBe(1);
    expect(jan({ locale: fr })[0]).toBe(53);
  });

  it('fixedWeeks always produces six rows', () => {
    for (const month of [d(2026, 1, 1), d(2026, 4, 1), d(2026, 7, 1), d(2027, 0, 1)]) {
      const cal = inScope(() => useCalendar({ initialDate: month }).useMonthlyCalendar({ fixedWeeks: true }));
      expect(cal.currentMonth.value.weeks).toHaveLength(6);
      expect(cal.currentMonth.value.days).toHaveLength(42);
    }
  });

  it('without fixedWeeks the row count varies, as before', () => {
    const feb = inScope(() => useCalendar({ initialDate: d(2026, 1, 1) }).useMonthlyCalendar());
    const aug = inScope(() => useCalendar({ initialDate: d(2026, 7, 1) }).useMonthlyCalendar());
    expect(feb.currentMonth.value.weeks.length).not.toBe(aug.currentMonth.value.weeks.length);
  });

  it('exposes firstDayOfWeek so it need not be threaded back in', () => {
    expect(build().firstDayOfWeek.value).toBe(0);
    expect(build({}, { firstDayOfWeek: 1 }).firstDayOfWeek.value).toBe(1);
    expect(build({}, { locale: fr }).firstDayOfWeek.value).toBe(1);
  });
});

describe('S9-08 — Week.startMonth is honest', () => {
  it('names the month the week starts in', () => {
    const weekly = inScope(() => useCalendar({ initialDate: d(2026, 5, 30) }).useWeeklyCalendar());
    const week = weekly.currentWeek.value;
    expect(week.startMonth).toBe(week.days[0].date.getMonth());
  });
});

describe('S9-08 — period-neutral navigation', () => {
  it('monthly and weekly expose the same next/prev surface', () => {
    const monthly = build();
    const weekly = inScope(() => useCalendar({ initialDate: d(2026, 5, 1) }).useWeeklyCalendar());

    for (const cal of [monthly, weekly]) {
      expect(typeof cal.next).toBe('function');
      expect(typeof cal.prev).toBe('function');
      expect(cal.nextEnabled.value).toBe(true);
      expect(cal.prevEnabled.value).toBe(true);
    }

    const before = monthly.currentMonthAndYear.month;
    monthly.next();
    expect(monthly.currentMonthAndYear.month).not.toBe(before);
  });
});

describe('S9-06 — goToDate and goToToday', () => {
  it('brings an arbitrary date into view', () => {
    const cal = build();
    cal.goToDate(d(2027, 2, 9));
    expect(cal.currentMonthAndYear).toMatchObject({ month: 2, year: 2027 });
  });

  it('clamps to the configured bounds rather than escaping them', () => {
    const cal = build({}, { minDate: d(2026, 4, 1), maxDate: d(2026, 7, 31) });
    cal.goToDate(d(2030, 0, 1));
    expect(cal.currentMonthAndYear).toMatchObject({ month: 7, year: 2026 });
    cal.goToDate(d(2020, 0, 1));
    expect(cal.currentMonthAndYear).toMatchObject({ month: 4, year: 2026 });
  });

  it('goToToday returns to the calendar own today, not the host clock', () => {
    const cal = build({}, { today: d(2026, 9, 20) });
    cal.goToDate(d(2028, 0, 1));
    cal.goToToday();
    expect(cal.currentMonthAndYear).toMatchObject({ month: 9, year: 2026 });
  });

  it('works on the weekly composable too', () => {
    const weekly = inScope(() => useCalendar({ initialDate: d(2026, 0, 1) }).useWeeklyCalendar());
    weekly.goToDate(d(2026, 6, 15));
    expect(weekly.currentWeek.value.days.some(x => x.id === '2026-07-15')).toBe(true);
  });
});

describe('X-01 — focusToday honours the injected clock and moves the viewport', () => {
  it('focuses the calendar own today', () => {
    const cal = build({}, { today: d(2026, 5, 20) });
    cal.focusToday();
    expect(cal.focusedDayId.value).toBe('2026-06-20');
  });

  it('brings today into view rather than leaving focus off-screen', () => {
    const cal = inScope(() => useCalendar({ initialDate: d(2020, 0, 1), today: d(2026, 5, 20) }).useMonthlyCalendar());
    expect(cal.currentMonthAndYear).toMatchObject({ month: 0, year: 2020 });
    cal.focusToday();
    expect(cal.currentMonthAndYear).toMatchObject({ month: 5, year: 2026 });
    expect(cal.focusedDayId.value).toBe('2026-06-20');
  });
});

describe('S9-04 — the APG keyboard model', () => {
  const press = (cal: ReturnType<typeof build>, key: string, shiftKey = false) => {
    const event = { key, shiftKey, preventDefault: vi.fn() } as unknown as KeyboardEvent;
    cal.onKeydown(event);
    return event;
  };

  it('Home and End move to the ends of the week', () => {
    const cal = build();
    cal.focusToday();
    expect(cal.focusedDayId.value).toBe('2026-06-15');

    press(cal, 'Home');
    expect(cal.focusedDayId.value).toBe('2026-06-14'); // Sunday-start week
    press(cal, 'End');
    expect(cal.focusedDayId.value).toBe('2026-06-20');
  });

  it('PageUp and PageDown move a month', () => {
    const cal = build();
    cal.focusToday();
    press(cal, 'PageDown');
    expect(cal.focusedDayId.value).toBe('2026-07-15');
    press(cal, 'PageUp');
    expect(cal.focusedDayId.value).toBe('2026-06-15');
  });

  it('Shift+PageUp and Shift+PageDown move a year', () => {
    const cal = build();
    cal.focusToday();
    press(cal, 'PageDown', true);
    expect(cal.focusedDayId.value).toBe('2027-06-15');
    press(cal, 'PageUp', true);
    expect(cal.focusedDayId.value).toBe('2026-06-15');
  });

  it('Enter and Space select the focused day', () => {
    const cal = build({ mode: 'single' });
    cal.focusToday();
    press(cal, 'Enter');
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-15']);
    press(cal, ' ');
    expect(cal.selectedDates.value).toHaveLength(0);
  });

  it('swallows the keys the grid owns and leaves the rest alone', () => {
    const cal = build();
    cal.focusToday();
    expect(press(cal, 'ArrowRight').preventDefault).toHaveBeenCalled();
    expect(press(cal, 'Tab').preventDefault).not.toHaveBeenCalled();
    expect(press(cal, 'a').preventDefault).not.toHaveBeenCalled();
  });

  it('Up and Down keep the weekday column when skipping disabled days', () => {
    // The old skip loop advanced by one day, so Down from a Monday over a disabled day
    // landed on a Tuesday. It must land on the next available Monday instead.
    const cal = build({}, { disabled: [d(2026, 5, 15)] });
    cal.focusedDayId.value = '2026-06-08';
    const startColumn = new Date(2026, 5, 8).getDay();

    cal.moveFocus('down');
    const landed = new Date(cal.focusedDayId.value! + 'T00:00:00');
    expect(landed.getDay()).toBe(startColumn);
    expect(cal.focusedDayId.value).toBe('2026-06-22');
  });

  it('focus never leaves the allowed window', () => {
    const cal = build({}, { minDate: d(2026, 5, 1), maxDate: d(2026, 5, 30) });
    cal.focusedDayId.value = '2026-06-30';

    for (let i = 0; i < 5; i++) { cal.moveFocus('right'); }
    expect(cal.focusedDayId.value).toBe('2026-06-30');
    expect(cal.months.value).toHaveLength(1);
  });

  it('focus stays inside the rendered window, navigating when it has to', () => {
    const cal = build();
    cal.focusedDayId.value = '2026-06-30';
    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-07-01');
    expect(cal.currentMonthAndYear).toMatchObject({ month: 6, year: 2026 });
  });

  it('inverts Left and Right in RTL', () => {
    const cal = build({}, { direction: 'rtl' });
    cal.focusToday();
    cal.moveFocus('right');
    expect(cal.focusedDayId.value).toBe('2026-06-14');
    cal.moveFocus('left');
    expect(cal.focusedDayId.value).toBe('2026-06-15');
  });
});

describe('S9-03 — day attributes', () => {
  it('emits data attributes for every state', () => {
    const cal = build({ mode: 'range' }, { unavailable: [d(2026, 5, 20)] });
    cal.selectRange(dayOf(cal, 10));
    cal.selectRange(dayOf(cal, 14));

    const start = cal.dayAttrs(dayOf(cal, 10));
    expect(start['data-selected']).toBe(true);
    expect(start['data-range-start']).toBe(true);
    expect(start['aria-selected']).toBe(true);

    const middle = cal.dayAttrs(dayOf(cal, 12));
    expect(middle['data-in-range']).toBe(true);
    expect(middle['data-selected']).toBeUndefined();

    const unavailable = cal.dayAttrs(dayOf(cal, 20));
    expect(unavailable['data-unavailable']).toBe(true);
    expect(unavailable['aria-disabled']).toBe(true);
    expect(unavailable['data-disabled-reason']).toBe('unavailable');

    expect(cal.dayAttrs(dayOf(cal, 15))['data-today']).toBe(true);
    expect(cal.dayAttrs(dayOf(cal, 13))['data-weekend']).toBe(true);
  });

  it('marks padding days as outside the view', () => {
    const cal = build();
    const padding = cal.gridDays.value.find(x => x.isPadding)!;
    expect(cal.dayAttrs(padding)['data-outside-view']).toBe(true);
  });

  it('gives the grid exactly one tab stop', () => {
    const cal = build();
    const tabbable = cal.currentMonth.value.days.filter(x => cal.dayAttrs(x).tabindex === 0);
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0].isToday).toBe(true);

    cal.focusedDayId.value = '2026-06-22';
    const afterFocus = cal.currentMonth.value.days.filter(x => cal.dayAttrs(x).tabindex === 0);
    expect(afterFocus.map(x => x.id)).toEqual(['2026-06-22']);
  });

  it('gridLabel names the visible period under the locale', () => {
    expect(build().gridLabel.value).toBe('June 2026');
    expect(build({}, { locale: fr }).gridLabel.value).toBe('juin 2026');
    expect(build({ visibleMonths: 3 }).gridLabel.value).toBe('June 2026 – August 2026');

    const weekly = inScope(() => useCalendar({ initialDate: d(2026, 5, 15) }).useWeeklyCalendar());
    expect(weekly.gridLabel.value).toBe('14 Jun – 20 Jun 2026');
  });
});
