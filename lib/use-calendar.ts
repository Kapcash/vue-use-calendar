import { computed, toValue } from 'vue';
import { startOfDay } from './utils/date-lib';
import type { CalendarOptions, CalendarComposables, NormalizedCalendarOptions, FirstDayOfWeek, DateInput, DisabledPredicate, TextDirection } from './types';
import { useWeekdays } from './composables/use-weekdays';
import { monthlyCalendar } from './composables/use-monthly-calendar';
import { weeklyCalendar } from './composables/use-weekly-calendar';
import { useMonthsList } from './composables/use-months-list';
import { useYearsList } from './composables/use-years-list';
import { dayIdFromDate, toValidDate, weekendDaysOfLocale, DEFAULT_WEEKEND_DAYS } from './utils/date';
import { warnDev } from './utils/validate';

export function useCalendar<T = unknown>(rawOptions?: CalendarOptions<T>): CalendarComposables<T> {
  const options = normalizeGlobalParameters<T>(rawOptions);

  return {
    useMonthlyCalendar: monthlyCalendar<T>(options),
    useWeeklyCalendar: weeklyCalendar<T>(options),
    useWeekdays: useWeekdays(options),
    useMonthsList: useMonthsList(options),
    useYearsList: useYearsList(options),
  };
}

/** Normalize user input options:
 * - add default values
 * - normalize the multiple types into one type
 * - skip non valid options
 * - each property is a getter so refs / getters passed as option values stay reactive
 */
export function normalizeGlobalParameters<T>(opts: CalendarOptions<T> = {}): NormalizedCalendarOptions<T> {
  // Memoised. `disabledIds` is read once per generated day, and rebuilding the Set on every
  // read made month generation O(days x disabled dates) with an allocation per day. `computed`
  // keeps it reactive, which the composables' disabled watchEffect depends on.
  const disabled = computed(() => resolveDisabled(opts.disabled, 'disabled'));
  const disabledIds = computed(() => new Set(
    disabled.value.dates?.map(dis => dayIdFromDate(startOfDay(toValidDate(dis, 'disabled')))) ?? [],
  ));
  const unavailable = computed(() => resolveDisabled(opts.unavailable, 'unavailable'));
  const unavailableIds = computed(() => new Set(
    unavailable.value.dates?.map(dis => dayIdFromDate(startOfDay(toValidDate(dis, 'unavailable')))) ?? [],
  ));

  // Each parsed once per change rather than on every read: the bounds feed `initialDate`,
  // navigation and the availability rules.
  const optionalDay = (value: DateInput | undefined, option: string) => value ? startOfDay(toValidDate(value, option)) : undefined;
  const minDate = computed(() => optionalDay(toValue(opts.minDate), 'minDate'));
  const maxDate = computed(() => optionalDay(toValue(opts.maxDate), 'maxDate'));

  // `isWeekend` reads this once per day, so it is memoised rather than re-resolving the locale.
  const weekendDays = computed(() => toValue(opts.weekendDays)
    ?? weekendDaysOfLocale(toValue(opts.locale)?.code)
    ?? DEFAULT_WEEKEND_DAYS);

  // One object per distinct rule set, so the hot path allocates nothing per day.
  const availabilityRules = computed(() => ({
    disabledIds: disabledIds.value,
    minDate: minDate.value,
    maxDate: maxDate.value,
    disabledFn: disabled.value.predicate,
    unavailableIds: unavailableIds.value,
    unavailableFn: unavailable.value.predicate,
  }));

  return {
    get availabilityRules() {
      return availabilityRules.value;
    },
    get today(): Date {
      // The one place the library reads the clock. Injecting it is what lets a server and a
      // client agree on which day is today, rather than each asking their own host.
      const v = toValue(opts.today);
      return v ? startOfDay(toValidDate(v, 'today')) : startOfDay(new Date());
    },
    get initialDate(): Date {
      return optionalDay(toValue(opts.initialDate), 'initialDate') ?? minDate.value ?? this.today;
    },
    get minDate(): Date | undefined {
      return minDate.value;
    },
    get maxDate(): Date | undefined {
      return maxDate.value;
    },
    get firstDayOfWeek(): FirstDayOfWeek {
      // `??`, so an explicit 0 is a choice rather than an omission. Falling back to the
      // locale's own week start: passing a locale and getting a Sunday-first French
      // calendar is not what the option implies.
      return toValue(opts.firstDayOfWeek)
        ?? (toValue(opts.locale)?.options?.weekStartsOn as FirstDayOfWeek | undefined)
        ?? 0;
    },
    get locale() {
      return toValue(opts.locale);
    },
    get preSelection(): Date[] {
      const ps = toValue(opts.preSelection);
      return (Array.isArray(ps) ? ps : [ps])
        .filter(d => d != null)
        .map(d => startOfDay(toValidDate(d, 'preSelection')));
    },
    get weekendDays(): number[] {
      return weekendDays.value;
    },
    get direction(): TextDirection {
      return toValue(opts.direction) ?? 'ltr';
    },
    get meta(): (date: Date) => T {
      return opts.meta ?? ((() => undefined) as unknown as (date: Date) => T);
    },
  };
}

/** Probe date used to tell a bare predicate apart from a bare getter. Any date works:
 *  a getter ignores the argument, a predicate answers with a boolean. */
const DISABLED_PROBE_DATE = new Date(2000, 0, 1);

/** Resolve the `disabled` option, which may be a date array, a ref or getter holding one,
 *  a predicate, or a ref or getter holding a predicate.
 *
 *  A bare function is ambiguous — `() => dates` and `(date = today) => boolean` are
 *  indistinguishable by arity — so it is called with a probe date and classified on what it
 *  returns. Calling it here is also what keeps a getter reactive: this runs inside the
 *  enclosing option getter, so the dependency is tracked as usual.
 */
function resolveDisabled<T>(
  raw: CalendarOptions<T>['disabled'],
  option: 'disabled' | 'unavailable',
): { dates?: Array<DateInput>; predicate?: DisabledPredicate } {
  if (raw == null) { return {}; }

  const resolved = typeof raw === 'function'
    ? (raw as (date: Date) => unknown)(DISABLED_PROBE_DATE)
    : toValue(raw);

  if (typeof resolved === 'boolean') { return { predicate: raw as DisabledPredicate }; }
  if (typeof resolved === 'function') { return { predicate: resolved as DisabledPredicate }; }
  if (Array.isArray(resolved)) { return { dates: resolved as Array<DateInput> }; }

  // A bare function that answered neither a boolean nor dates — `d => set.has(id(d)) || undefined`,
  // a 0/1 — cannot be classified, and silently disabling nothing is the worst outcome. A getter
  // may legitimately return `undefined`, so that case only warns when the function declares a
  // parameter, i.e. was written as a predicate.
  if (typeof raw === 'function' && (resolved != null || raw.length > 0)) {
    warnDev(
      `\`${option}\` was given a function that returned ${typeof resolved} when probed with a date. `
      + 'A predicate must return a boolean; a getter must return an array of dates. No day is '
      + `${option} by it.`,
    );
  }
  return {};
}
