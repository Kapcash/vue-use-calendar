import { describe, expect, it, vi } from 'vitest';
import { useCalendar } from '../lib/use-calendar';
import { weekIdFromDate, weekFromWeekId, yearFromWeekId } from '../lib/utils/week';

const mockToday = new Date(2026, 2, 8);

vi.setSystemTime(mockToday);

describe('navigation bounds', () => {
  describe('S1-01 — a calendar with no options navigates without limit', () => {
    it('enables both arrows on a zero-config monthly calendar', () => {
      const { useMonthlyCalendar } = useCalendar();
      const cal = useMonthlyCalendar();

      expect(cal.nextMonthEnabled.value).toBe(true);
      expect(cal.prevMonthEnabled.value).toBe(true);
    });

    it('moves forward and backward on a zero-config monthly calendar', () => {
      const { useMonthlyCalendar } = useCalendar();
      const cal = useMonthlyCalendar();

      cal.nextMonth();
      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 3 });

      cal.prevMonth();
      cal.prevMonth();
      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 1 });
    });

    it('crosses years in both directions on a zero-config monthly calendar', () => {
      const { useMonthlyCalendar } = useCalendar();
      const cal = useMonthlyCalendar();

      for (let i = 0; i < 24; i++) { cal.prevMonth(); }
      expect(cal.currentMonthAndYear).toEqual({ year: 2024, month: 2 });

      for (let i = 0; i < 48; i++) { cal.nextMonth(); }
      expect(cal.currentMonthAndYear).toEqual({ year: 2028, month: 2 });
    });

    it('enables both arrows on a zero-config weekly calendar', () => {
      const { useWeeklyCalendar } = useCalendar();
      const cal = useWeeklyCalendar();

      expect(cal.nextWeekEnabled.value).toBe(true);
      expect(cal.prevWeekEnabled.value).toBe(true);
    });

    it('moves forward and backward on a zero-config weekly calendar', () => {
      const { useWeeklyCalendar } = useCalendar();
      const cal = useWeeklyCalendar();
      const startWeek = cal.currentWeekAndYear.weekNumber;

      cal.nextWeek();
      expect(cal.currentWeekAndYear.weekNumber).toBe(startWeek + 1);

      cal.prevWeek();
      cal.prevWeek();
      expect(cal.currentWeekAndYear.weekNumber).toBe(startWeek - 1);
    });
  });

  describe('S1-04 — minDate bounds backwards navigation', () => {
    it('lets a monthly calendar navigate back to minDate', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 4, 1),
        minDate: new Date(2020, 0, 1),
        maxDate: new Date(2026, 11, 31),
      });
      const cal = useMonthlyCalendar();

      expect(cal.prevMonthEnabled.value).toBe(true);

      for (let i = 0; i < 76; i++) { cal.prevMonth(); }
      expect(cal.currentMonthAndYear).toEqual({ year: 2020, month: 0 });
    });

    it('stops a monthly calendar at minDate', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 4, 1),
        minDate: new Date(2026, 3, 1),
      });
      const cal = useMonthlyCalendar();

      cal.prevMonth();
      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 3 });
      expect(cal.prevMonthEnabled.value).toBe(false);

      cal.prevMonth();
      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 3 });
    });

    it('stops a monthly calendar at maxDate', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 4, 1),
        maxDate: new Date(2026, 5, 30),
      });
      const cal = useMonthlyCalendar();

      cal.nextMonth();
      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 5 });
      expect(cal.nextMonthEnabled.value).toBe(false);

      cal.nextMonth();
      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 5 });
    });

    it('leaves a monthly calendar unbounded backwards when initialDate is set without minDate', () => {
      const { useMonthlyCalendar } = useCalendar({ initialDate: new Date(2026, 4, 1) });
      const cal = useMonthlyCalendar();

      expect(cal.prevMonthEnabled.value).toBe(true);

      for (let i = 0; i < 5; i++) { cal.prevMonth(); }
      expect(cal.currentMonthAndYear).toEqual({ year: 2025, month: 11 });
    });

    it('lets a weekly calendar navigate back to minDate and no further', () => {
      const { useWeeklyCalendar } = useCalendar({
        initialDate: new Date(2026, 4, 15),
        minDate: new Date(2026, 4, 1),
      });
      const cal = useWeeklyCalendar();

      expect(cal.prevWeekEnabled.value).toBe(true);

      for (let i = 0; i < 5; i++) { cal.prevWeek(); }
      expect(cal.currentWeek.value.days.some(d => d.date.getTime() === new Date(2026, 4, 1).getTime())).toBe(true);
      expect(cal.prevWeekEnabled.value).toBe(false);
    });

    it('leaves a weekly calendar unbounded backwards when initialDate is set without minDate', () => {
      const { useWeeklyCalendar } = useCalendar({ initialDate: new Date(2026, 4, 15) });
      const cal = useWeeklyCalendar();

      expect(cal.prevWeekEnabled.value).toBe(true);

      for (let i = 0; i < 10; i++) { cal.prevWeek(); }
      expect(cal.currentWeek.value.days[0].date.getTime()).toBeLessThan(new Date(2026, 2, 15).getTime());
    });
  });

  describe('S1-01 — `infinite` is a deprecated no-op; bounds come from minDate/maxDate', () => {
    it('keeps a monthly calendar bounded by maxDate even when infinite is true', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 4, 1),
        maxDate: new Date(2026, 5, 30),
      });
      const cal = useMonthlyCalendar({ infinite: true });

      cal.nextMonth();
      expect(cal.nextMonthEnabled.value).toBe(false);
      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 5 });
    });

    it('leaves a monthly calendar unbounded when infinite is false and no bounds are given', () => {
      const { useMonthlyCalendar } = useCalendar({ initialDate: new Date(2026, 4, 1) });
      const cal = useMonthlyCalendar({ infinite: false });

      expect(cal.nextMonthEnabled.value).toBe(true);
      expect(cal.prevMonthEnabled.value).toBe(true);
    });

    it('keeps a weekly calendar bounded by minDate even when infinite is true', () => {
      const { useWeeklyCalendar } = useCalendar({
        initialDate: new Date(2026, 4, 15),
        minDate: new Date(2026, 4, 11),
      });
      const cal = useWeeklyCalendar({ infinite: true });

      cal.prevWeek();
      expect(cal.prevWeekEnabled.value).toBe(false);
    });

    it('walks a weekly calendar up to maxDate and stops', () => {
      const maxDate = new Date(2026, 4, 29);
      const { useWeeklyCalendar } = useCalendar({ initialDate: new Date(2026, 4, 12), minDate: new Date(2026, 4, 12), maxDate });
      const cal = useWeeklyCalendar();

      expect(cal.prevWeekEnabled.value).toBe(false);
      expect(cal.nextWeekEnabled.value).toBe(true);

      cal.nextWeek();
      expect(cal.prevWeekEnabled.value).toBe(true);
      expect(cal.nextWeekEnabled.value).toBe(true);

      cal.nextWeek();
      expect(cal.nextWeekEnabled.value).toBe(false);

      cal.nextWeek();
      expect(cal.currentWeek.value.days.some(d => d.date.getTime() === maxDate.getTime())).toBe(true);
    });
  });

  describe('S1-05 — jumpTo honours the bounds that next/prev enforce', () => {
    it('clamps a monthly year jump past maxDate', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 5, 1),
        maxDate: new Date(2026, 7, 31),
      });
      const cal = useMonthlyCalendar();

      cal.currentMonthAndYear.year = 2030;

      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 7 });
      expect(cal.currentMonth.value).toMatchObject({ year: 2026, month: 7 });
    });

    it('clamps a monthly month jump past maxDate', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 5, 1),
        maxDate: new Date(2026, 7, 31),
      });
      const cal = useMonthlyCalendar();

      cal.currentMonthAndYear.month = 11;

      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 7 });
    });

    it('clamps a monthly jump before minDate', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 5, 1),
        minDate: new Date(2026, 3, 1),
      });
      const cal = useMonthlyCalendar();

      cal.currentMonthAndYear.year = 2020;

      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 3 });
    });

    it('leaves an in-range monthly jump alone', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 5, 1),
        minDate: new Date(2026, 3, 1),
        maxDate: new Date(2026, 7, 31),
      });
      const cal = useMonthlyCalendar();

      cal.currentMonthAndYear.month = 4;

      expect(cal.currentMonthAndYear).toEqual({ year: 2026, month: 4 });
    });

    it('leaves an unbounded monthly jump alone', () => {
      const { useMonthlyCalendar } = useCalendar({ initialDate: new Date(2026, 5, 1) });
      const cal = useMonthlyCalendar();

      cal.currentMonthAndYear.year = 2030;

      expect(cal.currentMonthAndYear).toEqual({ year: 2030, month: 5 });
    });

    it('clamps a weekly year jump past maxDate', () => {
      const { useWeeklyCalendar } = useCalendar({
        initialDate: new Date(2026, 5, 1),
        maxDate: new Date(2026, 7, 31),
      });
      const cal = useWeeklyCalendar();
      const maxWeek = weekIdFromDate(new Date(2026, 7, 31), { firstDayOfWeek: 0 });

      cal.currentWeekAndYear.year = 2030;

      expect(cal.currentWeekAndYear).toEqual({
        year: yearFromWeekId(maxWeek),
        weekNumber: weekFromWeekId(maxWeek),
      });
      expect(cal.currentWeek.value).toBeDefined();
    });
  });

  describe('S1-06 — the visible window is truncated at maxDate', () => {
    it('renders only the months within bounds', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 2, 1),
        maxDate: new Date(2026, 2, 31),
      });
      const cal = useMonthlyCalendar({ visibleMonths: 2 });

      expect(cal.visibleMonths.value).toHaveLength(1);
      expect(cal.visibleMonths.value[0]).toMatchObject({ year: 2026, month: 2 });
    });

    it('does not cache months past maxDate for the window', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 2, 1),
        maxDate: new Date(2026, 2, 31),
      });
      const cal = useMonthlyCalendar({ visibleMonths: 2 });

      expect(cal.months.value).toHaveLength(1);
    });

    it('truncates the window as it approaches maxDate', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 0, 1),
        maxDate: new Date(2026, 3, 30),
      });
      const cal = useMonthlyCalendar({ visibleMonths: 3 });

      expect(cal.visibleMonths.value.map(m => m.month)).toEqual([0, 1, 2]);

      cal.nextMonth();
      expect(cal.visibleMonths.value.map(m => m.month)).toEqual([1, 2, 3]);

      cal.nextMonth();
      expect(cal.visibleMonths.value.map(m => m.month)).toEqual([2, 3]);

      cal.nextMonth();
      expect(cal.visibleMonths.value.map(m => m.month)).toEqual([3]);
    });

    it('renders a full window when it fits', () => {
      const { useMonthlyCalendar } = useCalendar({
        initialDate: new Date(2026, 2, 1),
        maxDate: new Date(2026, 11, 31),
      });
      const cal = useMonthlyCalendar({ visibleMonths: 2 });

      expect(cal.visibleMonths.value.map(m => m.month)).toEqual([2, 3]);
    });

    it('renders only the weeks within bounds', () => {
      const { useWeeklyCalendar } = useCalendar({
        initialDate: new Date(2026, 4, 12),
        maxDate: new Date(2026, 4, 20),
      });
      const cal = useWeeklyCalendar({ visibleWeeks: 4 });

      expect(cal.visibleWeeks.value).toHaveLength(2);
    });
  });
});
