import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useCalendar } from '../lib';

/** S5-01 — `v-model` must not lose the caller's value: a ref that already holds dates seeds
 *  the selection, an in-place mutation is picked up, and a selection is never truncated by
 *  what happens to be in the period cache. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

const ids = (dates: Date[]) => dates.map(d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);

describe('S5-01 — v-model destroys the caller value', () => {
  it('seeds the selection from a ref that already holds dates', () => {
    const model = ref<Date[]>([new Date(2026, 4, 10)]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
    expect(ids(model.value)).toEqual(['2026-05-10']);
  });

  it('seeds from a date in a month that was never navigated to', async () => {
    const model = ref<Date[]>([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model });

    model.value = [new Date(2027, 0, 15)];
    await nextTick();

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2027-01-15']);
    expect(ids(model.value)).toEqual(['2027-01-15']);
  });

  it('navigating does not clear the caller value', async () => {
    const model = ref<Date[]>([new Date(2026, 4, 10)]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model });

    cal.nextMonth();
    await nextTick();

    expect(ids(model.value)).toEqual(['2026-05-10']);
    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
  });

  it('keeps every selection when there are more than the cache holds', async () => {
    const model = ref<Date[]>([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'multiple', modelValue: model });

    for (let i = 0; i < 16; i++) {
      const target = new Date(2026, 4 + i, 15);
      const day = cal.gridDays.value.find(d => d.id === ids([target])[0]);
      if (day) { cal.selectMultiple(day); } else { cal.selectDate(target); }
      cal.nextMonth();
    }
    await nextTick();

    expect(cal.selectedDates.value).toHaveLength(16);
    expect(model.value).toHaveLength(16);
  });

  it('picks up an in-place mutation of the ref', async () => {
    const model = ref<Date[]>([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'multiple', modelValue: model });

    model.value.push(new Date(2026, 4, 10));
    await nextTick();

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
  });

  it('honours the mode cardinality when seeding, keeping the first N', () => {
    const model = ref<Date[]>([new Date(2026, 4, 10), new Date(2026, 4, 20)]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
  });

  it('an empty model at construction defers to preSelection and receives it', () => {
    const model = ref<Date[]>([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1), preSelection: new Date(2026, 4, 12) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-12']);
    expect(ids(model.value)).toEqual(['2026-05-12']);
  });

  it('a non-empty model at construction still wins over preSelection', () => {
    const model = ref<Date[]>([new Date(2026, 4, 20)]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1), preSelection: new Date(2026, 4, 12) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-20']);
  });

  it('a later clear of the model does clear the selection', async () => {
    const model = ref<Date[]>([new Date(2026, 4, 10)]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model });

    model.value = [];
    await nextTick();

    expect(cal.selectedDates.value.map(d => d.id)).toEqual([]);
  });

  it('the weekly calendar seeds the same way', () => {
    const model = ref<Date[]>([new Date(2026, 4, 6)]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 4) })
      .useWeeklyCalendar({ mode: 'single', modelValue: model });

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-06']);
  });
});
