import { computed, reactive, watch, watchEffect } from "vue";
import { Month, MonthlyCalendarComposable, MonthlyOptions, NormalizedCalendarOptions, MonthId, SelectionMode } from "../types";
import { monthIdFromDate, monthIdFromYearMonth, monthFromMonthId, yearFromMonthId, generateMonth } from "../utils/month";
import { createNavigation } from "../core/navigation";
import { createSelectionState } from "../core/selection";
import { createKeyboardNavigation } from "../core/keyboard-navigation";
import { isDateDisabled } from "../utils/date";

export function monthlyCalendar<T>(globalOptions: NormalizedCalendarOptions<T>) {
  return function useMonthlyCalendar<M extends SelectionMode | undefined = undefined>(opts: MonthlyOptions<M, T> = {}): MonthlyCalendarComposable<T, M> {
    const { fullWeeks = true, mode, count = 1, step = 1, minRange, maxRange, maxSelections, onSelect, modelValue } = opts;

    const startMonthId: MonthId = monthIdFromDate(globalOptions.startOn);

    // Navigation bounds come from minDate/maxDate only. An absent bound means
    // unbounded in that direction, so a calendar built with no options navigates freely.
    // `infinite` is deprecated and has no effect.
    const minMonthId: MonthId | undefined = globalOptions.minDate
      ? monthIdFromDate(globalOptions.minDate) as MonthId
      : undefined;
    const maxMonthId: MonthId | undefined = globalOptions.maxDate
      ? monthIdFromDate(globalOptions.maxDate) as MonthId
      : undefined;

    // Compute required cache size based on the date range
    const endMonthId = globalOptions.maxDate
      ? monthIdFromDate(globalOptions.maxDate) as MonthId
      : startMonthId;
    const preGenerateCount = endMonthId - startMonthId + 1;
    const cacheSize = Math.max(13, preGenerateCount, count + 10);

    // Create selection state — getOrCreateState is needed by generateMonth
    const { selectedIds, listeners, getOrCreateState, stateMap, selectDate, toggleDate, clearSelection, isCommitting, onSelectionCommit } = createSelectionState<T, M>(
      globalOptions.preSelection,
      mode,
      { minRange, maxRange, maxSelections },
      globalOptions,
    );

    const nav = createNavigation<MonthId, Month<T>>(
      startMonthId,
      (id) => generateMonth(id, globalOptions, fullWeeks, getOrCreateState),
      false,
      minMonthId,
      maxMonthId,
      undefined,
      undefined,
      cacheSize,
      // Pin months that contain a selected day so navigating away doesn't drop the selection.
      (id) => {
        for (const dayId of selectedIds) {
          const year = parseInt(dayId.substring(0, 4));
          const month = parseInt(dayId.substring(5, 7)) - 1; // 0-indexed
          if (monthIdFromYearMonth(year, month) === id) { return false; }
        }
        return true;
      },
      count,
      step,
    );

    // Pre-generate all months from startOn to maxDate when maxDate is set
    if (globalOptions.maxDate) {
      for (let id = startMonthId; id <= endMonthId; id++) {
        nav.ensureCached(id);
      }
    }

    // Eagerly cache months that contain pre-selected dates so selectedDates is
    // accurate even for dates that haven't been navigated to yet.
    for (const date of globalOptions.preSelection) {
      const id = monthIdFromDate(date) as MonthId;
      nav.ensureCached(id);
    }

    // Keep the month owning every selected day cached, so a selection made on an
    // otherMonth padding day — or on a month that was never navigated to — still
    // reaches `selectedDates`.
    watch(() => Array.from(selectedIds), (dayIds) => {
      for (const dayId of dayIds) {
        const year = parseInt(dayId.substring(0, 4));
        const month = parseInt(dayId.substring(5, 7)) - 1; // 0-indexed
        nav.ensureCached(monthIdFromYearMonth(year, month) as MonthId);
      }
    }, { flush: 'sync' });

    // Flat list of all days across all cached months
    const days = computed(() => {
      return nav.allPeriods.value.flatMap(m => m.days);
    });

    // Pure days = days without otherMonth padding
    const pureDays = computed(() => {
      return days.value.filter(d => !d.otherMonth);
    });

    // Keep disabled states in sync for already-cached days when reactive options change.
    // Iterating days.value also tracks nav cache changes so newly-navigated days are covered.
    watchEffect(() => {
      const disabledIds = globalOptions.disabledIds;
      const minDate = globalOptions.minDate;
      const maxDate = globalOptions.maxDate;
      const disabledFn = globalOptions.disabledFn;
      for (const day of days.value) {
        day.state.disabled = isDateDisabled(day.date, disabledIds, minDate, maxDate, disabledFn);
      }
    });

    const selectedDates = computed(() => pureDays.value.filter(d => selectedIds.has(d.id)));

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

    // Reactive currentMonthAndYear backed by nav — getter/setter removes watch loops.
    const currentMonthAndYear = reactive({
      get month() { return monthFromMonthId(nav.currentPeriodId.value); },
      set month(value: number) {
        const clamped = Math.min(11, Math.max(0, value));
        const newId = monthIdFromYearMonth(currentMonthAndYear.year, clamped) as MonthId;
        if (newId !== nav.currentPeriodId.value) { nav.jumpTo(newId); }
      },
      get year() { return yearFromMonthId(nav.currentPeriodId.value); },
      set year(value: number) {
        const newId = monthIdFromYearMonth(value, currentMonthAndYear.month) as MonthId;
        if (newId !== nav.currentPeriodId.value) { nav.jumpTo(newId); }
      },
    });

    // Sorted list of all cached months
    const months = computed(() => nav.allPeriods.value);

    function nextMonth() {
      nav.next();
    }

    function prevMonth() {
      nav.prev();
    }

    // Keyboard navigation
    const { focusedDayId, moveFocus, focusToday, selectFocused } = createKeyboardNavigation({
      stateMap,
      // Keyboard selection is the keyboard equivalent of a click, so it toggles as a click does.
      selectDate: toggleDate,
      navigateNext: () => nav.next(),
      navigatePrev: () => nav.prev(),
      getVisibleDayIds: () => nav.visiblePeriods.value.flatMap(m => m.days.filter(d => !d.otherMonth).map(d => d.id)),
    });

    return {
      currentMonth: nav.currentPeriod,
      currentMonthAndYear,
      months,
      visibleMonths: nav.visiblePeriods,
      days,
      pureDays,
      selectedDates,
      nextMonth,
      prevMonth,
      nextMonthEnabled: nav.nextEnabled,
      prevMonthEnabled: nav.prevEnabled,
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

