import { describe, it, expect, beforeAll, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { fr } from 'date-fns/locale';
import { useCalendar } from '../lib';
import type { CalendarOptions } from '../lib/types';

const d = (y: number, m: number, day: number) => new Date(y, m, day);
beforeAll(() => { vi.setSystemTime(d(2026, 5, 15)); });

function inScope<R>(fn: () => R): R { return effectScope().run(fn)!; }

/** Every `MaybeRefOrGetter` option must behave identically whether it is handed over as a
 *  plain value, a ref, or a getter. Nothing in the suite checked the ref and getter forms,
 *  which is why every finding in step 5 went unnoticed. */
function forms<V>(value: V): Array<[string, unknown]> {
  return [
    ['plain value', value],
    ['ref', ref(value as never)],
    ['getter', () => value],
  ];
}

type Probe = {
  option: string;
  value: unknown;
  /** What the option must produce, read through the public API. */
  read: (opts: CalendarOptions) => unknown;
  expected: unknown;
};

const probes: Probe[] = [
  {
    option: 'initialDate',
    value: d(2026, 2, 1),
    read: (o) => inScope(() => useCalendar(o).useMonthlyCalendar()).currentMonthAndYear.month,
    expected: 2,
  },
  {
    option: 'minDate',
    value: d(2026, 5, 1),
    read: (o) => inScope(() => useCalendar({ ...o, initialDate: d(2026, 5, 15) }).useMonthlyCalendar()).prevMonthEnabled.value,
    expected: false,
  },
  {
    option: 'maxDate',
    value: d(2026, 5, 30),
    read: (o) => inScope(() => useCalendar({ ...o, initialDate: d(2026, 5, 15) }).useMonthlyCalendar()).nextMonthEnabled.value,
    expected: false,
  },
  {
    option: 'disabled',
    value: [d(2026, 5, 10)],
    read: (o) => inScope(() => useCalendar(o).useMonthlyCalendar())
      .gridDays.value.find(x => x.id === '2026-06-10')?.state.disabled,
    expected: true,
  },
  {
    option: 'preSelection',
    value: [d(2026, 5, 12)],
    read: (o) => inScope(() => useCalendar(o).useMonthlyCalendar()).selectedDates.value.map(x => x.id),
    expected: ['2026-06-12'],
  },
  {
    option: 'firstDayOfWeek',
    value: 1,
    read: (o) => inScope(() => useCalendar(o).useMonthlyCalendar()).currentMonth.value.days[0].dayOfWeek,
    expected: 1,
  },
  {
    option: 'locale',
    value: fr,
    read: (o) => inScope(() => useCalendar(o).useMonthlyCalendar()).currentMonth.value.days[0].dayOfWeek,
    expected: 1,
  },
  {
    option: 'today',
    value: d(2026, 5, 20),
    read: (o) => inScope(() => useCalendar(o).useMonthlyCalendar())
      .gridDays.value.filter(x => x.isToday && !x.isPadding).map(x => x.id),
    expected: ['2026-06-20'],
  },
  {
    option: 'weekendDays',
    value: [5, 6],
    read: (o) => inScope(() => useCalendar(o).useMonthlyCalendar())
      .gridDays.value.find(x => x.id === '2026-06-05')?.isWeekend,
    expected: true,
  },
];

describe('S7-02 — every MaybeRefOrGetter option accepts all three forms', () => {
  for (const probe of probes) {
    describe(probe.option, () => {
      for (const [label, supplied] of forms(probe.value)) {
        it(`behaves identically as a ${label}`, () => {
          expect(probe.read({ [probe.option]: supplied } as CalendarOptions)).toEqual(probe.expected);
        });
      }
    });
  }
});

describe('S7-02 — a disabled predicate may close over a ref', () => {
  it('tracks the ref it closes over', async () => {
    const blocked = ref(10);
    const monthly = inScope(() => useCalendar({
      initialDate: d(2026, 5, 1),
      disabled: (date: Date) => date.getDate() === blocked.value,
    }).useMonthlyCalendar());

    const dayAt = (n: number) => monthly.gridDays.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`);
    expect(dayAt(10)!.state.disabled).toBe(true);
    expect(dayAt(11)!.state.disabled).toBe(false);

    blocked.value = 11;
    await Promise.resolve();

    expect(dayAt(10)!.state.disabled).toBe(false);
    expect(dayAt(11)!.state.disabled).toBe(true);
  });
});
