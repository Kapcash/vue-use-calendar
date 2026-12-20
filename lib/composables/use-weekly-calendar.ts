import { reactive, watch, computed, type Ref } from 'vue';
import { addWeeks, differenceInCalendarWeeks, format } from '../utils/date-lib';
import type { Week, WeeklyCalendarComposable, WeeklyOptions, NormalizedCalendarOptions, WeekId, WeekSettings } from '../types';
import { createPeriodCalendar } from '../core/period-calendar';
import { weekIdFromDate, weekFromWeekId, yearFromWeekId, generateWeek, makeNextWeekId, makePrevWeekId, weekOptions, startOfWeekId, startOfYearWeeks } from '../utils/week';
import { normalizeInt } from '../utils/validate';

export function weeklyCalendar<T>(globalOptions: NormalizedCalendarOptions<T>) {
  return function useWeeklyCalendar<
    MV extends Ref<Date[]> = Ref<Date[]>,
  >(opts: WeeklyOptions<T, MV> = {}): WeeklyCalendarComposable<T> {
    const { visibleWeeks = 1, weeksPerStep = 1 } = opts;

    const { nav, days, shared } = createPeriodCalendar<WeekId, Week<T>, T>({
      name: 'useWeeklyCalendar',
      options: globalOptions,
      selection: opts,
      // Read on every call: a `firstDayOfWeek` or `locale` change re-encodes the week ids.
      periodIdOf: date => weekIdFromDate(date, globalOptions),
      generatePeriod: (id, stateProvider) => generateWeek(id, globalOptions, stateProvider),
      nextId: makeNextWeekId(globalOptions),
      prevId: makePrevWeekId(globalOptions),
      // Adjacent weeks across New Year are 49 apart as ids, so measure real weeks.
      distance: (a, b) => Math.abs(differenceInCalendarWeeks(startOfWeekId(a, globalOptions), startOfWeekId(b, globalOptions), weekOptions(globalOptions))),
      shiftPeriod: (date, delta) => addWeeks(date, delta),
      // Normalised here so a warning names the option the consumer passed.
      windowSize: normalizeInt(visibleWeeks, { option: 'visibleWeeks', fallback: 1, min: 1 }),
      step: normalizeInt(weeksPerStep, { option: 'weeksPerStep', fallback: 1, min: 1 }),
    });

    // A week id minted under the old week start names a different week under the new one.
    watch(() => [globalOptions.firstDayOfWeek, globalOptions.locale], () => {
      // Midpoint, not first day: under a new week start the old first day can fall in the previous week.
      const days = nav.currentPeriod.value?.days;
      const anchor = days?.[Math.floor(days.length / 2)]?.date ?? days?.[0]?.date;
      nav.resetCache(anchor ? weekIdFromDate(anchor, globalOptions) : undefined);
    });

    // Getter/setter over `nav`, so no watchers are needed.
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

    /** "8 Jun – 14 Jun 2026": the span, for a live region to announce. */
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
      // A week has no padding; this lets one component render either composable.
      gridDays: days,
      gridLabel,
    };
  };
}

/** A WeekId for `year` and `weekNumber`, clamped to the weeks that year has (52 or 53). */
function normalizedWeekId(year: number, weekNumber: number, settings: WeekSettings): WeekId {
  const yearStart = startOfYearWeeks(year, settings);
  const nextYearStart = startOfYearWeeks(year + 1, settings);
  const weeksInYear = differenceInCalendarWeeks(nextYearStart, yearStart, weekOptions(settings));

  const clamped = normalizeInt(weekNumber, { option: 'weekNumber', fallback: 1, min: 1, max: weeksInYear, clampBelow: true });
  return weekIdFromDate(addWeeks(yearStart, clamped - 1), settings);
}
