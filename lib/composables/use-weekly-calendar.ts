import { computed, getCurrentScope, isReadonly, reactive, watch, watchEffect, Ref } from "vue";
import { CalendarDay, Week, WeeklyCalendarComposable, WeeklyOptions, NormalizedCalendarOptions, WeekId, SelectionMode, WeekSettings, SelectionPreset } from "../types";
import { createNavigation } from "../core/navigation";
import { createSelectionState } from "../core/selection";
import { createKeyboardNavigation } from "../core/keyboard-navigation";
import { createCalendarDay } from "../core/calendar-day";
import { buildDayAttributes, resolveTabbableDay } from "../core/day-attrs";
import { addWeeks, differenceInCalendarWeeks, format, startOfWeekYear } from "../utils/date-lib";
import { weekIdFromDate, weekFromWeekId, yearFromWeekId, generateWeek, makeNextWeekId, makePrevWeekId, weekOptions } from "../utils/week";
import { dayIdFromDate, dayAvailability, parseDateInput, toValidDate } from "../utils/date";
import { clampInt, warnDev } from "../utils/validate";

export function weeklyCalendar<T>(globalOptions: NormalizedCalendarOptions<T>) {
  return function useWeeklyCalendar<
    M extends SelectionMode | undefined = undefined,
    MV extends Ref<Date[]> = Ref<Date[]>,
  >(opts?: WeeklyOptions<M, T, MV>): WeeklyCalendarComposable<T, M> {
    const { mode, visibleWeeks: count = 1, weeksPerStep: step = 1, minRange, maxRange, maxSelections, minSelections, preventDeselect, readonly, allowNonContiguousRanges, presets = [], onReject, onSelect, modelValue } = opts ?? {};

    // Every effect below is owned by the ambient scope, which is what stops them. With no
    // scope — module scope, a plain store singleton, an async callback — nothing can, and the
    // composable exposes no stop() by design. Say so at construction rather than leaking quietly.
    if (!getCurrentScope()) {
      warnDev(
        'useWeeklyCalendar() was called with no active effect scope, so the effects it creates can never '
        + 'be stopped. Call it inside setup(), or wrap it in effectScope().',
      );
    }

    // Getters rather than values captured at construction, so a reactive
    // `initialDate`/`minDate`/`maxDate` — or a `firstDayOfWeek` that changes the week ids
    // themselves — is tracked rather than frozen.
    const startWeekId = (): WeekId => weekIdFromDate(globalOptions.initialDate, globalOptions);

    // Navigation bounds come from minDate/maxDate only. An absent bound means
    // unbounded in that direction, so a calendar built with no options navigates freely.
    // `infinite` is deprecated and has no effect.
    const minWeekId = (): WeekId | undefined => globalOptions.minDate
      ? weekIdFromDate(globalOptions.minDate, globalOptions)
      : undefined;
    const maxWeekId = (): WeekId | undefined => globalOptions.maxDate
      ? weekIdFromDate(globalOptions.maxDate, globalOptions)
      : undefined;

    // Create selection state — getOrCreateState is needed by generateWeek
    const { selectedIds, select, selectSingle, selectRange, selectMultiple, hoverRange, resetHover, dayHandlers, lastRejection, getOrCreateState, stateMap, selectDate, toggleDate, setSelection, clearSelection, onSelectionCommit, batchStateInserts, pruneStates } = createSelectionState<T, M>(
      globalOptions.preSelection,
      mode as M,
      { minRange, maxRange, maxSelections, minSelections, preventDeselect, readonly, allowNonContiguousRanges, onReject },
      globalOptions,
    );

    // Sized for what is on screen, mirroring the monthly composable. Sizing it to span
    // `maxDate` meant a far bound disabled eviction entirely and the cache grew without end.
    const cacheSize = () => Math.max(13, count + 10);

    const nextWeekId = makeNextWeekId(globalOptions);
    const prevWeekId = makePrevWeekId(globalOptions);

    // See the monthly composable: nothing dropped day states when their period was evicted.
    let navReady = false;
    let focusedId: () => string | null = () => null;

    function liveDayIds(): Set<string> {
      const live = new Set<string>();
      for (const week of nav.allPeriods.value) {
        for (const day of week.days) { live.add(day.id); }
      }
      return live;
    }

    function pruneEvictedStates() {
      if (!navReady) { return; }
      pruneStates(liveDayIds(), focusedId());
    }

    const nav = createNavigation<WeekId, Week<T>>(
      startWeekId(),
      // Batched, so one generated week costs one between-sync rather than seven.
      (id) => batchStateInserts(() => generateWeek(id, globalOptions, getOrCreateState)),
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
      pruneEvictedStates,
    );
    navReady = true;

    // Pre-generate the range only when it fits in the cache — past that it would be evicted
    // as fast as it was built. Matches the monthly composable's rule.
    if (globalOptions.maxDate) {
      const endId = weekIdFromDate(globalOptions.maxDate, globalOptions);
      const span = differenceInCalendarWeeks(globalOptions.maxDate, globalOptions.initialDate, weekOptions(globalOptions)) + 1;
      if (span <= cacheSize()) {
        let id = startWeekId();
        while (id <= endId) {
          nav.ensureCached(id);
          id = nextWeekId(id);
        }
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

    // A initialDate change is a "show me this period" instruction, so the calendar navigates there.
    // Keyed on the date, not on the derived id: a WeekId is re-encoded whenever the week
    // start changes, and re-anchoring then would yank a user who has navigated away back to
    // the start.
    watch(() => globalOptions.initialDate.getTime(), () => { nav.jumpTo(startWeekId()); });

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

    /** Move the calendar so `date` is in view. Clamped to the configured bounds. */
    function goToDate(date: Date) {
      nav.jumpTo(weekIdFromDate(toValidDate(date, 'goToDate'), globalOptions));
    }

    function goToToday() {
      goToDate(globalOptions.today);
    }

    const weeks = computed(() => nav.allPeriods.value);

    const days = computed(() => {
      return weeks.value.flatMap(w => w.days);
    });

    // Keep disabled states in sync for already-cached days when reactive options change.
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
      for (const day of days.value) {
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
    const { focusedDayId, moveFocus, focusToday, selectFocused, onKeydown } = createKeyboardNavigation({
      stateMap,
      rules: () => globalOptions.availabilityRules,
      // Keyboard selection is the keyboard equivalent of a click, so it toggles as a click does.
      selectDate: toggleDate,
      goToDate,
      shiftPeriod: (date, delta) => addWeeks(date, delta),
      getVisibleDayIds: () => nav.visiblePeriods.value.flatMap(w => w.days.map(d => d.id)),
      today: () => globalOptions.today,
      firstDayOfWeek: () => globalOptions.firstDayOfWeek,
      direction: () => globalOptions.direction,
    });

    // The focused day keeps its state even when its week is evicted.
    focusedId = () => focusedDayId.value;

    const tabbableDayId = computed(() => resolveTabbableDay(
      nav.visiblePeriods.value.flatMap(wk => wk.days), focusedDayId.value));

    function dayAttrs(day: CalendarDay<T>) {
      return buildDayAttributes(day, focusedDayId.value, tabbableDayId.value);
    }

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

    /** Apply a named shortcut. Routed through `setSelection`, so the same validation a
     *  click gets applies: a preset cannot smuggle in a disabled or unavailable date. */
    function applyPreset(preset: SelectionPreset | string) {
      const resolved = typeof preset === 'string' ? presets.find(p => p.label === preset) : preset;
      if (!resolved) { return; }
      setSelection(typeof resolved.value === 'function' ? resolved.value() : resolved.value);
    }

    return {
      currentWeek: nav.currentPeriod,
      currentWeekAndYear,
      weeks,
      visibleWeeks: nav.visiblePeriods,
      days,
      // A week never needs padding, so the grid and the period hold the same days.
      // It exists so one component can render either composable.
      gridDays: days,
      selectedDates,
      nextWeek: () => { nav.next(); },
      prevWeek: () => { nav.prev(); },
      nextWeekEnabled: nav.nextEnabled,
      prevWeekEnabled: nav.prevEnabled,
      // Period-neutral aliases, matching the monthly composable.
      next: () => { nav.next(); },
      prev: () => { nav.prev(); },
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

/** Two date lists denote the same calendar days, in the same order. Compared by day rather
 *  than by instant, so a consumer's own time-of-day is never overwritten with midnight. */
function sameDays(a: Date[], b: Date[]): boolean {
  return a.length === b.length && a.every((date, i) => dayIdFromDate(date) === dayIdFromDate(b[i]));
}
