import { addMonths, endOfMonth, format as dateFormat, startOfMonth } from "../utils/date-lib";
import { computed, ComputedRef, MaybeRefOrGetter, toValue } from 'vue';
import { NormalizedCalendarOptions, MonthInputFormat, MonthListItem, MonthsListOptions } from '../types';

const NB_OF_MONTHS = 12;
const DEFAULT_MONTH_FORMAT: MonthInputFormat = 'MMMM';

/**
 * The twelve months as selectable items.
 *
 * These used to be bare strings, which is why the "click the header to zoom out" navigation
 * every date picker has could not be built on them: no `Date` to jump to, and no way to tell
 * which months the calendar's own bounds rule out.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useMonthsList (opts: NormalizedCalendarOptions<any>): (options?: MonthsListOptions) => ComputedRef<MonthListItem[]> {
  return (options: MonthsListOptions = {}): ComputedRef<MonthListItem[]> => {
    return computed<MonthListItem[]>(() => {
      const year = toValue(options.year) ?? opts.today.getFullYear();
      const format = toValue(options.format) ?? DEFAULT_MONTH_FORMAT;
      const today = opts.today;

      return Array.from(Array(NB_OF_MONTHS).keys()).map((index) => {
        const date = addMonths(new Date(year, 0, 1), index);
        return {
          label: dateFormat(date, format, { locale: opts.locale }),
          month: index,
          year,
          date,
          isCurrent: today.getFullYear() === year && today.getMonth() === index,
          // Disabled only when the whole month lies outside the bounds: a partially
          // available month is still worth navigating to.
          disabled: isPeriodOutsideBounds(startOfMonth(date), endOfMonth(date), opts),
        };
      });
    });
  };
}

/** True when no day of `[start, end]` falls within the calendar's bounds. */
export function isPeriodOutsideBounds(
  start: Date,
  end: Date,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  opts: NormalizedCalendarOptions<any>,
): boolean {
  if (opts.minDate && end < opts.minDate) { return true; }
  if (opts.maxDate && start > opts.maxDate) { return true; }
  return false;
}

export type { MaybeRefOrGetter };
