import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { useCalendar } from '../lib';

/** S4-05 — hover decoration belongs to the gesture, not to its outcome. A click the range
 *  constraints refuse must still reset the preview band, on every exit path. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

const hovered = (cal: { days: { value: Array<{ id: string; state: { hovered: boolean } }> } }) =>
  Array.from(new Set(cal.days.value.filter(d => d.state.hovered).map(d => d.id)));

describe('S4-05 — a rejected range click leaves the hover preview painted', () => {
  it('clears the hover band when minRange refuses the second endpoint', () => {
    const cal = useCalendar({ startOn: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'range', minRange: 5 });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    cal.listeners.selectRange(day('2026-05-10'));
    cal.listeners.hoverRange(day('2026-05-11'));
    cal.listeners.selectRange(day('2026-05-11'));   // rejected: length 2 < 5

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
    expect(day('2026-05-11').state.hovered).toBe(false);
    expect(hovered(cal)).toEqual([]);
  });

  it('clears the hover band when maxRange refuses the second endpoint', () => {
    const cal = useCalendar({ startOn: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'range', maxRange: 3 });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    cal.listeners.selectRange(day('2026-05-10'));
    cal.listeners.hoverRange(day('2026-05-11'));
    cal.listeners.selectRange(day('2026-05-15'));   // rejected: length 6 > 3

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
    expect(hovered(cal)).toEqual([]);
  });

  it('clears the hover band when the clicked day is disabled', () => {
    const cal = useCalendar({ startOn: new Date(2026, 4, 1), disabled: [new Date(2026, 4, 14)] })
      .useMonthlyCalendar({ mode: 'range' });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    cal.listeners.selectRange(day('2026-05-10'));
    cal.listeners.hoverRange(day('2026-05-12'));
    cal.listeners.selectRange(day('2026-05-14'));   // rejected: disabled

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
    expect(hovered(cal)).toEqual([]);
  });

  it('still clears the hover band on an accepted click', () => {
    const cal = useCalendar({ startOn: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'range' });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    cal.listeners.selectRange(day('2026-05-10'));
    cal.listeners.hoverRange(day('2026-05-12'));
    cal.listeners.selectRange(day('2026-05-12'));

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10', '2026-05-12']);
    expect(hovered(cal)).toEqual([]);
  });
});
