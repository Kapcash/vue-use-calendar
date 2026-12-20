import { computed, shallowReactive, type ComputedRef } from 'vue';
import { addDays, startOfDay, isAfter, differenceInCalendarDays } from '../utils/date-lib';
import type { CalendarDay, CalendarDayState, NormalizedCalendarOptions, StateProvider } from '../types';
import { dayIdFromDate, checkIsToday, checkIsWeekend, dayAvailability } from '../utils/date';

interface DayExtras {
  isPadding?: boolean;
  disabled?: boolean;
  stateProvider?: StateProvider;
}

interface DayRange {
  from: Date;
  to: Date;
}

/** Create a CalendarDay; with a `stateProvider`, copies of one date share one state object. */
export function createCalendarDay<T>(
  date: Date,
  options: NormalizedCalendarOptions<T>,
  { isPadding = false, disabled, stateProvider }: DayExtras = {},
): CalendarDay<T> {
  const d = startOfDay(date);
  const id = dayIdFromDate(d);
  const availability = availabilityOf(d, options, disabled);

  const state: CalendarDayState = stateProvider
    ? stateProvider(id, availability)
    : shallowReactive({
      selected: false,
      hovered: false,
      inRange: false,
      disabled: availability.disabled,
      unavailable: availability.unavailable,
      disabledReason: availability.reason,
      isRangeStart: false,
      isRangeEnd: false,
    });

  const meta = metaFor<T>(id, d, options);

  const day: CalendarDay<T> = {
    date: d,
    id,
    state,
    isPadding,
    get meta() { return meta.value; },
    get isToday() { return checkIsToday(d, options.today); },
    get isWeekend() { return checkIsWeekend(d, options.weekendDays); },
    get dayOfWeek() { return d.getDay(); },
  };

  return day;
}

/** Classify a day, honouring an explicit `disabled` override from the generator. */
export function availabilityOf<T>(
  date: Date,
  options: NormalizedCalendarOptions<T>,
  forceDisabled?: boolean,
) {
  const availability = dayAvailability(date, options.availabilityRules);
  if (forceDisabled && !availability.disabled) {
    return { disabled: true, unavailable: availability.unavailable, reason: availability.reason ?? 'listed' as const };
  }
  return availability;
}

// One `meta` computed per day id per calendar, so every copy of a date sees the same, reactive meta.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const metaRegistries = new WeakMap<NormalizedCalendarOptions<any>, Map<string, ComputedRef<unknown>>>();

function metaFor<T>(id: string, date: Date, options: NormalizedCalendarOptions<T>): ComputedRef<T> {
  let registry = metaRegistries.get(options);
  if (!registry) {
    registry = new Map<string, ComputedRef<unknown>>();
    metaRegistries.set(options, registry);
  }
  let entry = registry.get(id);
  if (!entry) {
    entry = computed(() => options.meta(date));
    registry.set(id, entry);
  }
  return entry as ComputedRef<T>;
}

/** Drop the meta computeds of days that `keep` rejects, keeping the registry as bounded as the day states. */
export function pruneMeta<T>(options: NormalizedCalendarOptions<T>, keep: (id: string) => boolean): void {
  const registry = metaRegistries.get(options);
  if (!registry) { return; }
  for (const id of registry.keys()) {
    if (!keep(id)) { registry.delete(id); }
  }
}

/** CalendarDays from `from` to `to`, inclusive. Throws if `from > to`. */
export function generateConsecutiveDays<T>(
  { from, to }: DayRange,
  options: NormalizedCalendarOptions<T>,
  { isPadding, stateProvider }: Pick<DayExtras, 'isPadding' | 'stateProvider'> = {},
): CalendarDay<T>[] {
  const start = startOfDay(from);
  const end = startOfDay(to);

  if (isAfter(start, end)) {
    throw new Error(
      `generateConsecutiveDays: 'from' (${start.toISOString()}) is after 'to' (${end.toISOString()})`,
    );
  }

  // Count, don't compare timestamps: where DST removes local midnight, `startOfDay` returns 01:00 and the loop ends a day early.
  const dayCount = differenceInCalendarDays(end, start) + 1;

  // Midday, so no DST transition can move an `addDays` result across a date boundary.
  const anchor = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12);

  const days: CalendarDay<T>[] = [];
  for (let i = 0; i < dayCount; i++) {
    days.push(createCalendarDay(addDays(anchor, i), options, { isPadding, stateProvider }));
  }

  return days;
}
