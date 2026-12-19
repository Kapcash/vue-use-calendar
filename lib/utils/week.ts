import { endOfWeek, getWeek, getWeekYear, addDays, addWeeks, setYear, startOfWeekYear } from "./date-lib";
import { Week, NormalizedCalendarOptions, WeekId, StateProvider, WeekSettings } from "../types";
import { generateConsecutiveDays } from "../core/calendar-day";

// ── Week ID arithmetic ───────────────────────────────────────────────────────

/**
 * The numeric base used to pack year and week number into a single integer WeekId.
 * Chosen as 100 because ISO week numbers never exceed 53, leaving no risk of collision
 * (e.g. week 3 of 2026 → 202603). This also makes the ID human-readable and sortable
 * with plain numeric comparison.
 */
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

/** date-fns options for every week boundary and week number computation.
 *  Forwarding `locale` is what makes an ISO locale produce ISO week numbers:
 *  `firstWeekContainsDate` comes from the locale, and defaults to the US 1 without it. */
export function weekOptions(settings: WeekSettings) {
  return { weekStartsOn: settings.firstDayOfWeek, locale: settings.locale } as const;
}

/**
 * Compute WeekId from a Date, under the locale's own week-numbering scheme.
 */
export function weekIdFromDate(date: Date, settings: WeekSettings): WeekId {
  const opts = weekOptions(settings);
  const week = getWeek(date, opts);
  const year = getWeekYear(date, opts);
  return weekIdFromYearWeek(year, week);
}

/**
 * Generate a Week object for a given WeekId.
 *
 * The returned `id` is derived from the week that was actually resolved, not from the
 * request: week 53 of a 52-week year resolves to week 1 of the next year, and returning
 * the requested id there would produce an object whose own days map to a different week.
 */
export function generateWeek<T>(
  weekId: WeekId,
  options: NormalizedCalendarOptions<T>,
  stateProvider?: StateProvider,
): Week<T> {
  const weekStart = startOfWeekId(weekId, options);
  const weekEnd = endOfWeek(weekStart, weekOptions(options));

  const days = generateConsecutiveDays(weekStart, weekEnd, options, undefined, stateProvider);

  const id = weekIdFromDate(weekStart, options);
  const weekNumber = weekFromWeekId(id);

  return {
    id,
    weekNumber,
    startMonth: days[0].date.getMonth(),
    // The week-year, matching the id and `currentWeekAndYear.year`. The calendar year of
    // day 0 disagrees with both across a New Year boundary.
    year: yearFromWeekId(id),
    days,
  };
}

/**
 * The first day of the given week.
 * Also the anchor for ±7 day arithmetic in makeNextWeekId / makePrevWeekId.
 *
 * Anchored on the start of the week-year rather than on 1 January: which week contains
 * 1 January depends on `firstWeekContainsDate`, so under ISO numbering week 1 can open
 * as late as 4 January and the naive anchor names the wrong week.
 */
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

/**
 * Returns a function that advances a WeekId by one week.
 * Uses +7 days date arithmetic — correct across all year boundaries and
 * years with 52 or 53 ISO weeks without any hardcoded week count.
 */
export function makeNextWeekId(settings: WeekSettings): (weekId: WeekId) => WeekId {
  return (weekId) => weekIdFromDate(addDays(startOfWeekId(weekId, settings), 7), settings);
}

/**
 * Returns a function that moves a WeekId back by one week.
 * Uses -7 days date arithmetic — correct across all year boundaries and
 * years with 52 or 53 ISO weeks without any hardcoded week count.
 */
export function makePrevWeekId(settings: WeekSettings): (weekId: WeekId) => WeekId {
  return (weekId) => weekIdFromDate(addDays(startOfWeekId(weekId, settings), -7), settings);
}
