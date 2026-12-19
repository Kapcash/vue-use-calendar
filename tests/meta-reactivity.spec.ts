import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useCalendar } from '../lib';
import { dayKey } from './meta-helpers';

/** S5-05 — `meta` must reflect the current value of whatever it reads, and two CalendarDay
 *  objects with the same id must carry equal meta however they were generated. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('S5-05 — meta is a one-shot snapshot', () => {
  it('reflects a ref that loads after construction', async () => {
    const prices = ref<Record<string, number>>({});
    const cal = useCalendar({ meta: (d: Date) => ({ price: prices.value[dayKey(d)] }) })
      .useMonthlyCalendar();
    const day = () => cal.gridDays.value.find(d => d.id === '2026-05-10')!;

    expect(day().meta.price).toBeUndefined();

    prices.value = { '2026-05-10': 199 };
    await nextTick();

    expect(day().meta.price).toBe(199);
  });

  it('gives the same value before and after the month leaves the cache', async () => {
    const prices = ref<Record<string, number>>({ '2026-05-10': 199 });
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1), meta: (d: Date) => ({ price: prices.value[dayKey(d)] }) })
      .useMonthlyCalendar();

    const before = cal.gridDays.value.find(d => d.id === '2026-05-10')!.meta;

    for (let i = 0; i < 20; i++) { cal.nextMonth(); }
    for (let i = 0; i < 20; i++) { cal.prevMonth(); }
    await nextTick();

    const after = cal.gridDays.value.find(d => d.id === '2026-05-10')!.meta;
    expect(after).toEqual(before);
    expect(after.price).toBe(199);
  });

  it('a day and its isPadding padding copy carry equal meta', () => {
    let n = 0;
    const cal = useCalendar({ initialDate: new Date(2026, 5, 1), meta: () => ({ n: n++ }) })
      .useMonthlyCalendar({ fullWeeks: true });
    cal.nextMonth();

    const copies = cal.gridDays.value.filter(d => d.id === '2026-07-01');
    expect(copies.length).toBeGreaterThan(1);
    expect(copies[0].meta).toEqual(copies[1].meta);
  });

  it('the monthly and weekly views of one useCalendar agree on meta', () => {
    let n = 0;
    const { useMonthlyCalendar, useWeeklyCalendar } = useCalendar({
      initialDate: new Date(2026, 4, 6),
      meta: () => ({ n: n++ }),
    });
    const m = useMonthlyCalendar();
    const w = useWeeklyCalendar();

    const fromMonth = m.gridDays.value.find(d => d.id === '2026-05-06')!.meta;
    const fromWeek = w.gridDays.value.find(d => d.id === '2026-05-06')!.meta;

    expect(fromWeek).toEqual(fromMonth);
  });

  it('two separate useCalendar instances keep their own meta', () => {
    const a = useCalendar({ initialDate: new Date(2026, 4, 1), meta: () => ({ who: 'a' }) }).useMonthlyCalendar();
    const b = useCalendar({ initialDate: new Date(2026, 4, 1), meta: () => ({ who: 'b' }) }).useMonthlyCalendar();

    expect(a.gridDays.value.find(d => d.id === '2026-05-10')!.meta).toEqual({ who: 'a' });
    expect(b.gridDays.value.find(d => d.id === '2026-05-10')!.meta).toEqual({ who: 'b' });
  });
});
