import { computed, reactive, watch, type Ref } from 'vue';
import { addMonths, format } from '../utils/date-lib';
import type { Month, MonthlyCalendarComposable, MonthlyOptions, NormalizedCalendarOptions, MonthId } from '../types';
import { monthIdFromDate, monthIdFromYearMonth, monthFromMonthId, yearFromMonthId, generateMonth } from '../utils/month';
import { createPeriodCalendar } from '../core/period-calendar';
import { normalizeInt } from '../utils/validate';

export function monthlyCalendar<T>(globalOptions: NormalizedCalendarOptions<T>) {
  return function useMonthlyCalendar<
    MV extends Ref<Date[]> = Ref<Date[]>,
  >(opts: MonthlyOptions<T, MV> = {}): MonthlyCalendarComposable<T> {
    const { fullWeeks = true, fixedWeeks = false, visibleMonths = 1, monthsPerStep = 1 } = opts;

    const { nav, gridDays, days, shared } = createPeriodCalendar<MonthId, Month<T>, T>({
      name: 'useMonthlyCalendar',
      options: globalOptions,
      selection: opts,
      periodIdOf: date => monthIdFromDate(date) as MonthId,
      generatePeriod: (id, stateProvider) => generateMonth(id, globalOptions, { fullWeeks, fixedWeeks, stateProvider }),
      shiftPeriod: (date, delta) => addMonths(date, delta),
      // Normalised here so a warning names the option the consumer passed.
      windowSize: normalizeInt(visibleMonths, { option: 'visibleMonths', fallback: 1, min: 1 }),
      step: normalizeInt(monthsPerStep, { option: 'monthsPerStep', fallback: 1, min: 1 }),
    });

    // Cached months were laid out under the old week start; month ids don't depend on it, so no re-anchor.
    watch(() => globalOptions.firstDayOfWeek, () => { nav.resetCache(); });

    // Getter/setter over `nav`, so no watchers are needed.
    const currentMonthAndYear = reactive({
      get month() { return monthFromMonthId(nav.currentPeriodId.value); },
      set month(value: number) {
        const clamped = normalizeInt(value, { option: 'month', fallback: 0, min: 0, max: 11, clampBelow: true });
        const newId = monthIdFromYearMonth(currentMonthAndYear.year, clamped) as MonthId;
        if (newId !== nav.currentPeriodId.value) { nav.jumpTo(newId); }
      },
      get year() { return yearFromMonthId(nav.currentPeriodId.value); },
      set year(value: number) {
        const newId = monthIdFromYearMonth(value, currentMonthAndYear.month) as MonthId;
        if (newId !== nav.currentPeriodId.value) { nav.jumpTo(newId); }
      },
    });

    /** "June 2026", or "June 2026 to August 2026" for a multi-month window. */
    const gridLabel = computed(() => {
      const visible = nav.visiblePeriods.value;
      if (visible.length === 0) { return ''; }
      const label = (mo: Month<T>) => format(new Date(mo.year, mo.month, 1), 'LLLL yyyy', { locale: globalOptions.locale });
      const first = label(visible[0]);
      return visible.length === 1 ? first : `${first} – ${label(visible[visible.length - 1])}`;
    });

    return {
      ...shared,
      currentMonth: nav.currentPeriod,
      currentMonthAndYear,
      months: nav.allPeriods,
      visibleMonths: nav.visiblePeriods,
      // `days` is the month's own days; `gridDays` adds the padding that fills the week rows.
      days,
      gridDays,
      gridLabel,
    };
  };
}
