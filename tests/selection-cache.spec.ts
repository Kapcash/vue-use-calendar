import { describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { useCalendar } from '../lib/use-calendar';
import { weekIdFromDate, weekFromWeekId, yearFromWeekId } from '../lib/utils/week';

const mockToday = new Date(2026, 4, 15);

vi.setSystemTime(mockToday);

describe('selection reaches selectedDates whatever is cached', () => {
  describe('S1-02 — selecting an otherMonth padding day', () => {
    it('reports a padding day in selectedDates', () => {
      const { useMonthlyCalendar } = useCalendar({ startOn: new Date(2026, 4, 1) });
      const cal = useMonthlyCalendar({ mode: 'single', fullWeeks: true });

      const padding = cal.days.value.find(d => d.otherMonth)!;
      expect(padding.id).toBe('2026-04-26');

      cal.listeners.selectSingle(padding);

      expect(padding.state.selected).toBe(true);
      expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-04-26']);
    });

    it('passes a padding day to the onSelect callback', () => {
      const onSelect = vi.fn();
      const { useMonthlyCalendar } = useCalendar({ startOn: new Date(2026, 4, 1) });
      const cal = useMonthlyCalendar({ mode: 'single', fullWeeks: true, onSelect });

      const padding = cal.days.value.find(d => d.otherMonth)!;
      cal.listeners.selectSingle(padding);

      expect(onSelect).toHaveBeenCalled();
      expect(onSelect.mock.lastCall![0].map((d: { id: string }) => d.id)).toEqual(['2026-04-26']);
    });

    it('reports a trailing padding day in selectedDates', () => {
      const { useMonthlyCalendar } = useCalendar({ startOn: new Date(2026, 4, 1) });
      const cal = useMonthlyCalendar({ mode: 'single', fullWeeks: true });

      const padding = cal.days.value.filter(d => d.otherMonth).at(-1)!;
      expect(padding.id).toBe('2026-06-06');

      cal.listeners.selectSingle(padding);

      expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-06-06']);
    });
  });

  describe('S1-02 — selecting a date whose period is not cached', () => {
    it('reports a monthly selection made outside the cached months', () => {
      const { useMonthlyCalendar } = useCalendar({ startOn: new Date(2026, 4, 1) });
      const cal = useMonthlyCalendar({ mode: 'single' });

      cal.selectDate(new Date(2026, 7, 3));

      expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-08-03']);
    });

    it('reports a weekly selection made outside the cached weeks', () => {
      const { useWeeklyCalendar } = useCalendar({ startOn: new Date(2026, 4, 15) });
      const cal = useWeeklyCalendar({ mode: 'single' });

      cal.selectDate(new Date(2026, 7, 3));

      expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-08-03']);
    });

    it('keeps a monthly selection marked once navigated to its month', async () => {
      const { useMonthlyCalendar } = useCalendar({ startOn: new Date(2026, 4, 1) });
      const cal = useMonthlyCalendar({ mode: 'single' });

      cal.selectDate(new Date(2026, 7, 3));
      expect(cal.selectedDates.value).toHaveLength(1);

      cal.currentMonthAndYear.month = 7;
      await nextTick();

      expect(cal.selectedDates.value).toHaveLength(1);
      expect(cal.currentMonth.value.days.find(d => d.id === '2026-08-03')!.state.selected).toBe(true);
    });

    it('keeps a weekly selection marked once navigated to its week', async () => {
      const { useWeeklyCalendar } = useCalendar({ startOn: new Date(2026, 4, 15) });
      const cal = useWeeklyCalendar({ mode: 'single' });

      const farDate = new Date(2026, 7, 3);
      cal.selectDate(farDate);
      expect(cal.selectedDates.value).toHaveLength(1);

      const farWeekId = weekIdFromDate(farDate, { firstDayOfWeek: 0 });
      cal.currentWeekAndYear.year = yearFromWeekId(farWeekId);
      cal.currentWeekAndYear.weekNumber = weekFromWeekId(farWeekId);
      await nextTick();

      expect(cal.selectedDates.value).toHaveLength(1);
      expect(cal.currentWeek.value.days.find(d => d.id === '2026-08-03')!.state.selected).toBe(true);
    });

    it('keeps selectedDates in chronological order', () => {
      const { useMonthlyCalendar } = useCalendar({ startOn: new Date(2026, 4, 1) });
      const cal = useMonthlyCalendar({ mode: 'multiple' });

      cal.selectDate(new Date(2026, 7, 3));
      cal.selectDate(new Date(2026, 4, 20));
      cal.selectDate(new Date(2026, 5, 9));

      expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-20', '2026-06-09', '2026-08-03']);
    });
  });
});
