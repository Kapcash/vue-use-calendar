import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { useCalendar } from '../lib';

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
  return useCalendar({ startOn: new Date(2026, 5, 1) }).useMonthlyCalendar(opts);
}

function weekly (opts: Parameters<ReturnType<typeof useCalendar>['useWeeklyCalendar']>[0]) {
  return useCalendar({ startOn: new Date(2026, 5, 1) }).useWeeklyCalendar(opts);
}

describe('S2-03 — `count` is normalised to a positive integer', () => {
  it.each([0, -1, NaN, Infinity])('monthly count: %s falls back to one month', (count) => {
    const cal = monthly({ count, infinite: true });

    expect(cal.currentMonth.value).toBeDefined();
    expect(cal.months.value.length).toBeGreaterThanOrEqual(1);
    expect(cal.visibleMonths.value).toHaveLength(1);
    expect(warn).toHaveBeenCalled();
  });

  it('monthly count: 2.5 is floored to 2', () => {
    const cal = monthly({ count: 2.5, infinite: true });

    expect(cal.visibleMonths.value).toHaveLength(2);
    expect(warn).toHaveBeenCalled();
  });

  it('monthly count: 2 is left alone and does not warn', () => {
    const cal = monthly({ count: 2, infinite: true });

    expect(cal.visibleMonths.value).toHaveLength(2);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([0, -1])('weekly count: %s falls back to one week', (count) => {
    const cal = weekly({ count, infinite: true });

    expect(cal.currentWeek.value).toBeDefined();
    expect(cal.visibleWeeks.value).toHaveLength(1);
    expect(warn).toHaveBeenCalled();
  });
});

describe('S2-04 — `step` is normalised to a positive integer', () => {
  it.each([0, -1, NaN])('monthly step: %s still advances one month', (step) => {
    const cal = monthly({ step, infinite: true });
    const before = cal.currentMonthAndYear.month;

    cal.nextMonth();

    expect(cal.currentMonthAndYear.month).toBe((before + 1) % 12);
    expect(cal.nextMonthEnabled.value).toBe(true);
    expect(warn).toHaveBeenCalled();
  });

  it('monthly step: 2.7 is floored to 2', () => {
    const cal = monthly({ step: 2.7, infinite: true });
    const before = cal.currentMonthAndYear.month;

    cal.nextMonth();

    expect(cal.currentMonthAndYear.month).toBe((before + 2) % 12);
    expect(warn).toHaveBeenCalled();
  });

  it('weekly step: 0 still advances one week', () => {
    const cal = weekly({ step: 0, infinite: true });
    const before = cal.currentWeekAndYear.weekNumber;

    cal.nextWeek();

    expect(cal.currentWeekAndYear.weekNumber).toBe(before + 1);
    expect(warn).toHaveBeenCalled();
  });

  it('step: 1 does not warn', () => {
    monthly({ step: 1, infinite: true });

    expect(warn).not.toHaveBeenCalled();
  });
});
