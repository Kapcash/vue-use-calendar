import { describe, it, expect, vi, beforeAll } from 'vitest';
import { computed, ref } from 'vue';
import { useCalendar } from '../lib';

const mockToday = new Date(2026, 5, 15);

describe('S2-01 — the `disabled` option, including predicates', () => {
  beforeAll(() => {
    vi.setSystemTime(mockToday);
  });

  function daysOfJune (disabled: Parameters<typeof useCalendar>[0] extends undefined ? never : NonNullable<Parameters<typeof useCalendar>[0]>['disabled']) {
    const { useMonthlyCalendar } = useCalendar({ initialDate: new Date(2026, 5, 1), disabled });
    return useMonthlyCalendar({ infinite: true, fullWeeks: false }).currentMonth.value.days;
  }

  it('accepts a plain array of dates', () => {
    const days = daysOfJune([new Date(2026, 5, 5)]);

    expect(days.find(d => d.id === '2026-06-05')!.state.disabled).toBe(true);
    expect(days.find(d => d.id === '2026-06-06')!.state.disabled).toBe(false);
  });

  it('accepts a ref holding an array of dates', () => {
    const days = daysOfJune(ref([new Date(2026, 5, 5)]));

    expect(days.find(d => d.id === '2026-06-05')!.state.disabled).toBe(true);
    expect(days.find(d => d.id === '2026-06-06')!.state.disabled).toBe(false);
  });

  it('accepts a getter returning an array of dates', () => {
    const days = daysOfJune(() => [new Date(2026, 5, 5)]);

    expect(days.find(d => d.id === '2026-06-05')!.state.disabled).toBe(true);
    expect(days.find(d => d.id === '2026-06-06')!.state.disabled).toBe(false);
  });

  it('accepts a one-argument predicate', () => {
    const days = daysOfJune((date: Date) => date.getDate() === 5);

    expect(days.find(d => d.id === '2026-06-05')!.state.disabled).toBe(true);
    expect(days.find(d => d.id === '2026-06-06')!.state.disabled).toBe(false);
  });

  it('accepts a predicate with a default parameter (zero required arguments)', () => {
    const days = daysOfJune((date: Date = new Date()) => date.getDate() === 5);

    expect(days.find(d => d.id === '2026-06-05')!.state.disabled).toBe(true);
    expect(days.find(d => d.id === '2026-06-06')!.state.disabled).toBe(false);
  });

  it('accepts a rest-parameter predicate (zero required arguments)', () => {
    const days = daysOfJune((...args: Date[]) => args[0].getDay() === 0);

    expect(days.find(d => d.id === '2026-06-07')!.state.disabled).toBe(true); // Sunday
    expect(days.find(d => d.id === '2026-06-08')!.state.disabled).toBe(false); // Monday
  });

  it('accepts a computed returning a predicate', () => {
    const days = daysOfJune(computed(() => (date: Date) => date.getDay() === 0));

    expect(days.find(d => d.id === '2026-06-07')!.state.disabled).toBe(true); // Sunday
    expect(days.find(d => d.id === '2026-06-08')!.state.disabled).toBe(false); // Monday
  });

  it('treats a getter that resolves to undefined as nothing disabled', () => {
    const days = daysOfJune(() => undefined);

    expect(days.every(d => !d.state.disabled)).toBe(true);
  });
});
