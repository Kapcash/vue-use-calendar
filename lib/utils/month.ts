import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays } from './date-lib';
import type { CalendarDay, Month, MonthWeek, NormalizedCalendarOptions, MonthId, StateProvider } from '../types';
import { generateConsecutiveDays } from '../core/calendar-day';
import { weekFromWeekId, weekIdFromDate, weekOptions } from './week';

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

interface MonthLayout {
  fullWeeks: boolean;
  fixedWeeks?: boolean;
  stateProvider?: StateProvider;
}

export function generateMonth<T>(
  monthId: MonthId,
  options: NormalizedCalendarOptions<T>,
  { fullWeeks, fixedWeeks = false, stateProvider }: MonthLayout,
): Month<T> {
  const year = yearFromMonthId(monthId);
  const month = monthFromMonthId(monthId);
  const refDate = new Date(year, month, 1);

  const monthStart = startOfMonth(refDate);
  const monthEnd = endOfMonth(refDate);

  const monthDays = generateConsecutiveDays({ from: monthStart, to: monthEnd }, options, { stateProvider });

  if (fullWeeks || fixedWeeks) {
    padFullWeeks(monthDays, options, { monthStart, monthEnd, stateProvider });
  }

  // Six rows always, so the grid height does not change on navigation.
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

/** Split a day list into week rows tagged with their week number. A row breaks at the week
 *  start, so the first and last rows are partial when `fullWeeks` is off. */
function chunkIntoWeeks<T>(days: CalendarDay<T>[], options: NormalizedCalendarOptions<T>): MonthWeek<T>[] {
  const rows: MonthWeek<T>[] = [];
  let current: CalendarDay<T>[] = [];
  for (const day of days) {
    if (current.length > 0 && day.dayOfWeek === options.firstDayOfWeek) {
      rows.push(weekRow(current, options));
      current = [];
    }
    current.push(day);
  }
  if (current.length > 0) { rows.push(weekRow(current, options)); }
  return rows;
}

function weekRow<T>(days: CalendarDay<T>[], options: NormalizedCalendarOptions<T>): MonthWeek<T> {
  return { weekNumber: weekFromWeekId(weekIdFromDate(days[0].date, options)), days };
}

/** Extend a padded month to exactly six weeks. */
function padToSixWeeks<T>(
  days: CalendarDay<T>[],
  options: NormalizedCalendarOptions<T>,
  stateProvider?: StateProvider,
): void {
  const TARGET = 42;
  if (days.length >= TARGET) { return; }
  const missing = TARGET - days.length;
  const from = addDays(days[days.length - 1].date, 1);
  const extra = generateConsecutiveDays({ from, to: addDays(from, missing - 1) }, options, { isPadding: true, stateProvider });
  days.push(...extra);
}

/** Pad a month's days to start and end on full weeks, marking the extras `isPadding`. */
function padFullWeeks<T>(
  days: CalendarDay<T>[],
  options: NormalizedCalendarOptions<T>,
  { monthStart, monthEnd, stateProvider }: { monthStart: Date; monthEnd: Date; stateProvider?: StateProvider },
): void {
  const weekStart = startOfWeek(monthStart, weekOptions(options));

  if (weekStart < monthStart) {
    const beforeDays = generateConsecutiveDays({ from: weekStart, to: addDays(monthStart, -1) }, options, { isPadding: true, stateProvider });
    days.unshift(...beforeDays);
  }

  const weekEnd = endOfWeek(monthEnd, weekOptions(options));
  if (weekEnd > monthEnd) {
    const afterDays = generateConsecutiveDays({ from: addDays(monthEnd, 1), to: weekEnd }, options, { isPadding: true, stateProvider });
    days.push(...afterDays);
  }
}
