import { computed, reactive, watch, Ref } from "vue";
import { Month, MonthlyCalendarComposable, MonthlyOptions, NormalizedCalendarOptions, MonthId, SelectionMode } from "../types";
import { monthIdFromDate, monthIdFromYearMonth, monthFromMonthId, yearFromMonthId, generateMonth } from "../utils/month";
import { createPeriodCalendar } from "../core/period-calendar";
import { addMonths, format } from "../utils/date-lib";
import { normalizeInt } from "../utils/validate";

export function monthlyCalendar<T>(globalOptions: NormalizedCalendarOptions<T>) {
  return function useMonthlyCalendar<
    M extends SelectionMode | undefined = undefined,
    MV extends Ref<Date[]> = Ref<Date[]>,
  >(opts: MonthlyOptions<M, T, MV> = {}): MonthlyCalendarComposable<T, M> {
    const { fullWeeks = true, fixedWeeks = false, visibleMonths = 1, monthsPerStep = 1 } = opts;

    const { nav, gridDays, days, shared } = createPeriodCalendar<MonthId, Month<T>, T, M>({
      name: 'useMonthlyCalendar',
      options: globalOptions,
      selection: opts,
      periodIdOf: date => monthIdFromDate(date) as MonthId,
      generatePeriod: (id, stateProvider) => generateMonth(id, globalOptions, fullWeeks, stateProvider, fixedWeeks),
      shiftPeriod: (date, delta) => addMonths(date, delta),
      windowSize: visibleMonths,
      step: monthsPerStep,
    });

    // Every cached month was laid out under the old week start, so keeping them beside
    // newly generated ones renders two different grids in one list. Month ids themselves do
    // not depend on it, so re-anchoring is unnecessary. Selection survives: it lives in
    // `selectedIds` and in the shared state map, neither of which is the period cache.
    watch(() => globalOptions.firstDayOfWeek, () => { nav.resetCache(); });

    // Reactive currentMonthAndYear backed by nav — getter/setter removes watch loops.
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
      // `days` is the month's own days; `gridDays` adds the padding needed to fill the
      // week rows. The old names were the other way round, so the obvious one was the
      // one almost nobody wanted.
      days,
      gridDays,
      nextMonth: shared.next,
      prevMonth: shared.prev,
      nextMonthEnabled: shared.nextEnabled,
      prevMonthEnabled: shared.prevEnabled,
      gridLabel,
    };
  };
}
