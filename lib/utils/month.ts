import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays } from "date-fns";
import { CalendarDay, Month, MonthWeek, NormalizedCalendarOptions, MonthId, StateProvider } from "../types";
import { generateConsecutiveDays } from "../core/calendar-day";
import { weekFromWeekId, weekIdFromDate, weekOptions } from "./week";

// ── Month ID arithmetic ──────────────────────────────────────────────────────

/** Compute MonthId from year and month (0-indexed). */
export function monthIdFromYearMonth(year: number, month: number): MonthId {
  return year * 12 + month;
}

/** Compute MonthId from a Date. */
export function monthIdFromDate(date: Date): MonthId {
  return monthIdFromYearMonth(date.getFullYear(), date.getMonth());
}

/** Extract year from MonthId. */
export function yearFromMonthId(monthId: MonthId): number {
  return Math.floor(monthId / 12);
}

/** Extract month (0-11) from MonthId. */
export function monthFromMonthId(monthId: MonthId): number {
  return monthId % 12;
}

/**
 * Generate a Month object for a given MonthId.
 */
export function generateMonth<T>(
  monthId: MonthId,
  options: NormalizedCalendarOptions<T>,
  fullWeeks: boolean,
  stateProvider?: StateProvider,
  fixedWeeks = false,
): Month<T> {
  const year = yearFromMonthId(monthId);
  const month = monthFromMonthId(monthId);
  const refDate = new Date(year, month, 1);

  const monthStart = startOfMonth(refDate);
  const monthEnd = endOfMonth(refDate);

  const monthDays = generateConsecutiveDays(monthStart, monthEnd, options, undefined, stateProvider);

  if (fullWeeks || fixedWeeks) {
    padFullWeeks(monthDays, monthStart, monthEnd, options, stateProvider);
  }

  // A month spans four to six weeks, so an unpadded grid changes height as you navigate.
  // `fixedWeeks` pads to a constant six rows, which is what stops the layout jumping.
  if (fixedWeeks) {
    padToSixWeeks(monthDays, options, stateProvider);
  }

  return {
    id: monthId,
    month,
    year,
    days: monthDays,
    weeks: chunkIntoWeeks(monthDays, options),
  };
}

/** Split a day list into week rows, each tagged with its week number.
 *
 *  `Month.days` is flat, so an ARIA grid had no rows to build from and every consumer
 *  recomputed the leading offset by hand — four times over in the demo alone, once wrongly.
 *  A partial first or last row is possible only when `fullWeeks` is off. */
function chunkIntoWeeks<T>(days: CalendarDay<T>[], options: NormalizedCalendarOptions<T>): MonthWeek<T>[] {
  const rows: MonthWeek<T>[] = [];
  for (let i = 0; i < days.length; i += 7) {
    const slice = days.slice(i, i + 7);
    rows.push({
      weekNumber: weekFromWeekId(weekIdFromDate(slice[0].date, options)),
      days: slice,
    });
  }
  return rows;
}

/** Extend a padded month to exactly six weeks, in whichever direction is shorter to fill. */
function padToSixWeeks<T>(
  days: CalendarDay<T>[],
  options: NormalizedCalendarOptions<T>,
  stateProvider?: StateProvider,
): void {
  const TARGET = 42;
  if (days.length >= TARGET) { return; }
  const missing = TARGET - days.length;
  const from = addDays(days[days.length - 1].date, 1);
  const extra = generateConsecutiveDays(from, addDays(from, missing - 1), options, { otherMonth: true }, stateProvider);
  days.push(...extra);
}

/**
 * Pad a month's days array so it starts and ends on full weeks.
 * Padding days are marked with `otherMonth: true`.
 */
function padFullWeeks<T>(
  days: CalendarDay<T>[],
  monthStart: Date,
  monthEnd: Date,
  options: NormalizedCalendarOptions<T>,
  stateProvider?: StateProvider,
): void {
  const weekStart = startOfWeek(monthStart, weekOptions(options));

  // Pad before
  if (weekStart < monthStart) {
    const beforeDays = generateConsecutiveDays(weekStart, addDays(monthStart, -1), options, { otherMonth: true }, stateProvider);
    days.unshift(...beforeDays);
  }

  // Pad after
  const weekEnd = endOfWeek(monthEnd, weekOptions(options));
  if (weekEnd > monthEnd) {
    const afterDays = generateConsecutiveDays(addDays(monthEnd, 1), weekEnd, options, { otherMonth: true }, stateProvider);
    days.push(...afterDays);
  }
}
