import { describe, expect, it, vi } from 'vitest';
import { useCalendar } from '../lib/use-calendar';

const mockToday = new Date(2026, 0, 1);

vi.setSystemTime(mockToday);

describe('S1-03 — the displayed period is never evicted', () => {
  it('keeps currentWeek defined when maxDate is three months out', () => {
    const { useWeeklyCalendar } = useCalendar({
      initialDate: new Date(2026, 0, 1),
      maxDate: new Date(2026, 3, 1),
    });
    const cal = useWeeklyCalendar();

    expect(cal.currentWeek.value).toBeDefined();
    expect(cal.currentWeek.value.days).toHaveLength(7);
  });

  it('keeps currentWeek defined when maxDate is a year out', () => {
    const { useWeeklyCalendar } = useCalendar({
      initialDate: new Date(2026, 0, 1),
      maxDate: new Date(2026, 11, 31),
    });
    const cal = useWeeklyCalendar();

    expect(cal.currentWeek.value).toBeDefined();
    expect(cal.currentWeek.value.days).toHaveLength(7);
  });

  it('keeps currentWeek defined while navigating across a long range', () => {
    const { useWeeklyCalendar } = useCalendar({
      initialDate: new Date(2026, 0, 1),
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
    const { useWeeklyCalendar } = useCalendar({ initialDate: new Date(2026, 0, 1) });
    const cal = useWeeklyCalendar({ visibleWeeks: 20 });

    expect(cal.visibleWeeks.value).toHaveLength(20);
  });

  it('keeps the whole visible window cached while navigating', () => {
    const { useWeeklyCalendar } = useCalendar({ initialDate: new Date(2026, 0, 1) });
    const cal = useWeeklyCalendar({ visibleWeeks: 20, weeksPerStep: 20 });

    cal.nextWeek();
    expect(cal.visibleWeeks.value).toHaveLength(20);

    cal.nextWeek();
    expect(cal.visibleWeeks.value).toHaveLength(20);
  });

  it('pre-generates a bounded range up to maxDate in full', () => {
    const { useWeeklyCalendar } = useCalendar({
      initialDate: new Date(2026, 0, 1),
      maxDate: new Date(2026, 2, 1),
    });
    const cal = useWeeklyCalendar();

    // Jan 1 2026 falls in the week of Dec 28; Mar 1 is itself a Sunday — 10 weeks, which
    // fits the period cache, so the whole range is still built eagerly.
    expect(cal.weeks.value).toHaveLength(10);
  });

  it('falls back to lazy generation when the range is wider than the cache', () => {
    const { useWeeklyCalendar } = useCalendar({
      initialDate: new Date(2026, 0, 1),
      maxDate: new Date(2026, 5, 30),
    });
    const cal = useWeeklyCalendar();

    // 27 weeks could never all stay cached, so building them eagerly was pure cost: they
    // were evicted as fast as they were made. D6-2 generates on demand instead.
    expect(cal.weeks.value.length).toBeLessThanOrEqual(13);

    // Navigation still works, and the cache stays bounded while doing it.
    for (let i = 0; i < 20; i++) { cal.nextWeek(); }
    expect(cal.weeks.value.length).toBeLessThanOrEqual(13);
    expect(cal.currentWeek.value).toBeDefined();
  });

  it('renders every month of a multi-month window', () => {
    const { useMonthlyCalendar } = useCalendar({ initialDate: new Date(2026, 0, 1) });
    const cal = useMonthlyCalendar({ visibleMonths: 20 });

    expect(cal.visibleMonths.value).toHaveLength(20);
  });
});
