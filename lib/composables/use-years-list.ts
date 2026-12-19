import { addYears, format as formatDate } from "../utils/date-lib";
import { computed, ComputedRef, toValue } from 'vue';
import { NormalizedCalendarOptions, YearListItem, YearsListOptions } from '../types';
import { isPeriodOutsideBounds } from './use-months-list';
import { normalizeCount, normalizeInt } from '../utils/validate';

const DEFAULT_YEARS_AMOUNT = 10;
const DEFAULT_YEAR_FORMAT = 'yyyy';
/** Upper bound on generated entries. A longer list is a misconfiguration, not a use case. */
const MAX_YEARS_COUNT = 1000;

/** Generates a consecutive list of years formatted as strings. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useYearsList (opts: NormalizedCalendarOptions<any>): (options?: YearsListOptions) => ComputedRef<YearListItem[]> {
  return (options: YearsListOptions = {}): ComputedRef<YearListItem[]> => {
    // From the calendar's own clock, so a server and a client produce the same list.
    const currentYear = () => opts.today.getFullYear();

    // Compute normalized parameters with defaults applied
    // `??` rather than `||` throughout: an explicit 0 is a value, not an omission.
    const normalizedParams = computed<{ fromYear: number; toYear: number | undefined; amount: number }>(() => {
      const rawFrom = toValue(options.fromYear);
      const rawTo = toValue(options.toYear);
      const rawAmount = toValue(options.amount);

      const rawPageSize = toValue(options.pageSize);
      const rawPage = toValue(options.page);

      // Paging, for a decade view: `pageSize: 12, page: n` walks the grid a block at a time
      // without the consumer recomputing `fromYear`/`toYear` on every click.
      if (rawPageSize != null) {
        const size = normalizeCount(rawPageSize, 1, MAX_YEARS_COUNT, 'pageSize');
        const page = rawPage == null ? 0 : normalizeInt(rawPage, 0, 'page');
        const anchor = rawFrom == null ? currentYear() : normalizeInt(rawFrom, currentYear(), 'fromYear');
        const blockStart = anchor - ((anchor % size) + size) % size + page * size;
        return { fromYear: blockStart, toYear: blockStart + size - 1, amount: size };
      }

      let fromYear = rawFrom == null ? currentYear() : normalizeInt(rawFrom, currentYear(), 'fromYear');
      let toYear = rawTo == null ? undefined : normalizeInt(rawTo, currentYear(), 'toYear');
      let amount = rawAmount == null ? undefined : normalizeCount(rawAmount, 0, MAX_YEARS_COUNT, 'amount');

      if (toYear == null && amount == null) {
        toYear = currentYear() + DEFAULT_YEARS_AMOUNT;
        amount = DEFAULT_YEARS_AMOUNT;
      }

      if (toYear != null && fromYear > toYear) {
        [fromYear, toYear] = [toYear, fromYear];
      }

      return { fromYear, toYear, amount: amount ?? 0 };
    });

    // Compute number of years to generate
    const yearsCount = computed<number>(() => {
      const { fromYear, toYear, amount } = normalizedParams.value;
      // +1 because we include the last year
      const count = toYear != null ? toYear - fromYear + 1 : amount;
      // The count reaches `Array()`, which throws on a negative, fractional or huge length.
      return normalizeCount(count, 0, MAX_YEARS_COUNT, toYear != null ? 'toYear' : 'amount');
    });

    // Compute array of year dates
    const yearsDates = computed<Date[]>(() => {
      const { fromYear } = normalizedParams.value;
      const nbOfYears = yearsCount.value;
      // setFullYear, because the Date constructor maps years 0-99 onto 1900-1999
      const anyJanuary = new Date(fromYear, 0, 1);
      anyJanuary.setFullYear(fromYear);

      return Array.from(Array(nbOfYears).keys()).map(i => addYears(anyJanuary, i));
    });

    // Rich items, not bare strings: a year picker needs a Date to jump to and needs to
    // know which years the calendar's bounds rule out.
    return computed<YearListItem[]>(() => {
      const format = toValue(options.format) ?? DEFAULT_YEAR_FORMAT;
      const todayYear = opts.today.getFullYear();

      return yearsDates.value.map((date) => {
        const year = date.getFullYear();
        const yearEnd = new Date(year, 11, 31);
        yearEnd.setFullYear(year);
        return {
          label: formatDate(date, format, { locale: opts.locale }),
          year,
          date,
          isCurrent: year === todayYear,
          disabled: isPeriodOutsideBounds(date, yearEnd, opts),
        };
      });
    });
  };
}
