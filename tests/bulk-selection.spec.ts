import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useCalendar } from '../lib';

/** S5-09 — the inbound modelValue sync applies the whole value at once instead of replaying
 *  `selectDate` per date, which collapsed a multi-date value to its last entry. The bulk
 *  primitive applies the same validation as a click: no laxer second way in. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

const fiveDays = [10, 11, 12, 13, 14].map(n => new Date(2026, 4, n));

describe('S5-09 — a multi-date modelValue collapses to one date', () => {
  it('keeps all five dates with no mode configured', async () => {
    const model = ref<Date[]>([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) }).useMonthlyCalendar({ modelValue: model });

    model.value = fiveDays;
    await nextTick();

    expect(cal.selectedDates.value.map(d => d.id)).toEqual([
      '2026-05-10', '2026-05-11', '2026-05-12', '2026-05-13', '2026-05-14',
    ]);
    expect(model.value).toHaveLength(5);
  });

  it('keeps all five dates in multiple mode', async () => {
    const model = ref<Date[]>([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'multiple', modelValue: model });

    model.value = fiveDays;
    await nextTick();

    expect(cal.selectedDates.value).toHaveLength(5);
  });

  it('applies the value in one commit, so onSelect never sees the empty intermediate', async () => {
    const model = ref<Date[]>([new Date(2026, 4, 1)]);
    const seen: number[] = [];
    useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'multiple', modelValue: model, onSelect: d => seen.push(d.length) });

    await nextTick();
    seen.length = 0;

    model.value = fiveDays;
    await nextTick();

    expect(seen).toEqual([5]);
  });

  it('drops disabled dates from an incoming value rather than accepting them', async () => {
    const model = ref<Date[]>([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1), disabled: [new Date(2026, 4, 12)] })
      .useMonthlyCalendar({ mode: 'multiple', modelValue: model });

    model.value = fiveDays;
    await nextTick();

    expect(cal.selectedDates.value.map(d => d.id)).toEqual([
      '2026-05-10', '2026-05-11', '2026-05-13', '2026-05-14',
    ]);
    expect(model.value).toHaveLength(4);
  });

  it('truncates an incoming value to maxSelections and converges the ref', async () => {
    const model = ref<Date[]>([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'multiple', maxSelections: 2, modelValue: model });

    model.value = fiveDays;
    await nextTick();

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10', '2026-05-11']);
    expect(model.value).toHaveLength(2);
  });

  it('the weekly calendar applies a multi-date value the same way', async () => {
    const model = ref<Date[]>([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 4) })
      .useWeeklyCalendar({ mode: 'multiple', modelValue: model });

    model.value = [new Date(2026, 4, 5), new Date(2026, 4, 6), new Date(2026, 4, 7)];
    await nextTick();

    expect(cal.selectedDates.value).toHaveLength(3);
  });
});
