import { computed, type ComputedRef, toValue } from 'vue';
import { addYears, endOfYear, format as formatDate, setYear } from '../utils/date-lib';
import type { NormalizedCalendarOptions, YearListItem, YearsListOptions } from '../types';
import { isPeriodOutsideBounds } from '../utils/date';
import { normalizeInt } from '../utils/validate';

const DEFAULT_YEARS_AMOUNT = 10;
const DEFAULT_YEAR_FORMAT = 'yyyy';
const JANUARY_1ST = new Date(2000, 0, 1);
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
        const size = normalizeInt(rawPageSize, { option: 'pageSize', fallback: 1, min: 1, max: MAX_YEARS_COUNT });
        const page = rawPage == null ? 0 : normalizeInt(rawPage, { option: 'page', fallback: 0 });
        const anchor = rawFrom == null ? currentYear() : normalizeInt(rawFrom, { option: 'fromYear', fallback: currentYear() });
        const blockStart = anchor - ((anchor % size) + size) % size + page * size;
        return { fromYear: blockStart, toYear: blockStart + size - 1, amount: size };
      }

      let fromYear = rawFrom == null ? currentYear() : normalizeInt(rawFrom, { option: 'fromYear', fallback: currentYear() });
      let toYear = rawTo == null ? undefined : normalizeInt(rawTo, { option: 'toYear', fallback: currentYear() });
      let amount = rawAmount == null ? undefined : normalizeInt(rawAmount, { option: 'amount', fallback: 0, min: 0, max: MAX_YEARS_COUNT });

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
      return normalizeInt(count, { option: toYear != null ? 'toYear' : 'amount', fallback: 0, min: 0, max: MAX_YEARS_COUNT });
    });

    // Compute array of year dates
    const yearsDates = computed<Date[]>(() => {
      const { fromYear } = normalizedParams.value;
      const nbOfYears = yearsCount.value;
      // `setYear`, not the Date constructor, which maps years 0-99 onto 1900-1999
      const anyJanuary = setYear(JANUARY_1ST, fromYear);

      return Array.from(Array(nbOfYears).keys()).map(i => addYears(anyJanuary, i));
    });

    // Rich items, not bare strings: a year picker needs a Date to jump to and needs to
    // know which years the calendar's bounds rule out.
    return computed<YearListItem[]>(() => {
      const format = toValue(options.format) ?? DEFAULT_YEAR_FORMAT;
      const todayYear = opts.today.getFullYear();

      return yearsDates.value.map((date) => {
        const year = date.getFullYear();
        const yearEnd = endOfYear(date);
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
