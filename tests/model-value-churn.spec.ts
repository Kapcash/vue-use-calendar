import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { computed, nextTick, ref } from 'vue';
import { useCalendar } from '../lib';

/** S5-02 — navigation is not a selection change. Paging the calendar must not emit
 *  `update:modelValue` and must not round-trip through the inbound watcher. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

function countingModel(initial: Date[] = []) {
  const raw = ref<Date[]>(initial);
  const writes = { count: 0 };
  const model = computed({
    get: () => raw.value,
    set: (v: Date[]) => { writes.count++; raw.value = v; },
  });
  return { model, writes, raw };
}

describe('S5-02 — paging emits update:modelValue and momentarily clears the selection', () => {
  it('nextMonth with a stable selection produces zero onSelect calls and zero writes', async () => {
    const { model, writes } = countingModel([new Date(2026, 4, 10)]);
    const seen: string[][] = [];
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model, onSelect: d => seen.push(d.map(x => x.id)) });

    await nextTick();
    seen.length = 0;
    writes.count = 0;

    cal.nextMonth();
    cal.nextMonth();
    cal.prevMonth();
    await nextTick();

    expect(seen).toEqual([]);
    expect(writes.count).toBe(0);
    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
  });

  it('one click with modelValue attached produces exactly one onSelect call', async () => {
    const { model } = countingModel([]);
    const seen: string[][] = [];
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model, onSelect: d => seen.push(d.map(x => x.id)) });

    await nextTick();
    seen.length = 0;

    cal.selectSingle(cal.gridDays.value.find(d => d.id === '2026-05-10')!);
    await nextTick();

    expect(seen).toEqual([['2026-05-10']]);
  });

  it('one click writes the model exactly once', async () => {
    const { model, writes, raw } = countingModel([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model });

    await nextTick();
    writes.count = 0;

    cal.selectSingle(cal.gridDays.value.find(d => d.id === '2026-05-10')!);
    await nextTick();

    expect(writes.count).toBe(1);
    expect(raw.value).toHaveLength(1);
  });

  it('does not rewrite the model when the incoming value already matches', async () => {
    const { model, writes } = countingModel([]);
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model });

    cal.selectSingle(cal.gridDays.value.find(d => d.id === '2026-05-10')!);
    await nextTick();
    writes.count = 0;

    model.value = [new Date(2026, 4, 10)];
    await nextTick();

    // 1 = the consumer's own assignment. The library must not write back on top of it.
    expect(writes.count).toBe(1);
    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
  });

  it('the weekly calendar does not churn on navigation either', async () => {
    const { model, writes } = countingModel([new Date(2026, 4, 6)]);
    const seen: string[][] = [];
    const cal = useCalendar({ initialDate: new Date(2026, 4, 4) })
      .useWeeklyCalendar({ mode: 'single', modelValue: model, onSelect: d => seen.push(d.map(x => x.id)) });

    await nextTick();
    seen.length = 0;
    writes.count = 0;

    cal.nextWeek();
    cal.nextWeek();
    await nextTick();

    expect(seen).toEqual([]);
    expect(writes.count).toBe(0);
  });
});
