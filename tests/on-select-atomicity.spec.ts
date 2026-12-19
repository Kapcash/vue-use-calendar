import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { useCalendar } from '../lib';
import type { CalendarDay } from '../lib/types';
import type { SelectionHandlers } from '../lib/types';

/** S4-03 / S4-04 — a selection change must reach `onSelect` once, as a finished state.
 *  The two are one root cause seen from both sides: the id-set change and the per-day
 *  `state` writes must land together, and only then may observers run. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

const snapshot = (days: Array<CalendarDay>) => days.map(d => ({
  id: d.id,
  selected: d.state.selected,
  isRangeStart: d.state.isRangeStart,
  isRangeEnd: d.state.isRangeEnd,
}));

describe('S4-03 — onSelect fires once per click, never with an intermediate state', () => {
  it('single mode emits one payload per click', () => {
    const seen: string[][] = [];
    const cal = useCalendar({ startOn: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', onSelect: d => seen.push(d.map(x => x.id)) });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    (cal.listeners as SelectionHandlers<unknown>).selectSingle(day('2026-05-10'));
    (cal.listeners as SelectionHandlers<unknown>).selectSingle(day('2026-05-15'));

    expect(seen).toEqual([['2026-05-10'], ['2026-05-15']]);
  });

  it('range mode emits once on the click that restarts a range', () => {
    const seen: string[][] = [];
    const cal = useCalendar({ startOn: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'range', onSelect: d => seen.push(d.map(x => x.id)) });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    cal.listeners.selectRange(day('2026-05-05'));
    cal.listeners.selectRange(day('2026-05-09'));
    cal.listeners.selectRange(day('2026-05-12'));

    expect(seen).toEqual([
      ['2026-05-05'],
      ['2026-05-05', '2026-05-09'],
      ['2026-05-12'],
    ]);
  });

  it('multiple mode emits one payload per click', () => {
    const seen: string[][] = [];
    const cal = useCalendar({ startOn: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'multiple', onSelect: d => seen.push(d.map(x => x.id)) });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    cal.listeners.selectMultiple(day('2026-05-05'));
    cal.listeners.selectMultiple(day('2026-05-09'));
    cal.listeners.selectMultiple(day('2026-05-05'));

    expect(seen).toEqual([
      ['2026-05-05'],
      ['2026-05-05', '2026-05-09'],
      ['2026-05-09'],
    ]);
  });

  it('a click that changes nothing does not emit', () => {
    const seen: string[][] = [];
    const cal = useCalendar({ startOn: new Date(2026, 4, 1), disabled: [new Date(2026, 4, 20)] })
      .useMonthlyCalendar({ mode: 'single', onSelect: d => seen.push(d.map(x => x.id)) });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    (cal.listeners as SelectionHandlers<unknown>).selectSingle(day('2026-05-20'));   // disabled

    expect(seen).toEqual([]);
  });
});

describe('S4-04 — onSelect payloads carry fully applied state', () => {
  it('every day in a range payload reads selected: true, with both endpoints flagged', () => {
    const payloads: ReturnType<typeof snapshot>[] = [];
    const cal = useCalendar({ startOn: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'range', onSelect: d => payloads.push(snapshot(d)) });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    cal.listeners.selectRange(day('2026-05-05'));
    cal.listeners.selectRange(day('2026-05-09'));

    expect(payloads[1]).toEqual([
      { id: '2026-05-05', selected: true, isRangeStart: true, isRangeEnd: false },
      { id: '2026-05-09', selected: true, isRangeStart: false, isRangeEnd: true },
    ]);
  });

  it('no day outside the payload reads selected: true', () => {
    const outside: string[][] = [];
    let cal!: ReturnType<ReturnType<typeof useCalendar>['useMonthlyCalendar']>;
    cal = useCalendar({ startOn: new Date(2026, 4, 1) })
      .useMonthlyCalendar({
        mode: 'single',
        onSelect: (days) => {
          const inPayload = new Set(days.map(d => d.id));
          outside.push(cal.days.value.filter(d => d.state.selected && !inPayload.has(d.id)).map(d => d.id));
          expect(days.every(d => d.state.selected)).toBe(true);
        },
      });
    const day = (id: string) => cal.days.value.find(d => d.id === id)!;

    (cal.listeners as SelectionHandlers<unknown>).selectSingle(day('2026-05-10'));
    (cal.listeners as SelectionHandlers<unknown>).selectSingle(day('2026-05-15'));

    expect(outside).toEqual([[], []]);
  });
});
