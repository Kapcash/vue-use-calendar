/**
 * The library's single point of contact with `date-fns`.
 *
 * Every date computation in `lib/` imports from here rather than from `date-fns` directly.
 * That is the whole seam: swapping the date library, or offering a Temporal build, becomes
 * a change to this one file instead of a change spread across thirteen. It costs nothing
 * today — the re-exports are erased by the bundler — and it is the difference between a
 * contained migration and an unbounded one.
 *
 * Rule: nothing under `lib/` may import from `date-fns` except this module and the one
 * `Locale` type import in `types.ts`, which is a type and disappears at build time.
 */
export {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarDays,
  differenceInCalendarWeeks,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  getWeek,
  getWeekYear,
  isAfter,
  isSameDay,
  isToday,
  parseISO,
  setYear,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfWeekYear,
} from 'date-fns';

export type { Locale } from 'date-fns';
