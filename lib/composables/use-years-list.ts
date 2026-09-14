import { addYears, format as formatDate } from 'date-fns';
import { computed, ComputedRef, toValue } from 'vue';
import { NormalizedCalendarOptions, YearsListOptions } from '../types';
import { normalizeCount, normalizeInt } from '../utils/validate';

const DEFAULT_YEARS_AMOUNT = 10;
const DEFAULT_YEAR_FORMAT = 'yyyy';
/** Upper bound on generated entries. A longer list is a misconfiguration, not a use case. */
const MAX_YEARS_COUNT = 1000;

/** Generates a consecutive list of years formatted as strings. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useYearsList (opts: NormalizedCalendarOptions<any>): (options?: YearsListOptions) => ComputedRef<string[]> {
  return (options: YearsListOptions = {}): ComputedRef<string[]> => {
    // From the calendar's own clock, so a server and a client produce the same list.
    const currentYear = () => opts.today.getFullYear();

    // Compute normalized parameters with defaults applied
    // `??` rather than `||` throughout: an explicit 0 is a value, not an omission.
    const normalizedParams = computed<{ fromYear: number; toYear: number | undefined; amount: number }>(() => {
      const rawFrom = toValue(options.fromYear);
      const rawTo = toValue(options.toYear);
      const rawAmount = toValue(options.amount);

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

    // Compute formatted years
    return computed<string[]>(() => {
      return yearsDates.value.map(day =>
        formatDate(day, toValue(options.format) ?? DEFAULT_YEAR_FORMAT, { locale: opts.locale }),
      );
    });
  };
}
