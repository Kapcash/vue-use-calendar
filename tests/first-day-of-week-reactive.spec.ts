import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useCalendar } from '../lib';
import type { FirstDayOfWeek } from '../lib/types';

const labels = (list: { value: { label: string }[] }) => list.value.map(i => i.label);

/** S5-04 — a `firstDayOfWeek` change reshapes the grid. Every cached period was generated
 *  under the old week start, so the cache must be discarded rather than left half-converted. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('S5-04 — a firstDayOfWeek change leaves the cache split-brained', () => {
  it('every cached month is regenerated under the new week start', async () => {
    const firstDayOfWeek = ref<FirstDayOfWeek>(0);
    const { useMonthlyCalendar, useWeekdays } = useCalendar({ initialDate: new Date(2026, 4, 1), firstDayOfWeek });
    const cal = useMonthlyCalendar();
    const weekdays = useWeekdays();

    cal.nextMonth(); cal.nextMonth(); cal.prevMonth();
    expect(cal.months.value.every(m => m.days[0].dayOfWeek === 0)).toBe(true);

    firstDayOfWeek.value = 1;
    await nextTick();

    expect(labels(weekdays)[0]).toBe('M');
    expect(cal.months.value.every(m => m.days[0].dayOfWeek === 1)).toBe(true);
  });

  it('the weekly calendar survives the change and shows the right week', async () => {
    const firstDayOfWeek = ref<FirstDayOfWeek>(0);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 6), firstDayOfWeek }).useWeeklyCalendar();

    expect(cal.currentWeek.value.days[0].dayOfWeek).toBe(0);
    expect(cal.currentWeek.value.days.map(d => d.id)).toContain('2026-05-06');

    firstDayOfWeek.value = 1;
    await nextTick();

    expect(cal.currentWeek.value).toBeDefined();
    expect(cal.currentWeek.value.days[0].dayOfWeek).toBe(1);
    expect(cal.currentWeek.value.days.map(d => d.id)).toContain('2026-05-06');
    expect(cal.weeks.value.every(w => w.days[0].dayOfWeek === 1)).toBe(true);
  });

  it('the weekly calendar still navigates after the change', async () => {
    const firstDayOfWeek = ref<FirstDayOfWeek>(0);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 6), firstDayOfWeek }).useWeeklyCalendar();

    firstDayOfWeek.value = 1;
    await nextTick();

    cal.nextWeek();
    expect(cal.currentWeek.value.days.map(d => d.id)).toContain('2026-05-13');
    cal.prevWeek();
    expect(cal.currentWeek.value.days.map(d => d.id)).toContain('2026-05-06');
  });

  it('does not yank a user who has navigated away back to initialDate', async () => {
    const firstDayOfWeek = ref<FirstDayOfWeek>(0);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 6), firstDayOfWeek }).useWeeklyCalendar();

    cal.nextWeek(); cal.nextWeek();
    expect(cal.currentWeek.value.days.map(d => d.id)).toContain('2026-05-20');

    firstDayOfWeek.value = 1;
    await nextTick();

    expect(cal.currentWeek.value.days.map(d => d.id)).toContain('2026-05-20');
    expect(cal.currentWeek.value.days[0].dayOfWeek).toBe(1);
  });

  it('a selection survives the change', async () => {
    const firstDayOfWeek = ref<FirstDayOfWeek>(0);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1), firstDayOfWeek })
      .useMonthlyCalendar({ mode: 'single' });

    cal.select(cal.gridDays.value.find(d => d.id === '2026-05-10')!);

    firstDayOfWeek.value = 1;
    await nextTick();

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
    expect(cal.gridDays.value.find(d => d.id === '2026-05-10')!.state.selected).toBe(true);
  });

  it('a weekly selection survives the change', async () => {
    const firstDayOfWeek = ref<FirstDayOfWeek>(0);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 6), firstDayOfWeek })
      .useWeeklyCalendar({ mode: 'single' });

    cal.select(cal.gridDays.value.find(d => d.id === '2026-05-06')!);

    firstDayOfWeek.value = 1;
    await nextTick();

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-06']);
    expect(cal.gridDays.value.find(d => d.id === '2026-05-06')!.state.selected).toBe(true);
  });
});
