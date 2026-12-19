import { computed, getCurrentScope, isReadonly, reactive, watch, watchEffect, Ref } from "vue";
import { CalendarDay, Month, MonthlyCalendarComposable, MonthlyOptions, NormalizedCalendarOptions, MonthId, SelectionMode, SelectionPreset } from "../types";
import { monthIdFromDate, monthIdFromYearMonth, monthFromMonthId, yearFromMonthId, generateMonth } from "../utils/month";
import { createNavigation } from "../core/navigation";
import { createSelectionState } from "../core/selection";
import { createKeyboardNavigation } from "../core/keyboard-navigation";
import { createCalendarDay } from "../core/calendar-day";
import { buildDayAttributes, resolveTabbableDay } from "../core/day-attrs";
import { addMonths, format } from "../utils/date-lib";
import { warnDev } from "../utils/validate";
import { dayAvailability, dayIdFromDate, parseDateInput, toValidDate } from "../utils/date";

export function monthlyCalendar<T>(globalOptions: NormalizedCalendarOptions<T>) {
  return function useMonthlyCalendar<
    M extends SelectionMode | undefined = undefined,
    MV extends Ref<Date[]> = Ref<Date[]>,
  >(opts: MonthlyOptions<M, T, MV> = {}): MonthlyCalendarComposable<T, M> {
    const { fullWeeks = true, fixedWeeks = false, mode, visibleMonths: count = 1, monthsPerStep: step = 1, minRange, maxRange, maxSelections, minSelections, preventDeselect, readonly, allowNonContiguousRanges, presets = [], onReject, onSelect, modelValue } = opts;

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
    // at construction, so a calendar built on a reactive `initialDate`/`minDate`/`maxDate` tracks
    // it instead of leaving navigation stuck at the original bound.
    const startMonthId = (): MonthId => monthIdFromDate(globalOptions.initialDate) as MonthId;

    // Navigation bounds come from minDate/maxDate only. An absent bound means
    // unbounded in that direction, so a calendar built with no options navigates freely.
    // `infinite` is deprecated and has no effect.
    const minMonthId = (): MonthId | undefined => globalOptions.minDate
      ? monthIdFromDate(globalOptions.minDate) as MonthId
      : undefined;
    const maxMonthId = (): MonthId | undefined => globalOptions.maxDate
      ? monthIdFromDate(globalOptions.maxDate) as MonthId
      : undefined;

    const endMonthId = (): MonthId => maxMonthId() ?? startMonthId();

    // The cache is sized for what is on screen, not for the whole range. Sizing it to span
    // `maxDate` is what let `maxDate: 2200` hold 2,089 months and never evict any of them.
    const cacheSize = () => Math.max(13, count + 10);

    // Create selection state — getOrCreateState is needed by generateMonth
    const { selectedIds, select, selectSingle, selectRange, selectMultiple, hoverRange, resetHover, dayHandlers, lastRejection, getOrCreateState, stateMap, selectDate, toggleDate, setSelection, clearSelection, onSelectionCommit, batchStateInserts, pruneStates } = createSelectionState<T, M>(
      globalOptions.preSelection,
      mode,
      { minRange, maxRange, maxSelections, minSelections, preventDeselect, readonly, allowNonContiguousRanges, onReject },
      globalOptions,
    );

    // Day states outlive the periods that introduced them unless something drops them, and
    // nothing did: the registry grew without bound while the period cache stayed capped.
    // `navReady` guards the initial seed, which runs inside createNavigation() before `nav`
    // is assigned; `focusedId` is filled in once keyboard navigation exists further down.
    let navReady = false;
    let focusedId: () => string | null = () => null;

    function liveDayIds(): Set<string> {
      const live = new Set<string>();
      for (const month of nav.allPeriods.value) {
        for (const day of month.days) { live.add(day.id); }
      }
      return live;
    }

    function pruneEvictedStates() {
      if (!navReady) { return; }
      pruneStates(liveDayIds(), focusedId());
    }

    const nav = createNavigation<MonthId, Month<T>>({
      startId: startMonthId(),
      // Batched: generating a month inserts ~42 days, and an unbatched insert re-ran the
      // between-sync over the whole registry once per day.
      generatePeriod: (id) => batchStateInserts(() => generateMonth(id, globalOptions, fullWeeks, getOrCreateState, fixedWeeks)),
      minId: minMonthId,
      maxId: maxMonthId,
      maxCacheSize: cacheSize,
      // Pin months that contain a selected day so navigating away doesn't drop the selection.
      canEvict: (id) => {
        for (const dayId of selectedIds) {
          const year = parseInt(dayId.substring(0, 4));
          const month = parseInt(dayId.substring(5, 7)) - 1; // 0-indexed
          if (monthIdFromYearMonth(year, month) === id) { return false; }
        }
        return true;
      },
      windowSize: count,
      step,
      onCacheShrink: pruneEvictedStates,
    });
    navReady = true;

    // Pre-generate the whole range only when it fits in the cache. A wider range would be
    // evicted as fast as it was built, so it is pure cost: `maxDate: 2200` built 76,104 day
    // objects and blocked for 481 ms inside this call. `infinite` is a deprecated no-op since
    // step 1, so the fit check — not an `infinite` guard — is what bounds this now.
    if (globalOptions.maxDate && endMonthId() - startMonthId() + 1 <= cacheSize()) {
      for (let id = startMonthId(); id <= endMonthId(); id++) {
        nav.ensureCached(id);
      }
    }

    // A initialDate change is a "show me this period" instruction, so the calendar navigates
    // there — the same thing currentMonthAndYear does.
    // Keyed on the date, not on the derived id: an id can change meaning without `initialDate`
    // moving, and re-anchoring then would yank a user who has navigated away back to the start.
    watch(() => globalOptions.initialDate.getTime(), () => { nav.jumpTo(startMonthId()); });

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
    // isPadding padding day — or on a month that was never navigated to — still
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

    // Pure days = days without isPadding padding
    const pureDays = computed(() => {
      return days.value.filter(d => !d.isPadding);
    });

    // Keep disabled states in sync for already-cached days when reactive options change.
    // Iterating days.value also tracks nav cache changes so newly-navigated days are covered.
    watchEffect(() => {
      // Re-classify cached days when a reactive option changes. Reads every rule up front so
      // the effect tracks all of them, not just whichever branch happens to run first.
      const rules = globalOptions.availabilityRules;
      for (const day of days.value) {
        const availability = dayAvailability(day.date, rules);
        day.state.disabled = availability.disabled;
        day.state.unavailable = availability.unavailable;
        day.state.disabledReason = availability.reason;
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

    /** Move the calendar so `date` is in view. Clamped to `minDate`/`maxDate` by `jumpTo`,
     *  so this is not a second, unbounded way past the bounds. */
    function goToDate(date: Date) {
      nav.jumpTo(monthIdFromDate(toValidDate(date, 'goToDate')) as MonthId);
    }

    function goToToday() {
      goToDate(globalOptions.today);
    }

    // Keyboard navigation
    const { focusedDayId, moveFocus, focusToday, selectFocused, onKeydown } = createKeyboardNavigation({
      stateMap,
      rules: () => globalOptions.availabilityRules,
      // Keyboard selection is the keyboard equivalent of a click, so it toggles as a click does.
      selectDate: toggleDate,
      goToDate,
      shiftPeriod: (date, delta) => addMonths(date, delta),
      getVisibleDayIds: () => nav.visiblePeriods.value.flatMap(m => m.days.filter(d => !d.isPadding).map(d => d.id)),
      today: () => globalOptions.today,
      firstDayOfWeek: () => globalOptions.firstDayOfWeek,
      direction: () => globalOptions.direction,
    });

    // The focused day keeps its state even when its month is evicted, so arrowing back to it
    // does not land on a day whose state has been recreated from scratch.
    focusedId = () => focusedDayId.value;

    // Exactly one cell in the grid is tabbable; the rest are reachable only by arrow key.
    const tabbableDayId = computed(() => resolveTabbableDay(
      nav.visiblePeriods.value.flatMap(mo => mo.days), focusedDayId.value));

    function dayAttrs(day: CalendarDay<T>) {
      return buildDayAttributes(day, focusedDayId.value, tabbableDayId.value);
    }

    /** "June 2026", or "June 2026 to August 2026" for a multi-month window. */
    const gridLabel = computed(() => {
      const visible = nav.visiblePeriods.value;
      if (visible.length === 0) { return ''; }
      const label = (mo: Month<T>) => format(new Date(mo.year, mo.month, 1), 'LLLL yyyy', { locale: globalOptions.locale });
      const first = label(visible[0]);
      return visible.length === 1 ? first : `${first} – ${label(visible[visible.length - 1])}`;
    });

    /** Apply a named shortcut. Routed through `setSelection`, so the same validation a
     *  click gets applies: a preset cannot smuggle in a disabled or unavailable date. */
    function applyPreset(preset: SelectionPreset | string) {
      const resolved = typeof preset === 'string' ? presets.find(p => p.label === preset) : preset;
      if (!resolved) { return; }
      setSelection(typeof resolved.value === 'function' ? resolved.value() : resolved.value);
    }

    return {
      currentMonth: nav.currentPeriod,
      currentMonthAndYear,
      months,
      visibleMonths: nav.visiblePeriods,
      // `days` is the month's own days; `gridDays` adds the padding needed to fill the
      // week rows. The old names were the other way round, so the obvious one was the
      // one almost nobody wanted.
      days: pureDays,
      gridDays: days,
      selectedDates,
      nextMonth,
      prevMonth,
      nextMonthEnabled: nav.nextEnabled,
      prevMonthEnabled: nav.prevEnabled,
      // Period-neutral aliases, so one navigation component can drive either composable.
      next: nextMonth,
      prev: prevMonth,
      nextEnabled: nav.nextEnabled,
      prevEnabled: nav.prevEnabled,
      goToDate,
      goToToday,
      firstDayOfWeek: computed(() => globalOptions.firstDayOfWeek),
      dayAttrs,
      mode: mode as M,
      gridLabel,
      presets,
      applyPreset,
      selectSingle,
      selectRange,
      selectMultiple,
      hoverRange,
      resetHover,
      select,
      dayHandlers,
      lastRejection,
      selectDate,
      toggleDate,
      clearSelection,
      focusedDayId,
      moveFocus,
      focusToday,
      selectFocused,
      onKeydown,
    };
  };
}

/** Two date lists denote the same calendar days, in the same order. Compared by day rather
 *  than by instant, so a consumer's own time-of-day is never overwritten with midnight. */
function sameDays(a: Date[], b: Date[]): boolean {
  return a.length === b.length && a.every((date, i) => dayIdFromDate(date) === dayIdFromDate(b[i]));
}
