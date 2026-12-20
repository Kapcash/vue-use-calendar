import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { useCalendar } from '../lib';

/** S5-03 — `CalendarOptions` advertises every field as `MaybeRefOrGetter`. The navigation
 *  bounds, the cache size and the anchor must track the option rather than being captured
 *  at construction. */

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 4, 1));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('S5-03 — reactive options are read once for bounds', () => {
  it('widening maxDate lets navigation continue', async () => {
    const maxDate = ref(new Date(2026, 5, 30));
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1), maxDate }).useMonthlyCalendar();

    cal.next();
    expect(cal.currentMonthAndYear.month).toBe(5);
    expect(cal.nextEnabled.value).toBe(false);

    maxDate.value = new Date(2027, 11, 31);
    await nextTick();

    expect(cal.nextEnabled.value).toBe(true);
    cal.next(); cal.next(); cal.next();
    expect(cal.currentMonthAndYear.month).toBe(8);
    expect(cal.currentMonthAndYear.year).toBe(2026);
  });

  it('shrinking maxDate restricts navigation', async () => {
    const maxDate = ref(new Date(2027, 11, 31));
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1), maxDate }).useMonthlyCalendar();

    maxDate.value = new Date(2026, 5, 30);
    await nextTick();

    cal.next();
    expect(cal.currentMonthAndYear.month).toBe(5);
    cal.next();
    expect(cal.currentMonthAndYear.month).toBe(5);
    expect(cal.nextEnabled.value).toBe(false);
  });

  it('minDate tracks its ref too', async () => {
    const minDate = ref(new Date(2026, 0, 1));
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1), minDate }).useMonthlyCalendar();

    expect(cal.prevEnabled.value).toBe(true);

    minDate.value = new Date(2026, 4, 1);
    await nextTick();

    expect(cal.prevEnabled.value).toBe(false);
  });

  it('a initialDate change moves the calendar to the new anchor', async () => {
    const initialDate = ref(new Date(2026, 4, 1));
    const cal = useCalendar({ initialDate }).useMonthlyCalendar();

    cal.next();
    expect(cal.currentMonthAndYear.month).toBe(5);

    initialDate.value = new Date(2027, 2, 1);
    await nextTick();

    expect(cal.currentMonthAndYear.year).toBe(2027);
    expect(cal.currentMonthAndYear.month).toBe(2);
  });

  it('the weekly calendar tracks its bounds too', async () => {
    const maxDate = ref(new Date(2026, 4, 16));
    const cal = useCalendar({ initialDate: new Date(2026, 4, 4), maxDate }).useWeeklyCalendar();

    cal.next(); cal.next();
    expect(cal.nextEnabled.value).toBe(false);

    maxDate.value = new Date(2026, 7, 31);
    await nextTick();

    expect(cal.nextEnabled.value).toBe(true);
    cal.next();
    expect(cal.currentWeekAndYear.weekNumber).toBeGreaterThan(20);
  });

  it('a initialDate change moves the weekly calendar too', async () => {
    const initialDate = ref(new Date(2026, 4, 4));
    const cal = useCalendar({ initialDate }).useWeeklyCalendar();
    const firstWeek = cal.currentWeekAndYear.weekNumber;

    initialDate.value = new Date(2026, 7, 3);
    await nextTick();

    expect(cal.currentWeekAndYear.weekNumber).toBeGreaterThan(firstWeek + 8);
  });

  it('a selection survives a bounds change', async () => {
    const maxDate = ref(new Date(2026, 11, 31));
    const cal = useCalendar({ initialDate: new Date(2026, 4, 1), maxDate })
      .useMonthlyCalendar({ mode: 'single' });

    cal.selectSingle(cal.gridDays.value.find(d => d.id === '2026-05-10')!);
    maxDate.value = new Date(2027, 11, 31);
    await nextTick();

    expect(cal.selectedDates.value.map(d => d.id)).toEqual(['2026-05-10']);
  });
});

describe('A reactive bound does not move the view on its own', () => {
  const build = (global: Parameters<typeof useCalendar>[0]) =>
    effectScope().run(() => useCalendar(global).useMonthlyCalendar())!;

  it('a minDate change inside the range leaves a navigated view where it is', async () => {
    const minDate = ref(new Date(2026, 5, 1));
    const cal = build({ minDate });
    expect(cal.currentMonthAndYear.month).toBe(5);

    cal.next();
    cal.next();
    minDate.value = new Date(2026, 5, 5);
    await nextTick();

    expect(cal.currentMonthAndYear.month).toBe(7);
  });

  it('a minDate moved past the view pulls the view inside the bounds', async () => {
    const minDate = ref(new Date(2026, 5, 1));
    const cal = build({ minDate });

    minDate.value = new Date(2026, 8, 10);
    await nextTick();

    expect(cal.currentMonthAndYear.month).toBe(8);
  });

  it('a maxDate moved before the view pulls the view inside the bounds', async () => {
    const maxDate = ref<Date>(new Date(2026, 11, 31));
    const cal = build({ initialDate: new Date(2026, 9, 1), maxDate });

    maxDate.value = new Date(2026, 6, 15);
    await nextTick();

    expect(cal.currentMonthAndYear.month).toBe(6);
  });

  it('an explicit initialDate change still navigates', async () => {
    const initialDate = ref(new Date(2026, 5, 1));
    const cal = build({ initialDate });

    initialDate.value = new Date(2026, 10, 1);
    await nextTick();

    expect(cal.currentMonthAndYear.month).toBe(10);
  });
});
