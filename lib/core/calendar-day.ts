import { shallowReactive } from "vue";
import { addDays, startOfDay, isAfter, differenceInCalendarDays } from "date-fns";
import { CalendarDay, CalendarDayState, NormalizedCalendarOptions, StateProvider, SelectionMode } from "../types";
import { dayIdFromDate, checkIsToday, checkIsWeekend, isDateDisabled } from "../utils/date";

/**
 * Create a single CalendarDay object with reactive state.
 *
 * When a `stateProvider` is given, the state object is obtained from the
 * shared registry so that multiple CalendarDay instances with the same id
 * (e.g. a "real" day and its otherMonth padding copy) share the exact same
 * reactive state reference.
 */
export function createCalendarDay<T>(
  date: Date,
  options: NormalizedCalendarOptions<T>,
  overrides?: { otherMonth?: boolean; disabled?: boolean },
  stateProvider?: StateProvider,
): CalendarDay<T> {
  const d = startOfDay(date);
  const id = dayIdFromDate(d);
  const otherMonth = overrides?.otherMonth ?? false;
  const disabled = overrides?.disabled ?? isDateDisabled(d, options.disabledIds, options.minDate, options.maxDate, options.disabledFn);

  const state: CalendarDayState = stateProvider
    ? stateProvider(id, disabled)
    : shallowReactive({
      selected: false,
      hovered: false,
      between: false,
      disabled,
      isRangeStart: false,
      isRangeEnd: false,
    });

  const meta = options.meta(d);

  const day: CalendarDay<T> = {
    date: d,
    id,
    state,
    otherMonth,
    meta,
    get isToday() { return checkIsToday(d); },
    get isWeekend() { return checkIsWeekend(d, options.weekendDays); },
    get dayOfWeek() { return d.getDay(); },
  };

  return day;
}

/**
 * Generate consecutive CalendarDay objects from `from` to `to` (inclusive).
 * Never mutates the input dates.
 * Throws if `from > to`.
 */
export function generateConsecutiveDays<T>(
  from: Date,
  to: Date,
  options: NormalizedCalendarOptions<T>,
  overrides?: { otherMonth?: boolean },
  stateProvider?: StateProvider,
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
    days.push(createCalendarDay(addDays(anchor, i), options, overrides, stateProvider));
  }

  return days;
}
