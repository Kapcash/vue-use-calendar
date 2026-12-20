import { describe, it, expect, beforeAll, vi } from 'vitest';
import { effectScope, toHandlers } from 'vue';
import { useCalendar } from '../lib';
import type { SelectionRejection } from '../lib/types';

const d = (y: number, m: number, day: number) => new Date(y, m, day);
beforeAll(() => { vi.setSystemTime(d(2026, 5, 15)); });
function inScope<R>(fn: () => R): R { return effectScope().run(fn)!; }

const build = (opts = {}, global = {}) =>
  inScope(() => useCalendar({ initialDate: d(2026, 5, 1), ...global }).useMonthlyCalendar(opts));
const dayOf = (cal: ReturnType<typeof build>, n: number) =>
  cal.gridDays.value.find(x => x.id === `2026-06-${String(n).padStart(2, '0')}`)!;

describe('S9-05 — unavailable is distinct from disabled', () => {
  it('an unavailable day is not selectable but stays focusable', () => {
    const cal = build({ mode: 'single' }, { unavailable: [d(2026, 5, 10)] });
    const day = dayOf(cal, 10);

    expect(day.state.unavailable).toBe(true);
    expect(day.state.disabled).toBe(false);
    expect(day.state.disabledReason).toBe('unavailable');

    cal.selectSingle(day);
    expect(cal.selectedDates.value).toHaveLength(0);
  });

  it('keyboard focus skips disabled days but stops on unavailable ones', () => {
    const cal = build({}, { unavailable: [d(2026, 5, 16)], disabled: [d(2026, 5, 17)] });
    cal.focusToday();
    expect(cal.focusedDayId.value).toBe('2026-06-15');

    cal.moveFocus('right');
    // Unavailable: reachable, so the user can be told why it is refused.
    expect(cal.focusedDayId.value).toBe('2026-06-16');

    cal.moveFocus('right');
    // Disabled: skipped entirely.
    expect(cal.focusedDayId.value).toBe('2026-06-18');
  });

  it('records which rule blocked a day', () => {
    const cal = build({}, { minDate: d(2026, 5, 10), maxDate: d(2026, 5, 20), disabled: [d(2026, 5, 12)] });
    expect(dayOf(cal, 5).state.disabledReason).toBe('before-min');
    expect(dayOf(cal, 25).state.disabledReason).toBe('after-max');
    expect(dayOf(cal, 12).state.disabledReason).toBe('listed');
    expect(dayOf(cal, 15).state.disabledReason).toBeUndefined();
  });
});

describe('S9-07 — a range cannot be selected through a blocked day', () => {
  it('refuses a range whose interior contains an unavailable day', () => {
    const rejections: SelectionRejection[] = [];
    const cal = build({ mode: 'range', onReject: (r: SelectionRejection) => rejections.push(r) },
      { unavailable: [d(2026, 5, 10)] });

    cal.selectRange(dayOf(cal, 8));
    cal.selectRange(dayOf(cal, 12));

    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-08']);
    expect(rejections).toEqual([{ reason: 'range-blocked', day: '2026-06-12', blocked: '2026-06-10' }]);
  });

  it('refuses a range through a disabled day too', () => {
    const cal = build({ mode: 'range' }, { disabled: [d(2026, 5, 10)] });
    cal.selectRange(dayOf(cal, 8));
    cal.selectRange(dayOf(cal, 12));
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-08']);
    expect(cal.lastRejection.value?.reason).toBe('range-blocked');
  });

  it('allows it when allowNonContiguousRanges is set', () => {
    const cal = build({ mode: 'range', allowNonContiguousRanges: true }, { unavailable: [d(2026, 5, 10)] });
    cal.selectRange(dayOf(cal, 8));
    cal.selectRange(dayOf(cal, 12));
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-08', '2026-06-12']);
  });

  it('a clean range is unaffected', () => {
    const cal = build({ mode: 'range' });
    cal.selectRange(dayOf(cal, 8));
    cal.selectRange(dayOf(cal, 12));
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-08', '2026-06-12']);
    expect(cal.lastRejection.value).toBeNull();
  });
});

describe('S9-07 — every refusal says why', () => {
  it('reports below-min-range and above-max-range with the measured length', () => {
    const cal = build({ mode: 'range', minRange: 5, maxRange: 10 });
    cal.selectRange(dayOf(cal, 10));

    cal.selectRange(dayOf(cal, 12));
    expect(cal.lastRejection.value).toEqual({ reason: 'below-min-range', day: '2026-06-12', length: 3, minRange: 5 });

    cal.selectRange(dayOf(cal, 25));
    expect(cal.lastRejection.value).toEqual({ reason: 'above-max-range', day: '2026-06-25', length: 16, maxRange: 10 });
  });

  it('reports above-max-selections', () => {
    const cal = build({ mode: 'multiple', maxSelections: 2 });
    cal.selectMultiple(dayOf(cal, 1));
    cal.selectMultiple(dayOf(cal, 2));
    cal.selectMultiple(dayOf(cal, 3));
    expect(cal.lastRejection.value).toEqual({ reason: 'above-max-selections', day: '2026-06-03', maxSelections: 2 });
  });

  it('reports disabled and unavailable clicks', () => {
    const cal = build({ mode: 'single' }, { disabled: [d(2026, 5, 4)], unavailable: [d(2026, 5, 5)] });
    cal.selectSingle(dayOf(cal, 4));
    expect(cal.lastRejection.value).toEqual({ reason: 'disabled', day: '2026-06-04' });
    cal.selectSingle(dayOf(cal, 5));
    expect(cal.lastRejection.value).toEqual({ reason: 'unavailable', day: '2026-06-05' });
  });
});

describe('S9-10 — preventDeselect, readonly and minSelections', () => {
  it('preventDeselect keeps a required field from being emptied', () => {
    const cal = build({ mode: 'single', preventDeselect: true });
    cal.selectSingle(dayOf(cal, 10));
    cal.selectSingle(dayOf(cal, 10));

    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-10']);
    expect(cal.lastRejection.value).toEqual({ reason: 'deselect-prevented', day: '2026-06-10' });
  });

  it('readonly refuses every gesture', () => {
    const cal = build({ mode: 'single', readonly: true });
    cal.selectSingle(dayOf(cal, 10));
    expect(cal.selectedDates.value).toHaveLength(0);
    expect(cal.lastRejection.value).toEqual({ reason: 'readonly', day: '2026-06-10' });
  });

  it('minSelections refuses a deselection that would go below it', () => {
    const cal = build({ mode: 'multiple', minSelections: 2 });
    cal.selectMultiple(dayOf(cal, 1));
    cal.selectMultiple(dayOf(cal, 2));
    cal.selectMultiple(dayOf(cal, 1));

    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-01', '2026-06-02']);
    expect(cal.lastRejection.value).toEqual({ reason: 'below-min-selections', day: '2026-06-01', minSelections: 2 });
  });
});

describe('S9-01 / S9-02 — dayHandlers and select', () => {
  it('dayHandlers returns a real DOM handler map', () => {
    const cal = build({ mode: 'range' });
    const handlers = cal.dayHandlers(dayOf(cal, 10));

    expect(Object.keys(handlers).sort()).toEqual(['click', 'mouseenter', 'mouseleave']);
    handlers.click();
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-10']);

    // Hovering the anchor marks just the anchor.
    handlers.mouseenter!();
    expect(cal.gridDays.value.filter(x => x.state.hovered).map(x => x.id)).toEqual(['2026-06-10']);

    cal.dayHandlers(dayOf(cal, 14)).mouseenter!();
    expect(cal.gridDays.value.filter(x => x.state.hovered).length).toBeGreaterThan(0);
    cal.dayHandlers(dayOf(cal, 14)).mouseleave!();
    expect(cal.gridDays.value.filter(x => x.state.hovered)).toHaveLength(0);
  });

  it('binds through v-on: Vue adds the `on` prefix itself', () => {
    const cal = build({ mode: 'range' });
    // `toHandlers` is what the compiler emits for `v-on="obj"`; a key already prefixed would become `onOnClick`.
    const bound = toHandlers(cal.dayHandlers(dayOf(cal, 10)));

    expect(Object.keys(bound).sort()).toEqual(['onClick', 'onMouseenter', 'onMouseleave']);
    (bound.onClick as () => void)();
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-10']);
  });

  it('omits hover handlers where hovering means nothing', () => {
    const cal = build({ mode: 'single' });
    expect(Object.keys(cal.dayHandlers(dayOf(cal, 10)))).toEqual(['click']);
  });

  it('select works without knowing the mode at the type level', () => {
    const mode = 'range' as 'single' | 'range' | 'multiple';
    const cal = build({ mode });

    cal.select(dayOf(cal, 8));
    cal.select(dayOf(cal, 12));
    expect(cal.selectedDates.value.map(x => x.id)).toEqual(['2026-06-08', '2026-06-12']);
  });

  it('select dispatches per mode', () => {
    const single = build({ mode: 'single' });
    single.select(dayOf(single, 1));
    single.select(dayOf(single, 2));
    expect(single.selectedDates.value.map(x => x.id)).toEqual(['2026-06-02']);

    const multiple = build({ mode: 'multiple' });
    multiple.select(dayOf(multiple, 1));
    multiple.select(dayOf(multiple, 2));
    expect(multiple.selectedDates.value.map(x => x.id)).toEqual(['2026-06-01', '2026-06-02']);
  });
});

describe('Review — programmatic refusals', () => {
  it('selectDate on a blocked date reports the refusal like a click does', () => {
    const onReject = vi.fn();
    const cal = build({ mode: 'single', onReject }, { disabled: [d(2026, 5, 4)], unavailable: [d(2026, 5, 5)] });

    cal.selectDate(d(2026, 5, 4));
    expect(cal.lastRejection.value).toEqual({ reason: 'disabled', day: '2026-06-04' });

    cal.toggleDate(d(2026, 5, 5));
    expect(cal.lastRejection.value).toEqual({ reason: 'unavailable', day: '2026-06-05' });

    expect(onReject).toHaveBeenCalledTimes(2);
    expect(cal.selectedDates.value).toHaveLength(0);
  });

  it('selectDate refuses a blocked date that is not cached yet', () => {
    const cal = build({ mode: 'single' }, { disabled: [d(2027, 2, 3)] });
    cal.selectDate(d(2027, 2, 3));
    expect(cal.lastRejection.value).toEqual({ reason: 'disabled', day: '2027-03-03' });
  });
});

describe('Review — mode-less hover', () => {
  it('dayHandlers attach hover only in range mode', () => {
    const modeless = build();
    expect(Object.keys(modeless.dayHandlers(dayOf(modeless, 10)))).toEqual(['click']);

    const range = build({ mode: 'range' });
    expect(Object.keys(range.dayHandlers(dayOf(range, 10))).sort()).toEqual(['click', 'mouseenter', 'mouseleave']);
  });
});

describe('hoverRange and applyPreset honour mode and readonly', () => {
  it.each(['single', 'multiple'] as const)('hoverRange paints nothing in %s mode', (mode) => {
    const cal = build({ mode });
    cal.selectDate(d(2026, 5, 10));
    cal.hoverRange(dayOf(cal, 14));
    expect(cal.gridDays.value.filter(x => x.state.hovered)).toHaveLength(0);
  });

  it('hoverRange still previews a range on a mode-less calendar driven with selectRange', () => {
    const cal = build();
    cal.selectRange(dayOf(cal, 10));
    cal.hoverRange(dayOf(cal, 12));
    expect(cal.gridDays.value.filter(x => x.state.hovered).map(x => x.id)).toEqual(['2026-06-11', '2026-06-12']);
  });

  it('applyPreset changes nothing on a readonly calendar', () => {
    const cal = build({ mode: 'single', readonly: true, presets: [{ label: 'Tenth', value: [d(2026, 5, 10)] }] });
    cal.applyPreset('Tenth');
    expect(cal.selectedDates.value).toHaveLength(0);
  });
});
