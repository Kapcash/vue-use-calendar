import { format, isToday as dateFnsIsToday, isSameDay, parseISO } from './date-lib';
import type { DateInput, DisabledPredicate } from '../types';

/**
 * Parse a date input.
 *
 * Strings go through `parseISO`, which reads a date-only string as that calendar day in the
 * local zone — `new Date("2026-05-10")` would read it as UTC midnight, the previous day
 * everywhere west of Greenwich — keeps a full ISO instant's instant semantics, and handles
 * years 0-99. A string that is not ISO 8601 yields an invalid date, which `toValidDate` reports.
 */
export function parseDateInput(value: DateInput): Date {
  return typeof value === 'string' ? parseISO(value) : new Date(value.getTime());
}

/** Coerce a date option to a valid Date, or throw an error naming the option and the value. */
export function toValidDate(value: DateInput, option: string): Date {
  const date = parseDateInput(value);
  if (Number.isNaN(date.getTime())) {
    throw new TypeError(`[vue-use-calendar] \`${option}\` is not a valid date: ${String(value)}`);
  }
  return date;
}

/** Generate a stable day ID string from a Date: "YYYY-MM-DD" */
export function dayIdFromDate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** Check if a date is today, against the calendar's own notion of today. Without one it
 *  falls back to the host clock, which is what makes a server and a client disagree. */
export function checkIsToday(date: Date, today?: Date): boolean {
  return today ? isSameDay(date, today) : dateFnsIsToday(date);
}

/** Saturday and Sunday, used wherever the locale has nothing to say. */
export const DEFAULT_WEEKEND_DAYS: number[] = [0, 6];

/** `Intl.Locale` exposes week info as a method in the current spec and as a getter in
 *  engines that shipped the earlier proposal. Neither exists everywhere the library runs. */
interface WeekInfoCarrier {
  getWeekInfo?: () => { weekend: number[] };
  weekInfo?: { weekend: number[] };
}

/**
 * The weekend of a locale, as JS day numbers (0 = Sunday).
 *
 * Read from `Intl.Locale`, whose weekend is in ISO numbering (1 = Monday … 7 = Sunday).
 * Returns undefined where the runtime does not carry week info, or the code is unknown,
 * so the caller can fall back.
 */
export function weekendDaysOfLocale(localeCode: string | undefined): number[] | undefined {
  if (!localeCode) { return undefined; }
  // Memoised per code: a locale's weekend does not change at runtime, and constructing an
  // `Intl.Locale` is not free.
  if (!weekendCache.has(localeCode)) { weekendCache.set(localeCode, readWeekend(localeCode)); }
  return weekendCache.get(localeCode);
}

const weekendCache = new Map<string, number[] | undefined>();

function readWeekend(localeCode: string): number[] | undefined {
  if (typeof Intl === 'undefined' || typeof Intl.Locale !== 'function') { return undefined; }

  try {
    const resolved = new Intl.Locale(localeCode) as unknown as WeekInfoCarrier;
    const weekend = typeof resolved.getWeekInfo === 'function' ? resolved.getWeekInfo().weekend : resolved.weekInfo?.weekend;
    if (!Array.isArray(weekend) || weekend.length === 0) { return undefined; }
    // ISO 7 (Sunday) is 0 in JS day numbering; 1-6 are unchanged.
    return weekend.map(day => day % 7);
  } catch {
    return undefined;
  }
}

/** Check whether a date falls on one of the configured weekend days. */
export function checkIsWeekend(date: Date, weekendDays: number[] = DEFAULT_WEEKEND_DAYS): boolean {
  return weekendDays.includes(date.getDay());
}

/** Why a day cannot be selected. `unavailable` differs from the rest: such a day stays
 *  focusable so a screen-reader user can reach it and be told why. */
export type DisabledReason = 'before-min' | 'after-max' | 'listed' | 'predicate' | 'unavailable';

export interface DayAvailability {
  /** Out of bounds or explicitly disabled. Not selectable, and skipped by keyboard focus. */
  disabled: boolean;
  /** Present but not selectable — a booked date. Focusable, and announced as such. */
  unavailable: boolean;
  /** Which rule applied, or undefined when the day is selectable. */
  reason?: DisabledReason;
}

export interface AvailabilityRules {
  disabledIds: Set<string>;
  minDate?: Date;
  maxDate?: Date;
  disabledFn?: DisabledPredicate;
  unavailableIds?: Set<string>;
  unavailableFn?: DisabledPredicate;
}

/**
 * Classify a day against the calendar's rules.
 *
 * The reason was previously computed and thrown away, so a consumer could never tell a date
 * outside the allowed window from one that is merely booked — and the two need different
 * treatment both in the UI and for ARIA.
 */
export function dayAvailability(date: Date, rules: AvailabilityRules): DayAvailability {
  const { disabledIds, minDate, maxDate, disabledFn, unavailableIds, unavailableFn } = rules;

  if (minDate && date < minDate && !isSameDay(date, minDate)) {
    return { disabled: true, unavailable: false, reason: 'before-min' };
  }
  if (maxDate && date > maxDate && !isSameDay(date, maxDate)) {
    return { disabled: true, unavailable: false, reason: 'after-max' };
  }
  const id = dayIdFromDate(date);
  if (disabledIds.has(id)) {
    return { disabled: true, unavailable: false, reason: 'listed' };
  }
  if (disabledFn && disabledFn(date)) {
    return { disabled: true, unavailable: false, reason: 'predicate' };
  }
  if (unavailableIds?.has(id) || (unavailableFn && unavailableFn(date))) {
    // Focusable, so it is not `disabled`, but it cannot be selected either.
    return { disabled: false, unavailable: true, reason: 'unavailable' };
  }
  return { disabled: false, unavailable: false };
}

/** True when a day cannot be selected at all, for either reason. */
export function isDateBlocked(date: Date, rules: AvailabilityRules): boolean {
  const a = dayAvailability(date, rules);
  return a.disabled || a.unavailable;
}

/** True when no day of `[start, end]` falls within the calendar's bounds. */
export function isPeriodOutsideBounds(
  start: Date,
  end: Date,
  bounds: { minDate?: Date; maxDate?: Date },
): boolean {
  if (bounds.minDate && end < bounds.minDate) { return true; }
  if (bounds.maxDate && start > bounds.maxDate) { return true; }
  return false;
}
