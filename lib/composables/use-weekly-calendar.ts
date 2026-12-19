import { reactive, watch, computed, Ref } from "vue";
import { Week, WeeklyCalendarComposable, WeeklyOptions, NormalizedCalendarOptions, WeekId, SelectionMode, WeekSettings } from "../types";
import { createPeriodCalendar } from "../core/period-calendar";
import { addWeeks, differenceInCalendarWeeks, format } from "../utils/date-lib";
import { weekIdFromDate, weekFromWeekId, yearFromWeekId, generateWeek, makeNextWeekId, makePrevWeekId, weekOptions, startOfWeekId, startOfYearWeeks } from "../utils/week";
import { normalizeInt } from "../utils/validate";

export function weeklyCalendar<T>(globalOptions: NormalizedCalendarOptions<T>) {
  return function useWeeklyCalendar<
    M extends SelectionMode | undefined = undefined,
    MV extends Ref<Date[]> = Ref<Date[]>,
  >(opts: WeeklyOptions<M, T, MV> = {}): WeeklyCalendarComposable<T, M> {
    const { visibleWeeks = 1, weeksPerStep = 1 } = opts;

    const { nav, days, shared } = createPeriodCalendar<WeekId, Week<T>, T, M>({
      name: 'useWeeklyCalendar',
      options: globalOptions,
      selection: opts,
      // Read through the options on every call, so a `firstDayOfWeek` or `locale` change —
      // which re-encodes the week ids themselves — is picked up rather than frozen.
      periodIdOf: date => weekIdFromDate(date, globalOptions),
      generatePeriod: (id, stateProvider) => generateWeek(id, globalOptions, stateProvider),
      nextId: makeNextWeekId(globalOptions),
      prevId: makePrevWeekId(globalOptions),
      // WeekId packs year * 100 + week, so two adjacent weeks across a New Year are 49
      // apart by subtraction. Rank eviction by the real number of weeks between them.
      distance: (a, b) => Math.abs(differenceInCalendarWeeks(startOfWeekId(a, globalOptions), startOfWeekId(b, globalOptions), weekOptions(globalOptions))),
      shiftPeriod: (date, delta) => addWeeks(date, delta),
      windowSize: visibleWeeks,
      step: weeksPerStep,
    });

    // A WeekId is `weekYear * 100 + weekNumber` under a particular week start and numbering
    // scheme, so an id minted under the old one names a different week under the new one.
    // Re-anchor on a real date from the week on screen, then discard everything generated
    // under the old grid. Selection survives: it lives in `selectedIds`, not in the cache.
    watch(() => [globalOptions.firstDayOfWeek, globalOptions.locale], () => {
      // The midpoint of the displayed week, not its first day: under a different week start
      // the old first day falls into the *previous* week, which would silently page backwards.
      const days = nav.currentPeriod.value?.days;
      const anchor = days?.[Math.floor(days.length / 2)]?.date ?? days?.[0]?.date;
      nav.resetCache(anchor ? weekIdFromDate(anchor, globalOptions) : undefined);
    });

    // Reactive currentWeekAndYear backed by nav — getter/setter removes watch loops.
    const currentWeekAndYear = reactive({
      get weekNumber() { return weekFromWeekId(nav.currentPeriodId.value); },
      set weekNumber(value: number) {
        const newId = normalizedWeekId(yearFromWeekId(nav.currentPeriodId.value), value, globalOptions);
        if (newId !== nav.currentPeriodId.value) { nav.jumpTo(newId); }
      },
      get year() { return yearFromWeekId(nav.currentPeriodId.value); },
      set year(value: number) {
        const newId = normalizedWeekId(value, currentWeekAndYear.weekNumber, globalOptions);
        if (newId !== nav.currentPeriodId.value) { nav.jumpTo(newId); }
      },
    });

    /** "8 – 14 June 2026": the span, which is what a live region should announce for a
     *  week view. A bare week number tells a screen-reader user almost nothing. */
    const gridLabel = computed(() => {
      const visible = nav.visiblePeriods.value;
      if (visible.length === 0) { return ''; }
      const first = visible[0].days[0]?.date;
      const lastWeek = visible[visible.length - 1];
      const last = lastWeek.days[lastWeek.days.length - 1]?.date;
      if (!first || !last) { return ''; }
      const opts = { locale: globalOptions.locale };
      return `${format(first, 'd MMM', opts)} – ${format(last, 'd MMM yyyy', opts)}`;
    });

    return {
      ...shared,
      currentWeek: nav.currentPeriod,
      currentWeekAndYear,
      weeks: nav.allPeriods,
      visibleWeeks: nav.visiblePeriods,
      days,
      // A week never needs padding, so the grid and the period hold the same days.
      // It exists so one component can render either composable.
      gridDays: days,
      nextWeek: shared.next,
      prevWeek: shared.prev,
      nextWeekEnabled: shared.nextEnabled,
      prevWeekEnabled: shared.prevEnabled,
      gridLabel,
    };
  };
}

/**
 * Build a WeekId from a year and a week number, clamping the week to the range that
 * year actually has. The upper bound is derived — 52 or 53, depending on the year and
 * on the first day of the week — never hardcoded. The id is produced from a real date
 * in the resulting week, so the accessors can never disagree with the days rendered.
 */
function normalizedWeekId(year: number, weekNumber: number, settings: WeekSettings): WeekId {
  const yearStart = startOfYearWeeks(year, settings);
  const nextYearStart = startOfYearWeeks(year + 1, settings);
  const weeksInYear = differenceInCalendarWeeks(nextYearStart, yearStart, weekOptions(settings));

  const clamped = normalizeInt(weekNumber, { option: 'weekNumber', fallback: 1, min: 1, max: weeksInYear, clampBelow: true });
  return weekIdFromDate(addWeeks(yearStart, clamped - 1), settings);
}
