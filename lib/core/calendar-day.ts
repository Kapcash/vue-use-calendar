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

/**
 * Create a single CalendarDay object with reactive state.
 *
 * When a `stateProvider` is given, the state object is obtained from the
 * shared registry so that multiple CalendarDay instances with the same id
 * (e.g. a "real" day and its isPadding padding copy) share the exact same
 * reactive state reference.
 */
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

/**
 * Per-calendar registry of `meta` computeds, keyed by day id.
 *
 * Evaluating `meta` as a plain property made it a snapshot: data loaded after construction
 * never appeared, and because it ran once per CalendarDay *copy*, two days with the same date
 * could hold different metadata depending on which one was generated when.
 *
 * A computed fixes both. Keyed on the normalized options object — which is one per
 * `useCalendar()` — so a real day and its isPadding padding copy, and the same date seen
 * through a monthly and a weekly view of one calendar, all resolve to the same computed and
 * therefore to equal meta. The WeakMap lets the whole registry go when the calendar does.
 */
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

/**
 * Drop the meta computeds of days that `keep` rejects, so the registry stays bounded like the
 * day-state registry it shadows. A day object still held elsewhere — by a consumer, or by
 * another view of the same calendar — keeps its own computed by reference; only a copy created
 * later gets a fresh one, which resolves to the same value.
 */
export function pruneMeta<T>(options: NormalizedCalendarOptions<T>, keep: (id: string) => boolean): void {
  const registry = metaRegistries.get(options);
  if (!registry) { return; }
  for (const id of registry.keys()) {
    if (!keep(id)) { registry.delete(id); }
  }
}

/**
 * Generate consecutive CalendarDay objects from `from` to `to` (inclusive).
 * Never mutates the input dates.
 * Throws if `from > to`.
 */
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

  // Count the days rather than walking until a timestamp comparison stops.
  // Where a DST transition removes local midnight, `startOfDay` returns 01:00, and that
  // offset accumulates through `addDays` until the loop ends one day early.
  const dayCount = differenceInCalendarDays(end, start) + 1;

  // Anchor at midday so no transition can move an `addDays` result across a date boundary.
  const anchor = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12);

  const days: CalendarDay<T>[] = [];
  for (let i = 0; i < dayCount; i++) {
    days.push(createCalendarDay(addDays(anchor, i), options, { isPadding, stateProvider }));
  }

  return days;
}
