import { format, isToday as dateFnsIsToday, isSameDay } from "./date-lib";
import { DateInput, DisabledPredicate } from "../types";

/** A bare calendar date with no time and no zone: "YYYY-MM-DD". */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parse a date input.
 *
 * A date-only string means that calendar day in the local zone. `new Date("2026-05-10")`
 * would read it as UTC midnight, which is the previous day everywhere west of Greenwich.
 * A full ISO instant keeps its instant semantics and resolves to the local day containing it.
 */
export function parseDateInput(value: DateInput): Date {
  if (typeof value === 'string' && DATE_ONLY.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    // setFullYear, because the Date constructor maps years 0-99 onto 1900-1999
    date.setFullYear(year, month - 1, day);
    return date;
  }
  return value instanceof Date ? new Date(value.getTime()) : new Date(value);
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
  if (!localeCode || typeof Intl === 'undefined' || typeof Intl.Locale !== 'function') { return undefined; }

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
  if (disabledIds.has(dayIdFromDate(date))) {
    return { disabled: true, unavailable: false, reason: 'listed' };
  }
  if (disabledFn && disabledFn(date)) {
    return { disabled: true, unavailable: false, reason: 'predicate' };
  }
  if (unavailableIds?.has(dayIdFromDate(date)) || (unavailableFn && unavailableFn(date))) {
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

/** Back-compat shim for the positional signature used across the library. */
export function isDateDisabled(
  date: Date,
  disabledIds: Set<string>,
  minDate?: Date,
  maxDate?: Date,
  disabledFn?: (date: Date) => boolean,
): boolean {
  return dayAvailability(date, { disabledIds, minDate, maxDate, disabledFn }).disabled;
}
