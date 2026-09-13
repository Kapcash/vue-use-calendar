import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { useCalendar } from '../lib';

/** S4-01 — range decoration (`between`, `isRangeStart`, `isRangeEnd`) must only be
 *  computed for calendars that are actually driving a range: `mode: 'range'`, or no
 *  mode at all (that variant exposes every handler, so the consumer may drive one by hand). */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('S4-01 — range decoration leaks into single and multiple mode', () => {
  it('multiple mode with two selections paints no between band and no endpoints', () => {
    const cal = useCalendar({ startOn: new Date(2026, 4, 1) }).useMonthlyCalendar({ mode: 'multiple' });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    cal.listeners.selectMultiple(day('2026-05-05'));
    cal.listeners.selectMultiple(day('2026-05-10'));

    expect(day('2026-05-05').state.selected).toBe(true);
    expect(day('2026-05-10').state.selected).toBe(true);

    expect(day('2026-05-07').state.between).toBe(false);
    expect(day('2026-05-05').state.isRangeStart).toBe(false);
    expect(day('2026-05-10').state.isRangeEnd).toBe(false);
  });

  it('single mode with two pre-selected dates paints no between band', () => {
    const cal = useCalendar({ preSelection: [new Date(2026, 5, 3), new Date(2026, 5, 9)] })
      .useMonthlyCalendar({ mode: 'single' });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    expect(day('2026-06-06').state.between).toBe(false);
  });

  it('range mode still paints the band and both endpoints', () => {
    const cal = useCalendar({ startOn: new Date(2026, 4, 1) }).useMonthlyCalendar({ mode: 'range' });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    cal.listeners.selectRange(day('2026-05-05'));
    cal.listeners.selectRange(day('2026-05-10'));

    expect(day('2026-05-07').state.between).toBe(true);
    expect(day('2026-05-05').state.isRangeStart).toBe(true);
    expect(day('2026-05-10').state.isRangeEnd).toBe(true);
  });

  it('no mode at all still paints the band, since every handler is exposed', () => {
    const cal = useCalendar({ startOn: new Date(2026, 4, 1) }).useMonthlyCalendar();
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    cal.listeners.selectRange(day('2026-05-05'));
    cal.listeners.selectRange(day('2026-05-10'));

    expect(day('2026-05-07').state.between).toBe(true);
    expect(day('2026-05-05').state.isRangeStart).toBe(true);
    expect(day('2026-05-10').state.isRangeEnd).toBe(true);
  });
});
