import { computed, getCurrentScope, isReadonly, reactive, watch, watchEffect, Ref } from "vue";
import { CalendarDay, Month, MonthlyCalendarComposable, MonthlyOptions, NormalizedCalendarOptions, MonthId, SelectionMode } from "../types";
import { monthIdFromDate, monthIdFromYearMonth, monthFromMonthId, yearFromMonthId, generateMonth } from "../utils/month";
import { createNavigation } from "../core/navigation";
import { createSelectionState } from "../core/selection";
import { createKeyboardNavigation } from "../core/keyboard-navigation";
import { createCalendarDay } from "../core/calendar-day";
import { warnDev } from "../utils/validate";
import { dayIdFromDate, parseDateInput } from "../utils/date";
import { isDateDisabled } from "../utils/date";

export function monthlyCalendar<T>(globalOptions: NormalizedCalendarOptions<T>) {
  return function useMonthlyCalendar<
    M extends SelectionMode | undefined = undefined,
    MV extends Ref<Date[]> = Ref<Date[]>,
  >(opts: MonthlyOptions<M, T, MV> = {}): MonthlyCalendarComposable<T, M> {
    const { fullWeeks = true, mode, count = 1, step = 1, minRange, maxRange, maxSelections, onSelect, modelValue } = opts;

    // Every effect below is owned by the ambient scope, which is what stops them. With no
    // scope — module scope, a plain store singleton, an async callback — nothing can, and the
    // composable exposes no stop() by design. Say so at construction rather than leaking quietly.
    if (!getCurrentScope()) {
      warnDev(
        'useMonthlyCalendar() was called with no active effect scope, so the effects it creates can never '
        + 'be stopped. Call it inside setup(), or wrap it in effectScope().',
      );
    }

    // Every one of these is a getter over the normalized options rather than a value captured
    // at construction, so a calendar built on a reactive `startOn`/`minDate`/`maxDate` tracks
    // it instead of leaving navigation stuck at the original bound.
    const startMonthId = (): MonthId => monthIdFromDate(globalOptions.startOn) as MonthId;

    // Navigation bounds come from minDate/maxDate only. An absent bound means
    // unbounded in that direction, so a calendar built with no options navigates freely.
    // `infinite` is deprecated and has no effect.
    const minMonthId = (): MonthId | undefined => globalOptions.minDate
      ? monthIdFromDate(globalOptions.minDate) as MonthId
      : undefined;
    const maxMonthId = (): MonthId | undefined => globalOptions.maxDate
      ? monthIdFromDate(globalOptions.maxDate) as MonthId
      : undefined;

    // Required cache size, based on the date range
    const endMonthId = (): MonthId => maxMonthId() ?? startMonthId();
    const cacheSize = () => Math.max(13, endMonthId() - startMonthId() + 1, count + 10);

    // Create selection state — getOrCreateState is needed by generateMonth
    const { selectedIds, listeners, getOrCreateState, stateMap, selectDate, toggleDate, setSelection, clearSelection, onSelectionCommit } = createSelectionState<T, M>(
      globalOptions.preSelection,
      mode,
      { minRange, maxRange, maxSelections },
      globalOptions,
    );

    const nav = createNavigation<MonthId, Month<T>>(
      startMonthId(),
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
      for (let id = startMonthId(); id <= endMonthId(); id++) {
        nav.ensureCached(id);
      }
    }

    // A startOn change is a "show me this period" instruction, so the calendar navigates
    // there — the same thing currentMonthAndYear does.
    // Keyed on the date, not on the derived id: an id can change meaning without `startOn`
    // moving, and re-anchoring then would yank a user who has navigated away back to the start.
    watch(() => globalOptions.startOn.getTime(), () => { nav.jumpTo(startMonthId()); });

    // Every cached month was laid out under the old week start, so keeping them beside
    // newly generated ones renders two different grids in one list. Month ids themselves do
    // not depend on it, so re-anchoring is unnecessary. Selection survives: it lives in
    // `selectedIds` and in the shared state map, neither of which is the period cache.
    watch(() => globalOptions.firstDayOfWeek, () => { nav.resetCache(); });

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

    // Derived from `selectedIds`, not from whatever happens to be cached. A selection whose
    // period has been evicted is still a selection, and writing a truncated list back over the
    // consumer's ref is data loss. Sorted by id, which for "YYYY-MM-DD" is chronological.
    const selectedDates = computed<CalendarDay<T>[]>(() => {
      const cached = new Map<string, CalendarDay<T>>();
      for (const day of pureDays.value) {
        if (selectedIds.has(day.id) && !cached.has(day.id)) { cached.set(day.id, day); }
      }
      return Array.from(selectedIds).sort().map(id =>
        cached.get(id) ?? createCalendarDay<T>(parseDateInput(id), globalOptions, undefined, getOrCreateState));
    });

    // Shared by the two blocks below: true while an external modelValue is being applied,
    // and `initialSeed` marks the construction-time application of it.
    let applyingExternal = false;
    let initialSeed = false;

    // Fire onSelect whenever the selection actually changes — every mutation goes through a
    // commit, so navigation, which only replaces day objects, no longer reaches the consumer.
    if (onSelect) {
      onSelectionCommit(() => {
        // Seeding from modelValue at construction is not a selection change.
        if (initialSeed) { return; }
        onSelect(selectedDates.value);
      });
    }

    // Bidirectional modelValue sync. The option type rejects a getter-only computed, but a
    // consumer who is not type-checked would otherwise only find out at the first write, as a
    // Vue warning about a readonly computed with no hint of where it came from.
    const model = modelValue as Ref<Date[]> | undefined;
    if (model && isReadonly(model)) {
      warnDev(
        'modelValue must be writable, but a read-only computed was passed. Two-way binding is '
        + 'disabled for it: pass a ref(), or computed({ get, set }).',
      );
    }

    if (model && !isReadonly(model)) {
      // The immediate run is the only one allowed to defer to `preSelection`.
      let seeded = false;

      // Only write when the days actually differ. Navigation invalidates `selectedDates`
      // without changing the selection, and rewriting the ref for that is what sent the
      // parent's value on a round-trip through the inbound watcher.
      const writeBack = () => {
        const next = selectedDates.value.map(d => d.date);
        if (sameDays(next, model.value)) { return; }
        model.value = next;
      };

      // External → internal. `immediate`, so a ref that already holds dates seeds the
      // calendar; `deep`, so a `push` into the array is honoured rather than silently
      // ignored. An empty ref at construction means "nothing chosen yet" and defers to
      // `preSelection`. `setSelection` applies the whole value in one commit, so the
      // consumer never observes the empty state between the clear and the adds.
      watch(model, (newDates) => {
        if (applyingExternal) { return; }
        if (newDates.length === 0 && selectedIds.size > 0 && !seeded) {
          // preSelection wins over an empty ref, and the parent is handed what it seeded.
          seeded = true;
          writeBack();
          return;
        }
        initialSeed = !seeded;
        seeded = true;
        applyingExternal = true;
        try {
          setSelection(newDates);
        } finally {
          applyingExternal = false;
          initialSeed = false;
        }
        // Converge when the incoming value could not be honoured in full.
        writeBack();
      }, { immediate: true, deep: true });

      // Internal → external, on committed selection changes only.
      onSelectionCommit(() => { if (!applyingExternal) { writeBack(); } });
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

/** Two date lists denote the same calendar days, in the same order. Compared by day rather
 *  than by instant, so a consumer's own time-of-day is never overwritten with midnight. */
function sameDays(a: Date[], b: Date[]): boolean {
  return a.length === b.length && a.every((date, i) => dayIdFromDate(date) === dayIdFromDate(b[i]));
}
