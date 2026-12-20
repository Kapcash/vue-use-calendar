import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { getWeek, getWeekYear } from 'date-fns';
import { effectScope } from 'vue';
import { useCalendar } from '../lib';

const labels = (list: { value: { label: string }[] }) => list.value.map(i => i.label);

/** Build inside an effect scope, the way a consumer does from `setup()`. Without one the
 *  composables warn that their effects can never be stopped, which would land in the
 *  `console.warn` spy these tests use to check option validation. */
function inScope<R>(build: () => R): R {
  return effectScope().run(build)!;
}

const mockToday = new Date(2026, 5, 15);

let warn: ReturnType<typeof vi.spyOn>;

beforeAll(() => {
  vi.setSystemTime(mockToday);
});

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  warn.mockRestore();
});

function monthly (opts: Parameters<ReturnType<typeof useCalendar>['useMonthlyCalendar']>[0]) {
  return inScope(() => useCalendar({ initialDate: new Date(2026, 5, 1) }).useMonthlyCalendar(opts));
}

function weekly (opts: Parameters<ReturnType<typeof useCalendar>['useWeeklyCalendar']>[0]) {
  return inScope(() => useCalendar({ initialDate: new Date(2026, 5, 1) }).useWeeklyCalendar(opts));
}

describe('S2-03 — the visible-period count is normalised to a positive integer', () => {
  it.each([0, -1, NaN, Infinity])('monthly visibleMonths: %s falls back to one month', (visibleMonths) => {
    const cal = monthly({ visibleMonths, infinite: true });

    expect(cal.currentMonth.value).toBeDefined();
    expect(cal.months.value.length).toBeGreaterThanOrEqual(1);
    expect(cal.visibleMonths.value).toHaveLength(1);
    expect(warn).toHaveBeenCalled();
  });

  it('monthly visibleMonths: 2.5 is floored to 2', () => {
    const cal = monthly({ visibleMonths: 2.5, infinite: true });

    expect(cal.visibleMonths.value).toHaveLength(2);
    expect(warn).toHaveBeenCalled();
  });

  it('monthly visibleMonths: 2 is left alone and does not warn', () => {
    const cal = monthly({ visibleMonths: 2, infinite: true });

    expect(cal.visibleMonths.value).toHaveLength(2);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([0, -1])('weekly visibleWeeks: %s falls back to one week', (visibleWeeks) => {
    const cal = weekly({ visibleWeeks, infinite: true });

    expect(cal.currentWeek.value).toBeDefined();
    expect(cal.visibleWeeks.value).toHaveLength(1);
    expect(warn).toHaveBeenCalled();
  });
});

describe('S2-04 — the navigation step is normalised to a positive integer', () => {
  it.each([0, -1, NaN])('monthly monthsPerStep: %s still advances one month', (monthsPerStep) => {
    const cal = monthly({ monthsPerStep, infinite: true });
    const before = cal.currentMonthAndYear.month;

    cal.next();

    expect(cal.currentMonthAndYear.month).toBe((before + 1) % 12);
    expect(cal.nextEnabled.value).toBe(true);
    expect(warn).toHaveBeenCalled();
  });

  it('monthly monthsPerStep: 2.7 is floored to 2', () => {
    const cal = monthly({ monthsPerStep: 2.7, infinite: true });
    const before = cal.currentMonthAndYear.month;

    cal.next();

    expect(cal.currentMonthAndYear.month).toBe((before + 2) % 12);
    expect(warn).toHaveBeenCalled();
  });

  it('weekly weeksPerStep: 0 still advances one week', () => {
    const cal = weekly({ weeksPerStep: 0, infinite: true });
    const before = cal.currentWeekAndYear.weekNumber;

    cal.next();

    expect(cal.currentWeekAndYear.weekNumber).toBe(before + 1);
    expect(warn).toHaveBeenCalled();
  });

  it('monthsPerStep: 1 does not warn', () => {
    monthly({ monthsPerStep: 1, infinite: true });

    expect(warn).not.toHaveBeenCalled();
  });
});

describe('S2-05 — `useYearsList` validates its numeric options', () => {
  function yearsList (opts: Parameters<ReturnType<typeof useCalendar>['useYearsList']>[0]) {
    return useCalendar({}).useYearsList(opts);
  }

  it.each([-3, 2.5, Infinity, NaN])('amount: %s does not throw', (amount) => {
    expect(() => yearsList({ amount }).value).not.toThrow();
  });

  it('amount: -3 yields no years', () => {
    expect(labels(yearsList({ amount: -3 }))).toEqual([]);
    expect(warn).toHaveBeenCalled();
  });

  it('amount: 2.5 is floored to 2 years', () => {
    expect(labels(yearsList({ amount: 2.5 }))).toEqual(['2026', '2027']);
    expect(warn).toHaveBeenCalled();
  });

  it('an explicit amount: 0 yields no years rather than the default 11', () => {
    expect(labels(yearsList({ amount: 0 }))).toEqual([]);
  });

  it('fromYear: 0 is honoured rather than falling back to the current year', () => {
    // 'uuuu' is the astronomical year: 'yyyy' renders year 0 as '0001' (1 BC, era numbering)
    expect(labels(yearsList({ fromYear: 0, amount: 2, format: 'uuuu' }))).toEqual(['0000', '0001']);
  });

  it('fromYear: -2, toYear: 0 does not generate thousands of entries', () => {
    const years = labels(yearsList({ fromYear: -2, toYear: 0 }));

    expect(years.length).toBeLessThanOrEqual(3);
  });

  it('a valid amount is left alone and does not warn', () => {
    expect(labels(yearsList({ amount: 3 }))).toEqual(['2026', '2027', '2028']);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('S2-06 — invalid date input names the option that was wrong', () => {
  it.each(['initialDate', 'minDate', 'maxDate'] as const)('%s: an unparseable string', (option) => {
    expect(() => useCalendar({ [option]: 'garbage' }).useMonthlyCalendar())
      .toThrowError(new RegExp(`\`${option}\`.*garbage`));
  });

  it.each(['initialDate', 'minDate', 'maxDate'] as const)('%s: an Invalid Date object', (option) => {
    expect(() => useCalendar({ [option]: new Date('garbage') }).useMonthlyCalendar())
      .toThrowError(new RegExp(`\`${option}\``));
  });

  it('disabled: an unparseable string names the option', () => {
    expect(() => useCalendar({ disabled: ['nope'] }).useMonthlyCalendar())
      .toThrowError(/`disabled`.*nope/);
  });

  it('preSelection: an unparseable date names the option', () => {
    expect(() => useCalendar({ preSelection: [new Date('garbage')] }).useMonthlyCalendar())
      .toThrowError(/`preSelection`/);
  });

  it.each([null, undefined, ''] as const)('%s stays graceful', (value) => {
    const nullish = value as unknown as undefined;
    expect(() => useCalendar({ initialDate: nullish, minDate: nullish, maxDate: nullish }).useMonthlyCalendar())
      .not.toThrow();
  });

  it('valid input is unaffected', () => {
    const cal = useCalendar({ initialDate: '2026-06-15' }).useMonthlyCalendar({ infinite: true });

    expect(cal.currentMonthAndYear.year).toBe(2026);
  });
});

describe('S2-07 — the currentWeekAndYear setters clamp to a valid week', () => {
  function weeklyCal () {
    return inScope(() => useCalendar({ initialDate: new Date(2026, 5, 1) }).useWeeklyCalendar({ infinite: true }));
  }

  /** The accessors and the rendered days must describe the same week. */
  function assertConsistent (cal: ReturnType<typeof weeklyCal>) {
    const firstDay = cal.currentWeek.value.days[0];
    expect(cal.currentWeek.value.weekNumber).toBe(cal.currentWeekAndYear.weekNumber);
    expect(getWeek(firstDay.date, { weekStartsOn: 0 })).toBe(cal.currentWeekAndYear.weekNumber);
    expect(getWeekYear(firstDay.date, { weekStartsOn: 0 })).toBe(cal.currentWeekAndYear.year);
  }

  it.each([99, 100, 54])('weekNumber = %s clamps to the last week of the year', (weekNumber) => {
    const cal = weeklyCal();
    cal.currentWeekAndYear.weekNumber = weekNumber;

    expect(cal.currentWeekAndYear.year).toBe(2026);
    expect(cal.currentWeekAndYear.weekNumber).toBeLessThanOrEqual(53);
    expect(cal.currentWeekAndYear.weekNumber).toBeGreaterThanOrEqual(52);
    assertConsistent(cal);
    expect(warn).toHaveBeenCalled();
  });

  it.each([0, -5])('weekNumber = %s clamps to the first week of the year', (weekNumber) => {
    const cal = weeklyCal();
    cal.currentWeekAndYear.weekNumber = weekNumber;

    expect(cal.currentWeekAndYear.year).toBe(2026);
    expect(cal.currentWeekAndYear.weekNumber).toBe(1);
    assertConsistent(cal);
    expect(warn).toHaveBeenCalled();
  });

  it('weekNumber = 2.7 is floored', () => {
    const cal = weeklyCal();
    cal.currentWeekAndYear.weekNumber = 2.7;

    expect(cal.currentWeekAndYear.weekNumber).toBe(2);
    assertConsistent(cal);
  });

  it('a valid weekNumber is left alone and does not warn', () => {
    const cal = weeklyCal();
    cal.currentWeekAndYear.weekNumber = 10;

    expect(cal.currentWeekAndYear.weekNumber).toBe(10);
    assertConsistent(cal);
    expect(warn).not.toHaveBeenCalled();
  });

  it('setting a year keeps the week valid for that year', () => {
    const cal = weeklyCal();
    cal.currentWeekAndYear.year = 2027;

    expect(cal.currentWeekAndYear.year).toBe(2027);
    assertConsistent(cal);
  });
});

describe('S2-08 — `maxRange` below one is rejected at the options boundary', () => {
  function rangeCal (maxRange: number) {
    const cal = inScope(() => useCalendar({ initialDate: new Date(2026, 5, 1) })
      .useMonthlyCalendar({ mode: 'range', maxRange, infinite: true }));
    const day = (iso: string) => cal.gridDays.value.find(d => d.id === iso)!;
    return { cal, day };
  }

  it.each([0, -1, 0.5])('maxRange: %s never highlights on the far side of the anchor', (maxRange) => {
    const { cal, day } = rangeCal(maxRange);

    cal.select(day('2026-06-10'));
    cal.hoverRange(day('2026-06-20'));

    expect(day('2026-06-09').state.hovered).toBe(false);
    expect(warn).toHaveBeenCalled();
  });

  it('maxRange: 0 behaves as a one-day range', () => {
    const { cal, day } = rangeCal(0);

    cal.select(day('2026-06-10'));
    cal.hoverRange(day('2026-06-20'));

    expect(day('2026-06-10').state.hovered).toBe(true);
    expect(day('2026-06-11').state.hovered).toBe(false);
  });

  it('a valid maxRange is left alone and does not warn', () => {
    const { cal, day } = rangeCal(3);

    cal.select(day('2026-06-10'));
    cal.hoverRange(day('2026-06-20'));

    expect(day('2026-06-12').state.hovered).toBe(true);
    expect(day('2026-06-13').state.hovered).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('Window and step warnings name the option the consumer passed', () => {
  it.each([
    ['visibleMonths', () => monthly({ visibleMonths: 0 })],
    ['monthsPerStep', () => monthly({ monthsPerStep: -2 })],
    ['visibleWeeks', () => weekly({ visibleWeeks: 0 })],
    ['weeksPerStep', () => weekly({ weeksPerStep: 1.5 })],
  ])('%s', (option, build) => {
    build();
    const messages = warn.mock.calls.map(call => String(call[0]));
    expect(messages.some(m => m.includes(`\`${option}\``))).toBe(true);
    expect(messages.some(m => m.includes('`count`') || m.includes('`step`'))).toBe(false);
  });
});
