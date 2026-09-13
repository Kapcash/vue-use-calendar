import { computed, reactive, watch, watchEffect } from "vue";
import { Week, WeeklyCalendarComposable, WeeklyOptions, NormalizedCalendarOptions, WeekId, SelectionMode, WeekSettings } from "../types";
import { createNavigation } from "../core/navigation";
import { createSelectionState } from "../core/selection";
import { createKeyboardNavigation } from "../core/keyboard-navigation";
import { addWeeks, differenceInCalendarWeeks, startOfWeekYear } from "date-fns";
import { weekIdFromDate, weekFromWeekId, yearFromWeekId, generateWeek, makeNextWeekId, makePrevWeekId, weekOptions } from "../utils/week";
import { isDateDisabled } from "../utils/date";
import { clampInt } from "../utils/validate";

export function weeklyCalendar<T>(globalOptions: NormalizedCalendarOptions<T>) {
  return function useWeeklyCalendar<M extends SelectionMode | undefined = undefined>(opts?: WeeklyOptions<M, T>): WeeklyCalendarComposable<T, M> {
    const { mode, count = 1, step = 1, minRange, maxRange, maxSelections, onSelect, modelValue } = opts ?? {};

    const startWeekId = weekIdFromDate(globalOptions.startOn, globalOptions);

    // Navigation bounds come from minDate/maxDate only. An absent bound means
    // unbounded in that direction, so a calendar built with no options navigates freely.
    // `infinite` is deprecated and has no effect.
    const minWeekId: WeekId | undefined = globalOptions.minDate
      ? weekIdFromDate(globalOptions.minDate, globalOptions)
      : undefined;
    const maxWeekId: WeekId | undefined = globalOptions.maxDate
      ? weekIdFromDate(globalOptions.maxDate, globalOptions)
      : undefined;

    // Create selection state — getOrCreateState is needed by generateWeek
    const { selectedIds, listeners, getOrCreateState, stateMap, selectDate, toggleDate, clearSelection, isCommitting, onSelectionCommit } = createSelectionState<T, M>(
      globalOptions.preSelection,
      mode as M,
      { minRange, maxRange, maxSelections },
      globalOptions,
    );

    // Compute required cache size based on the date range, mirroring the monthly composable.
    const preGenerateCount = globalOptions.maxDate
      ? differenceInCalendarWeeks(globalOptions.maxDate, globalOptions.startOn, weekOptions(globalOptions)) + 1
      : 1;
    const cacheSize = Math.max(13, preGenerateCount, count + 10);

    const nextWeekId = makeNextWeekId(globalOptions);
    const prevWeekId = makePrevWeekId(globalOptions);

    const nav = createNavigation<WeekId, Week<T>>(
      startWeekId,
      (id) => generateWeek(id, globalOptions, getOrCreateState),
      false,
      minWeekId,
      maxWeekId,
      nextWeekId,
      prevWeekId,
      cacheSize,
      // Pin weeks that contain a selected day so navigating away doesn't drop the selection.
      (id) => {
        for (const dayId of selectedIds) {
          const year = parseInt(dayId.substring(0, 4));
          const month = parseInt(dayId.substring(5, 7)) - 1;
          const day = parseInt(dayId.substring(8, 10));
          if (weekIdFromDate(new Date(year, month, day), globalOptions) === id) { return false; }
        }
        return true;
      },
      count,
      step,
      // WeekId packs year * 100 + week, so two adjacent weeks across a New Year are 49
      // apart by subtraction. Rank eviction by the real number of weeks between them.
      (a, b) => Math.abs(differenceInCalendarWeeks(startOfWeekForId(a, globalOptions), startOfWeekForId(b, globalOptions), weekOptions(globalOptions))),
    );

    // Pre-generate all weeks up to maxDate
    if (globalOptions.maxDate) {
      const endId = weekIdFromDate(globalOptions.maxDate, globalOptions);
      let id = startWeekId;
      while (id <= endId) {
        nav.ensureCached(id);
        id = nextWeekId(id);
      }
    }

    // Eagerly cache weeks that contain pre-selected dates so selectedDates is
    // accurate even for dates that haven't been navigated to yet.
    for (const date of globalOptions.preSelection) {
      const id = weekIdFromDate(date, globalOptions);
      nav.ensureCached(id);
    }

    // Keep the week owning every selected day cached, so a selection made on a week
    // that was never navigated to still reaches `selectedDates`.
    watch(() => Array.from(selectedIds), (dayIds) => {
      for (const dayId of dayIds) {
        const year = parseInt(dayId.substring(0, 4));
        const month = parseInt(dayId.substring(5, 7)) - 1; // 0-indexed
        const day = parseInt(dayId.substring(8, 10));
        nav.ensureCached(weekIdFromDate(new Date(year, month, day), globalOptions));
      }
    }, { flush: 'sync' });

    const weeks = computed(() => nav.allPeriods.value);

    const days = computed(() => {
      return weeks.value.flatMap(w => w.days);
    });

    // Keep disabled states in sync for already-cached days when reactive options change.
    watchEffect(() => {
      const disabledIds = globalOptions.disabledIds;
      const minDate = globalOptions.minDate;
      const maxDate = globalOptions.maxDate;
      const disabledFn = globalOptions.disabledFn;
      for (const day of days.value) {
        day.state.disabled = isDateDisabled(day.date, disabledIds, minDate, maxDate, disabledFn);
      }
    });

    const selectedDates = computed(() => days.value.filter(d => selectedIds.has(d.id)));

    // Fire onSelect callback when selection changes
    if (onSelect) {
      // A selection handler mutates in several steps; `isCommitting()` holds the callback back
      // until the whole change has landed, and the commit hook then delivers it exactly once.
      watch(selectedDates, (val) => {
        if (isCommitting()) { return; }
        onSelect(val);
      }, { flush: 'sync' });
      onSelectionCommit(() => { onSelect(selectedDates.value); });
    }

    // Bidirectional modelValue sync
    if (modelValue) {
      let syncing = false;

      // External → internal: when modelValue changes, sync internal selection
      watch(modelValue, (newDates) => {
        if (syncing) { return; }
        syncing = true;
        clearSelection();
        for (const date of newDates) {
          selectDate(date);
        }
        syncing = false;
      });

      // Internal → external: when selection changes, write back to modelValue
      watch(selectedDates, (val) => {
        if (syncing) { return; }
        syncing = true;
        modelValue.value = val.map(d => d.date);
        syncing = false;
      }, { flush: 'sync' });
    }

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

    // Keyboard navigation
    const { focusedDayId, moveFocus, focusToday, selectFocused } = createKeyboardNavigation({
      stateMap,
      // Keyboard selection is the keyboard equivalent of a click, so it toggles as a click does.
      selectDate: toggleDate,
      navigateNext: () => nav.next(),
      navigatePrev: () => nav.prev(),
      getVisibleDayIds: () => nav.visiblePeriods.value.flatMap(w => w.days.map(d => d.id)),
    });

    return {
      currentWeek: nav.currentPeriod,
      currentWeekAndYear,
      weeks,
      visibleWeeks: nav.visiblePeriods,
      days,
      selectedDates,
      nextWeek: () => { nav.next(); },
      prevWeek: () => { nav.prev(); },
      nextWeekEnabled: nav.nextEnabled,
      prevWeekEnabled: nav.prevEnabled,
      listeners,
      selectDate,
      toggleDate,
      clearSelection,
      focusedDayId,
      moveFocus,
      focusToday,
      selectFocused,
    };
  };
}

/** First day of the given week-numbering year. */
function startOfYearWeeks(year: number, settings: WeekSettings): Date {
  // setFullYear, because the Date constructor maps years 0-99 onto 1900-1999
  const midYear = new Date(year, 5, 1);
  midYear.setFullYear(year);
  return startOfWeekYear(midYear, weekOptions(settings));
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

  const clamped = clampInt(weekNumber, 1, weeksInYear, 'weekNumber');
  return weekIdFromDate(addWeeks(yearStart, clamped - 1), settings);
}

/** The first day of a week, used only to measure the real distance between two week ids. */
function startOfWeekForId(weekId: WeekId, settings: WeekSettings): Date {
  const yearStart = startOfYearWeeks(yearFromWeekId(weekId), settings);
  return addWeeks(yearStart, weekFromWeekId(weekId) - 1);
}
