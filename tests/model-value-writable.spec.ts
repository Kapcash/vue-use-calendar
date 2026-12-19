import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { computed, effectScope, nextTick, ref } from 'vue';
import { useCalendar } from '../lib';

/** S5-08 — a getter-only `computed()` satisfies `Ref<Date[]>` structurally, so it used to be
 *  accepted and then fail silently at the first write. It is now a compile error, and a
 *  development warning at runtime for consumers who are not type-checked. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const inScope = <R>(build: () => R): R => effectScope().run(build)!;

describe('S5-08 — a getter-only computed passed as modelValue', () => {
  it('warns at construction instead of failing silently at the first write', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const dates = ref<Date[]>([]);
    const readOnly = computed(() => dates.value);

    inScope(() => useCalendar({ initialDate: new Date(2026, 4, 1) })
      // @ts-expect-error a read-only computed is not a valid modelValue
      .useMonthlyCalendar({ mode: 'single', modelValue: readOnly }));

    expect(warn).toHaveBeenCalled();
    expect(warn.mock.calls.some(c => String(c[0]).includes('modelValue'))).toBe(true);
    expect(warn.mock.calls.some(c => String(c[0]).includes('writable'))).toBe(true);
  });

  it('warns for the weekly composable too', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const readOnly = computed(() => [] as Date[]);

    inScope(() => useCalendar({ initialDate: new Date(2026, 4, 1) })
      // @ts-expect-error a read-only computed is not a valid modelValue
      .useWeeklyCalendar({ mode: 'single', modelValue: readOnly }));

    expect(warn.mock.calls.some(c => String(c[0]).includes('modelValue'))).toBe(true);
  });

  it('accepts a writable computed without warning, and keeps it in sync', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const dates = ref<Date[]>([]);
    const writable = computed({ get: () => dates.value, set: (v: Date[]) => { dates.value = v; } });

    const cal = inScope(() => useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: writable }));

    cal.selectSingle(cal.gridDays.value.find(d => d.id === '2026-05-10')!);
    await nextTick();

    expect(warn).not.toHaveBeenCalled();
    expect(dates.value).toHaveLength(1);
  });

  it('accepts a plain ref without warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const model = ref<Date[]>([]);

    const cal = inScope(() => useCalendar({ initialDate: new Date(2026, 4, 1) })
      .useMonthlyCalendar({ mode: 'single', modelValue: model }));

    cal.selectSingle(cal.gridDays.value.find(d => d.id === '2026-05-10')!);
    await nextTick();

    expect(warn).not.toHaveBeenCalled();
    expect(model.value).toHaveLength(1);
  });
});
