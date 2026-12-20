import { endOfWeek, getWeek, getWeekYear, addDays, addWeeks, setYear, startOfWeekYear } from './date-lib';
import type { Week, NormalizedCalendarOptions, WeekId, StateProvider, WeekSettings } from '../types';
import { generateConsecutiveDays } from '../core/calendar-day';

/** Packs year and week into one sortable integer WeekId; weeks never exceed 53, so 100 cannot collide. */
const WEEK_ID_RADIX = 100;

/** Compute WeekId from year and ISO week number: year * WEEK_ID_RADIX + week. */
export function weekIdFromYearWeek(year: number, week: number): WeekId {
  return year * WEEK_ID_RADIX + week;
}

/** Extract year from WeekId. */
export function yearFromWeekId(weekId: WeekId): number {
  return Math.floor(weekId / WEEK_ID_RADIX);
}

/** Extract week number from WeekId. */
export function weekFromWeekId(weekId: WeekId): number {
  return weekId % WEEK_ID_RADIX;
}

/** date-fns options for week boundaries and numbers. Forwarding `locale` is what makes an ISO
 *  locale produce ISO week numbers; without it `firstWeekContainsDate` defaults to the US 1. */
export function weekOptions(settings: WeekSettings) {
  return { weekStartsOn: settings.firstDayOfWeek, locale: settings.locale } as const;
}

/** Compute WeekId from a Date, under the locale's own week-numbering scheme. */
export function weekIdFromDate(date: Date, settings: WeekSettings): WeekId {
  const opts = weekOptions(settings);
  const week = getWeek(date, opts);
  const year = getWeekYear(date, opts);
  return weekIdFromYearWeek(year, week);
}

/** Generate a Week for a WeekId. The returned `id` is the resolved week's: week 53 of a
 *  52-week year resolves to week 1 of the next, and the requested id would not match its days. */
export function generateWeek<T>(
  weekId: WeekId,
  options: NormalizedCalendarOptions<T>,
  stateProvider?: StateProvider,
): Week<T> {
  const weekStart = startOfWeekId(weekId, options);
  const weekEnd = endOfWeek(weekStart, weekOptions(options));

  const days = generateConsecutiveDays({ from: weekStart, to: weekEnd }, options, { stateProvider });

  const id = weekIdFromDate(weekStart, options);
  const weekNumber = weekFromWeekId(id);

  return {
    id,
    weekNumber,
    startMonth: days[0].date.getMonth(),
    // The week-year, not the calendar year of day 0, which differs across New Year.
    year: yearFromWeekId(id),
    days,
  };
}

/** The first day of the given week. Anchored on the week-year start, not 1 January: under ISO
 *  numbering week 1 can open as late as 4 January. */
export function startOfWeekId(weekId: WeekId, settings: WeekSettings): Date {
  return addWeeks(startOfYearWeeks(yearFromWeekId(weekId), settings), weekFromWeekId(weekId) - 1);
}

/** Any date in mid-year: always inside its own week-numbering year, whatever the week rules. */
const MID_YEAR = new Date(2000, 5, 1);

/** First day of the given week-numbering year. `setYear`, not the Date constructor, which
 *  maps years 0-99 onto 1900-1999. */
export function startOfYearWeeks(year: number, settings: WeekSettings): Date {
  return startOfWeekYear(setYear(MID_YEAR, year), weekOptions(settings));
}

/** Returns a function that advances a WeekId by one week, via +7 days so no week count is hardcoded. */
export function makeNextWeekId(settings: WeekSettings): (weekId: WeekId) => WeekId {
  return (weekId) => weekIdFromDate(addDays(startOfWeekId(weekId, settings), 7), settings);
}

/** Returns a function that moves a WeekId back by one week, via -7 days so no week count is hardcoded. */
export function makePrevWeekId(settings: WeekSettings): (weekId: WeekId) => WeekId {
  return (weekId) => weekIdFromDate(addDays(startOfWeekId(weekId, settings), -7), settings);
}
