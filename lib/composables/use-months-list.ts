import { computed, type ComputedRef, toValue } from 'vue';
import { addMonths, endOfMonth, format as dateFormat, startOfMonth } from '../utils/date-lib';
import type { NormalizedCalendarOptions, MonthInputFormat, MonthListItem, MonthsListOptions } from '../types';
import { isPeriodOutsideBounds } from '../utils/date';

const NB_OF_MONTHS = 12;
const DEFAULT_MONTH_FORMAT: MonthInputFormat = 'MMMM';

/** The twelve months as items, each with a `Date` to jump to and a `disabled` flag from the bounds. */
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
          // Only when the whole month is out of bounds; a partly available one is still navigable.
          disabled: isPeriodOutsideBounds(startOfMonth(date), endOfMonth(date), opts),
        };
      });
    });
  };
}
