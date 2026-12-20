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

/** Apply defaults and coerce inputs; every property is a getter, so refs and getters stay reactive. */
export function normalizeGlobalParameters<T>(opts: CalendarOptions<T> = {}): NormalizedCalendarOptions<T> {
  // Memoised: `disabledIds` is read once per generated day, so rebuilding the Set per read is quadratic.
  const disabled = computed(() => resolveDisabled(opts.disabled, 'disabled'));
  const disabledIds = computed(() => new Set(
    disabled.value.dates?.map(dis => dayIdFromDate(startOfDay(toValidDate(dis, 'disabled')))) ?? [],
  ));
  const unavailable = computed(() => resolveDisabled(opts.unavailable, 'unavailable'));
  const unavailableIds = computed(() => new Set(
    unavailable.value.dates?.map(dis => dayIdFromDate(startOfDay(toValidDate(dis, 'unavailable')))) ?? [],
  ));

  // Parsed once per change; the bounds feed `initialDate`, navigation and the availability rules.
  const optionalDay = (value: DateInput | undefined, option: string) => value ? startOfDay(toValidDate(value, option)) : undefined;
  const minDate = computed(() => optionalDay(toValue(opts.minDate), 'minDate'));
  const maxDate = computed(() => optionalDay(toValue(opts.maxDate), 'maxDate'));

  // Memoised: `isWeekend` reads it once per day.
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
      // The one place the library reads the clock, so a server and a client can agree on today.
      const v = toValue(opts.today);
      return v ? startOfDay(toValidDate(v, 'today')) : startOfDay(new Date());
    },
    get initialDate(): Date {
      return this.explicitInitialDate ?? clampDay(this.today, minDate.value, maxDate.value);
    },
    get explicitInitialDate(): Date | undefined {
      return optionalDay(toValue(opts.initialDate), 'initialDate');
    },
    get minDate(): Date | undefined {
      return minDate.value;
    },
    get maxDate(): Date | undefined {
      return maxDate.value;
    },
    get firstDayOfWeek(): FirstDayOfWeek {
      // `??`, so an explicit 0 is a choice; otherwise the locale's own week start.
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

/** `date`, or the nearer bound when it falls outside them. */
function clampDay(date: Date, min: Date | undefined, max: Date | undefined): Date {
  if (min && date < min) { return min; }
  if (max && date > max) { return max; }
  return date;
}

/** Any date works: a getter ignores it, a predicate answers a boolean. */
const DISABLED_PROBE_DATE = new Date(2000, 0, 1);

/** A bare function is ambiguous by arity, so it is probed with a date and classified by what it returns. */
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

  // Unclassifiable: warn rather than silently disable nothing. A getter may return `undefined`, so only warn if it takes a parameter.
  if (typeof raw === 'function' && (resolved != null || raw.length > 0)) {
    warnDev(
      `\`${option}\` was given a function that returned ${typeof resolved} when probed with a date. `
      + 'A predicate must return a boolean; a getter must return an array of dates. No day is '
      + `${option} by it.`,
    );
  }
  return {};
}
