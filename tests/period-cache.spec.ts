import { describe, expect, it, vi } from 'vitest';
import { useCalendar } from '../lib/use-calendar';

const mockToday = new Date(2026, 0, 1);

vi.setSystemTime(mockToday);

describe('S1-03 — the displayed period is never evicted', () => {
  it('keeps currentWeek defined when maxDate is three months out', () => {
    const { useWeeklyCalendar } = useCalendar({
      startOn: new Date(2026, 0, 1),
      maxDate: new Date(2026, 3, 1),
    });
    const cal = useWeeklyCalendar();

    expect(cal.currentWeek.value).toBeDefined();
    expect(cal.currentWeek.value.days).toHaveLength(7);
  });

  it('keeps currentWeek defined when maxDate is a year out', () => {
    const { useWeeklyCalendar } = useCalendar({
      startOn: new Date(2026, 0, 1),
      maxDate: new Date(2026, 11, 31),
    });
    const cal = useWeeklyCalendar();

    expect(cal.currentWeek.value).toBeDefined();
    expect(cal.currentWeek.value.days).toHaveLength(7);
  });

  it('keeps currentWeek defined while navigating across a long range', () => {
    const { useWeeklyCalendar } = useCalendar({
      startOn: new Date(2026, 0, 1),
      maxDate: new Date(2026, 11, 31),
    });
    const cal = useWeeklyCalendar();

    for (let i = 0; i < 40; i++) {
      cal.nextWeek();
      expect(cal.currentWeek.value).toBeDefined();
      expect(cal.currentWeek.value.days).toHaveLength(7);
    }
  });

  it('renders every week of a multi-week window', () => {
    const { useWeeklyCalendar } = useCalendar({ startOn: new Date(2026, 0, 1) });
    const cal = useWeeklyCalendar({ count: 20 });

    expect(cal.visibleWeeks.value).toHaveLength(20);
  });

  it('keeps the whole visible window cached while navigating', () => {
    const { useWeeklyCalendar } = useCalendar({ startOn: new Date(2026, 0, 1) });
    const cal = useWeeklyCalendar({ count: 20, step: 20 });

    cal.nextWeek();
    expect(cal.visibleWeeks.value).toHaveLength(20);

    cal.nextWeek();
    expect(cal.visibleWeeks.value).toHaveLength(20);
  });

  it('keeps every pre-generated week cached up to maxDate', () => {
    const { useWeeklyCalendar } = useCalendar({
      startOn: new Date(2026, 0, 1),
      maxDate: new Date(2026, 5, 30),
    });
    const cal = useWeeklyCalendar();

    // Jan 1 2026 falls in the week of Dec 28; June 30 in the week of June 28 — 27 weeks.
    expect(cal.weeks.value).toHaveLength(27);
  });

  it('renders every month of a multi-month window', () => {
    const { useMonthlyCalendar } = useCalendar({ startOn: new Date(2026, 0, 1) });
    const cal = useMonthlyCalendar({ count: 20 });

    expect(cal.visibleMonths.value).toHaveLength(20);
  });
});
