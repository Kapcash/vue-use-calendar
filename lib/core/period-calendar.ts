import { computed, getCurrentScope, isReadonly, watch, watchEffect, type Ref } from 'vue';
import type { CalendarDay, NormalizedCalendarOptions, SelectionMode, SelectionOptions, SelectionPreset, StateProvider } from '../types';
import { createNavigation } from './navigation';
import { createSelectionState } from './selection';
import { createKeyboardNavigation } from './keyboard-navigation';
import { createCalendarDay, pruneMeta } from './calendar-day';
import { buildDayAttributes, resolveTabbableDay } from './day-attrs';
import { dayAvailability, dayIdFromDate, parseDateInput, toValidDate } from '../utils/date';
import { warnDev } from '../utils/validate';

/** What the monthly and weekly views differ on. Everything else is shared, and lives here. */
export interface PeriodCalendarConfig<TId extends number, TPeriod extends { days: CalendarDay<T>[] }, T> {
  /** The public composable's name, for warnings. */
  name: string;
  options: NormalizedCalendarOptions<T>;
  selection: SelectionOptions<T> & { mode?: SelectionMode; modelValue?: unknown };
  /** The id of the period containing `date`, under the current options. */
  periodIdOf: (date: Date) => TId;
  generatePeriod: (id: TId, stateProvider: StateProvider) => TPeriod;
  nextId?: (id: TId) => TId;
  prevId?: (id: TId) => TId;
  distance?: (a: TId, b: TId) => number;
  /** Shift a date by whole periods, for PageUp/PageDown. */
  shiftPeriod: (date: Date, delta: number) => Date;
  windowSize: number;
  step: number;
}

/**
 * The machinery shared by `useMonthlyCalendar` and `useWeeklyCalendar`: navigation and its
 * bounds, selection, state pruning, availability sync, `selectedDates`, `onSelect`, the
 * `modelValue` binding, keyboard navigation and the grid's accessibility attributes.
 *
 * The composables keep only what is genuinely period-specific — id arithmetic, the
 * current-period accessors, grid-shape watchers and `gridLabel`.
 */
export function createPeriodCalendar<TId extends number, TPeriod extends { days: CalendarDay<T>[] }, T>(
  config: PeriodCalendarConfig<TId, TPeriod, T>,
) {
  const { name, options, periodIdOf, shiftPeriod, windowSize } = config;
  const { mode, minRange, maxRange, maxSelections, minSelections, preventDeselect, readonly, allowNonContiguousRanges, presets = [], onReject, onSelect, modelValue } = config.selection;

  // Every effect below is owned by the ambient scope, which is what stops them. With no
  // scope — module scope, a plain store singleton, an async callback — nothing can, and the
  // composable exposes no stop() by design. Say so at construction rather than leaking quietly.
  if (!getCurrentScope()) {
    warnDev(
      `${name}() was called with no active effect scope, so the effects it creates can never `
      + 'be stopped. Call it inside setup(), or wrap it in effectScope().',
    );
  }

  const selection = createSelectionState<T>(options, {
    mode,
    minRange,
    maxRange,
    maxSelections,
    minSelections,
    preventDeselect,
    readonly,
    allowNonContiguousRanges,
    onReject,
  });
  const { selectedIds, getOrCreateState, stateMap, toggleDate, setSelection, onSelectionCommit, batchStateInserts, pruneStates } = selection;

  // Getters over the normalized options rather than values captured at construction, so a
  // reactive `initialDate`/`minDate`/`maxDate` is tracked instead of frozen. An absent bound
  // means unbounded in that direction.
  const startId = (): TId => periodIdOf(options.initialDate);
  const minId = (): TId | undefined => options.minDate ? periodIdOf(options.minDate) : undefined;
  const maxId = (): TId | undefined => options.maxDate ? periodIdOf(options.maxDate) : undefined;

  // Sized for what is on screen, not for the whole range: sizing it to span `maxDate` let
  // `maxDate: 2200` hold 2,089 months and never evict any of them.
  const cacheSize = () => Math.max(13, windowSize + 10);

  // The periods holding a selected day: pinned in the cache, and kept cached, so a selection
  // made on a padding day — or on a period never navigated to — still reaches `selectedDates`.
  const selectedPeriodIds = computed(() => new Set(Array.from(selectedIds, id => periodIdOf(parseDateInput(id)))));

  // Day states outlive the periods that introduced them unless something drops them.
  // `navReady` guards the initial seed, which runs inside createNavigation() before `nav` is
  // assigned; `focusedId` is filled in once keyboard navigation exists further down.
  let navReady = false;
  let focusedId: () => string | null = () => null;

  function pruneEvictedStates() {
    if (!navReady) { return; }
    const live = new Set<string>();
    for (const period of nav.allPeriods.value) {
      for (const day of period.days) { live.add(day.id); }
    }
    pruneStates(live, focusedId());
    pruneMeta(options, id => stateMap.has(id));
  }

  const nav = createNavigation<TId, TPeriod>({
    startId: startId(),
    // Batched: generating a period inserts its days one at a time, and an unbatched insert
    // re-ran the between-sync over the whole registry once per day.
    generatePeriod: (id) => batchStateInserts(() => config.generatePeriod(id, getOrCreateState)),
    minId,
    maxId,
    nextId: config.nextId,
    prevId: config.prevId,
    maxCacheSize: cacheSize,
    canEvict: (id) => !selectedPeriodIds.value.has(id),
    windowSize,
    step: config.step,
    distance: config.distance,
    onCacheShrink: pruneEvictedStates,
  });
  navReady = true;

  // Pre-generate the whole range only when it fits in the cache. A wider range would be
  // evicted as fast as it was built: `maxDate: 2200` built 76,104 day objects in this call.
  const upper = maxId();
  if (upper !== undefined) {
    const next = config.nextId ?? ((id: TId) => (id + 1) as TId);
    const ids: TId[] = [];
    for (let id = startId(); id <= upper && ids.length <= cacheSize(); id = next(id)) { ids.push(id); }
    if (ids.length <= cacheSize()) { ids.forEach(id => nav.ensureCached(id)); }
  }

  // `immediate` covers the pre-selection, which is already in `selectedIds` at this point.
  watch(selectedPeriodIds, (ids) => { ids.forEach(id => nav.ensureCached(id)); }, { flush: 'sync', immediate: true });

  // An initialDate change is a "show me this period" instruction. Keyed on the date, not on
  // the derived id: an id can change meaning without `initialDate` moving, and re-anchoring
  // then would yank a user who has navigated away back to the start.
  watch(() => options.initialDate.getTime(), () => { nav.jumpTo(startId()); });

  /** Every cached day, padding included. */
  const gridDays = computed(() => nav.allPeriods.value.flatMap(p => p.days));
  /** Every cached day that belongs to its own period. */
  const days = computed(() => gridDays.value.filter(d => !d.isPadding));

  // Re-classify cached days when a reactive option changes. Iterating `gridDays` also tracks
  // the cache, so newly generated days are covered.
  watchEffect(() => {
    const rules = options.availabilityRules;
    for (const day of gridDays.value) {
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
      cached.get(id) ?? createCalendarDay<T>(parseDateInput(id), options, { stateProvider: getOrCreateState }));
  });

  // Bidirectional modelValue sync. The option type rejects a getter-only computed, but a
  // consumer who is not type-checked would otherwise only find out at the first write.
  const model = modelValue as Ref<Date[]> | undefined;
  if (model && isReadonly(model)) {
    warnDev(
      'modelValue must be writable, but a read-only computed was passed. Two-way binding is '
      + 'disabled for it: pass a ref(), or computed({ get, set }).',
    );
  } else if (model) {
    // Only write when the days actually differ, so navigation — which invalidates
    // `selectedDates` without changing the selection — never round-trips the parent's value.
    function writeBack(target: Ref<Date[]>) {
      const next = selectedDates.value.map(d => d.date);
      if (!sameDays(next, target.value)) { target.value = next; }
    }

    // Seed at construction: a ref that holds dates wins over `preSelection`; an empty one
    // means "nothing chosen yet", defers to `preSelection` and is handed it.
    if (model.value.length > 0) { setSelection(model.value); }
    writeBack(model);

    // External → internal. `deep`, so a `push` into the array is honoured. `setSelection`
    // applies the whole value in one commit; `writeBack` converges when it was not honoured
    // in full.
    watch(model, (dates) => { setSelection(dates); writeBack(model); }, { deep: true });
    // Internal → external, on committed selection changes only.
    onSelectionCommit(() => writeBack(model));
  }

  // Subscribed after the modelValue seed, which is not a selection change. Every mutation goes
  // through a commit, so navigation, which only replaces day objects, never reaches it.
  if (onSelect) {
    onSelectionCommit(() => { onSelect(selectedDates.value); });
  }

  /** Move the calendar so `date` is in view. Clamped to the bounds by `jumpTo`, so this is
   *  not a second, unbounded way past them. */
  function goToDate(date: Date) {
    nav.jumpTo(periodIdOf(toValidDate(date, 'goToDate')));
  }

  function goToToday() {
    goToDate(options.today);
  }

  const visibleGridDays = () => nav.visiblePeriods.value.flatMap(p => p.days);

  const keyboard = createKeyboardNavigation({
    stateMap,
    rules: () => options.availabilityRules,
    // Keyboard selection is the keyboard equivalent of a click, so it toggles as a click does.
    selectDate: toggleDate,
    goToDate,
    shiftPeriod,
    getVisibleDayIds: () => visibleGridDays().filter(d => !d.isPadding).map(d => d.id),
    today: () => options.today,
    firstDayOfWeek: () => options.firstDayOfWeek,
    direction: () => options.direction,
  });

  // The focused day keeps its state even when its period is evicted, so arrowing back to it
  // does not land on a day whose state has been recreated from scratch.
  focusedId = () => keyboard.focusedDayId.value;

  // Exactly one cell in the grid is tabbable; the rest are reachable only by arrow key.
  const tabbableDayId = computed(() => resolveTabbableDay(visibleGridDays(), keyboard.focusedDayId.value));

  function dayAttrs(day: CalendarDay<T>) {
    return buildDayAttributes(day, keyboard.focusedDayId.value, tabbableDayId.value);
  }

  /** Apply a named shortcut. Routed through `setSelection`, so the same validation a click
   *  gets applies: a preset cannot smuggle in a disabled or unavailable date. */
  function applyPreset(preset: SelectionPreset | string) {
    const resolved = typeof preset === 'string' ? presets.find(p => p.label === preset) : preset;
    if (!resolved) { return; }
    setSelection(typeof resolved.value === 'function' ? resolved.value() : resolved.value);
  }

  return {
    nav,
    gridDays,
    days,
    /** The part of the return value both composables share verbatim. */
    shared: {
      selectedDates,
      // `nav.next`/`nav.prev` take no arguments, so `@click="next"` is safe to bind directly.
      next: nav.next,
      prev: nav.prev,
      nextEnabled: nav.nextEnabled,
      prevEnabled: nav.prevEnabled,
      goToDate,
      goToToday,
      firstDayOfWeek: computed(() => options.firstDayOfWeek),
      dayAttrs,
      mode,
      presets,
      applyPreset,
      selectSingle: selection.selectSingle,
      selectRange: selection.selectRange,
      selectMultiple: selection.selectMultiple,
      hoverRange: selection.hoverRange,
      resetHover: selection.resetHover,
      select: selection.select,
      dayHandlers: selection.dayHandlers,
      lastRejection: selection.lastRejection,
      selectDate: selection.selectDate,
      toggleDate,
      clearSelection: selection.clearSelection,
      focusedDayId: keyboard.focusedDayId,
      moveFocus: keyboard.moveFocus,
      focusToday: keyboard.focusToday,
      selectFocused: keyboard.selectFocused,
      onKeydown: keyboard.onKeydown,
    },
  };
}

/** Two date lists denote the same calendar days, in the same order. Compared by day rather
 *  than by instant, so a consumer's own time-of-day is never overwritten with midnight. */
function sameDays(a: Date[], b: Date[]): boolean {
  return a.length === b.length && a.every((date, i) => dayIdFromDate(date) === dayIdFromDate(b[i]));
}
