import { computed, type ComputedRef, type MaybeRefOrGetter, toValue } from 'vue';
import { addDays, format } from '../utils/date-lib';
import type { WeekdayInputFormat, NormalizedCalendarOptions, WeekdayItem } from '../types';

// A fixed Sunday reference date — stable regardless of when the composable is called.
const FIXED_SUNDAY = new Date(2000, 0, 2);

/**
 * Weekday headers, ordered from the calendar's own week start.
 *
 * Each item carries both the short `label` a header cell shows and the full `abbr` an
 * `<th abbr="...">` needs — a screen reader announcing "M" is not usable, and the consumer
 * cannot derive the full name from the abbreviated one.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useWeekdays (opts: NormalizedCalendarOptions<any>): (weekdayFormat?: MaybeRefOrGetter<WeekdayInputFormat>) => ComputedRef<WeekdayItem[]> {
  return (weekdayFormat: MaybeRefOrGetter<WeekdayInputFormat> = 'iiiii'): ComputedRef<WeekdayItem[]> => {
    return computed<WeekdayItem[]>(() => {
      const ordered = Array.from(Array(7).keys()).map(i => addDays(FIXED_SUNDAY, i));
      for (let shift = 0; shift < opts.firstDayOfWeek; shift++) {
        ordered.push(ordered.shift()!);
      }

      return ordered.map((date) => {
        const dayOfWeek = date.getDay();
        return {
          label: format(date, toValue(weekdayFormat), { locale: opts.locale }),
          abbr: format(date, 'iiii', { locale: opts.locale }),
          dayOfWeek,
          isWeekend: opts.weekendDays.includes(dayOfWeek),
        };
      });
    });
  };
}
