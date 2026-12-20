/** The only module under `lib/` that imports `date-fns` (ESLint enforces it), and so the seam
 *  for swapping the date library. */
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
