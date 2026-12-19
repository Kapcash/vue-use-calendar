import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { useCalendar } from '../lib';
import type { SelectionHandlers } from '../lib/types';

/** S5-07 — the composables create effects that only an ambient scope can stop. Constructed
 *  without one — module scope, a plain store singleton, an async callback — they run forever,
 *  so say so at construction rather than leaking silently. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('S5-07 — no scope cleanup anywhere', () => {
  it('warns when the monthly composable is built with no active scope', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    useCalendar({ startOn: new Date(2026, 4, 1) }).useMonthlyCalendar();

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('useMonthlyCalendar');
    expect(warn.mock.calls[0][0]).toContain('effect scope');
  });

  it('warns for the weekly composable too', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    useCalendar({ startOn: new Date(2026, 4, 1) }).useWeeklyCalendar();

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('useWeeklyCalendar');
  });

  it('stays silent inside an effect scope', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const scope = effectScope();

    scope.run(() => { useCalendar({ startOn: new Date(2026, 4, 1) }).useMonthlyCalendar(); });

    expect(warn).not.toHaveBeenCalled();
    scope.stop();
  });

  it('stops running the disabled predicate once its scope is disposed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const cutoff = ref(10);
    let calls = 0;
    const disabled = (date: Date) => { calls++; return date.getDate() > cutoff.value; };

    const scope = effectScope();
    scope.run(() => { useCalendar({ startOn: new Date(2026, 4, 1), disabled }).useMonthlyCalendar(); });

    cutoff.value = 11;
    await nextTick();
    const before = calls;
    expect(before).toBeGreaterThan(0);

    scope.stop();
    cutoff.value = 12;
    await nextTick();

    expect(calls).toBe(before);
    expect(warn).not.toHaveBeenCalled();
  });

  it('stops writing to modelValue once its scope is disposed', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const model = ref<Date[]>([]);
    const scope = effectScope();
    let cal!: ReturnType<ReturnType<typeof useCalendar>['useMonthlyCalendar']>;

    scope.run(() => {
      cal = useCalendar({ startOn: new Date(2026, 4, 1) })
        .useMonthlyCalendar({ mode: 'single', modelValue: model });
    });

    scope.stop();
    (cal.listeners as SelectionHandlers<unknown>).selectSingle(cal.days.value.find(d => d.id === '2026-05-10')!);
    await nextTick();

    expect(model.value).toEqual([]);
  });
});
