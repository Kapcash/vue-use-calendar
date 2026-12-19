import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { useCalendar } from '../lib';

/** S4-08 / D4-2 option B — decided behaviour, not a defect.
 *
 *  Each sub-composable built from one `useCalendar()` owns its own selection state. A monthly
 *  and a weekly view created from the same factory therefore select independently, and so do
 *  two monthly views. This is deliberate for 1.0: the selection constraints (`mode`, `minRange`,
 *  `maxRange`, `maxSelections`) live on the sub-composable options, so hoisting selection into
 *  `useCalendar()` would mean moving or reconciling all of them. `count` covers the common
 *  case of several views that should agree.
 *
 *  This test exists to pin the decision until it is documented (step 8). */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('S4-08 — sub-composables of one useCalendar() hold independent selections', () => {
  it('a monthly and a weekly view do not share a selection', () => {
    const { useMonthlyCalendar, useWeeklyCalendar } = useCalendar({ initialDate: new Date(2026, 4, 1) });
    const m = useMonthlyCalendar({ mode: 'single' });
    const w = useWeeklyCalendar({ mode: 'single' });

    m.selectSingle(m.gridDays.value.find(d => d.id === '2026-05-14')!);

    expect(m.selectedDates.value.map(d => d.id)).toEqual(['2026-05-14']);
    expect(w.selectedDates.value.map(d => d.id)).toEqual([]);
  });

  it('two monthly views from the same factory do not share a selection', () => {
    const { useMonthlyCalendar } = useCalendar({ initialDate: new Date(2026, 4, 1) });
    const a = useMonthlyCalendar({ mode: 'single' });
    const b = useMonthlyCalendar({ mode: 'single' });

    a.selectDate(new Date(2026, 4, 14));

    expect(a.selectedDates.value.map(d => d.id)).toEqual(['2026-05-14']);
    expect(b.selectedDates.value.map(d => d.id)).toEqual([]);
  });
});
