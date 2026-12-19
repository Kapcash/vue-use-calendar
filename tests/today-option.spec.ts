import { describe, it, expect } from 'vitest';
import { ref } from 'vue';
import { useCalendar } from '../lib';

const labels = (list: { value: { label: string }[] }) => list.value.map(i => i.label);

/** S5-06 — SSR and client must be able to agree on what "today" is. The `today` option
 *  injects it; `new Date()` stays the default when it is absent.
 *  Deliberately no `vi.setSystemTime` here: these tests must hold against the real clock. */

describe('S5-06 — SSR and client render structurally different DOM', () => {
  it('anchors initialDate on the injected today', () => {
    const cal = useCalendar({ today: new Date(2026, 4, 31, 20) }).useMonthlyCalendar();

    expect(cal.currentMonthAndYear.year).toBe(2026);
    expect(cal.currentMonthAndYear.month).toBe(4);
  });

  it('two calendars given the same today agree, whatever the host clock says', () => {
    const today = new Date(2027, 2, 9, 13, 45);
    const a = useCalendar({ today }).useMonthlyCalendar();
    const b = useCalendar({ today }).useMonthlyCalendar();

    expect(a.currentMonth.value.days.map(d => d.id)).toEqual(b.currentMonth.value.days.map(d => d.id));
    expect(a.currentMonth.value.days.filter(d => d.isToday).map(d => d.id))
      .toEqual(['2027-03-09']);
  });

  it('isToday follows the injected value rather than the host clock', () => {
    const cal = useCalendar({ today: new Date(2026, 4, 20) }).useMonthlyCalendar();

    expect(cal.gridDays.value.find(d => d.id === '2026-05-20')!.isToday).toBe(true);
    expect(cal.gridDays.value.filter(d => d.isToday)).toHaveLength(1);
  });

  it('isToday tracks a reactive today', async () => {
    const today = ref(new Date(2026, 4, 20));
    const cal = useCalendar({ today, initialDate: new Date(2026, 4, 1) }).useMonthlyCalendar();

    expect(cal.gridDays.value.find(d => d.id === '2026-05-20')!.isToday).toBe(true);

    today.value = new Date(2026, 4, 21);

    expect(cal.gridDays.value.find(d => d.id === '2026-05-20')!.isToday).toBe(false);
    expect(cal.gridDays.value.find(d => d.id === '2026-05-21')!.isToday).toBe(true);
  });

  it('useYearsList starts from the injected year', () => {
    const years = useCalendar({ today: new Date(2031, 0, 1) }).useYearsList();

    expect(labels(years)[0]).toBe('2031');
  });

  it('the weekly calendar anchors on it too', () => {
    const cal = useCalendar({ today: new Date(2026, 4, 20) }).useWeeklyCalendar();

    expect(cal.currentWeek.value.days.map(d => d.id)).toContain('2026-05-20');
  });

  it('falls back to the host clock when the option is absent', () => {
    const now = new Date();
    const cal = useCalendar().useMonthlyCalendar();

    expect(cal.currentMonthAndYear.year).toBe(now.getFullYear());
    expect(cal.currentMonthAndYear.month).toBe(now.getMonth());
  });
});
