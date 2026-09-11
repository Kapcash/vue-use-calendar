import { format, isToday as dateFnsIsToday, isSameDay } from "date-fns";
import { DateInput } from "../types";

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

/** Check if a date is today. */
export function checkIsToday(date: Date): boolean {
  return dateFnsIsToday(date);
}

/** Check if day is Saturday (6) or Sunday (0). */
export function checkIsWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

/** Check if a date is disabled by the disabled set, disabledFn, minDate, or maxDate.
 *  `disabledIds` is a Set of "YYYY-MM-DD" strings for O(1) lookup. */
export function isDateDisabled(
  date: Date,
  disabledIds: Set<string>,
  minDate?: Date,
  maxDate?: Date,
  disabledFn?: (date: Date) => boolean,
): boolean {
  if (minDate && date < minDate && !isSameDay(date, minDate)) {
    return true;
  }
  if (maxDate && date > maxDate && !isSameDay(date, maxDate)) {
    return true;
  }
  if (disabledFn && disabledFn(date)) {
    return true;
  }
  return disabledIds.has(dayIdFromDate(date));
}
