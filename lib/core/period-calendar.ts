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

/** Everything `useMonthlyCalendar` and `useWeeklyCalendar` share: navigation, selection, keyboard, `modelValue`, `dayAttrs`. */
export function createPeriodCalendar<TId extends number, TPeriod extends { days: CalendarDay<T>[] }, T>(
  config: PeriodCalendarConfig<TId, TPeriod, T>,
) {
  const { name, options, periodIdOf, shiftPeriod, windowSize } = config;
  const { mode, minRange, maxRange, maxSelections, minSelections, preventDeselect, readonly, allowNonContiguousRanges, presets = [], onReject, onSelect, modelValue } = config.selection;

  // The ambient scope is the only thing that can stop the effects below; there is no stop().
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

  // Getters, not captured values, so a reactive `initialDate`/`minDate`/`maxDate` is tracked.
  const startId = (): TId => periodIdOf(options.initialDate);
  const minId = (): TId | undefined => options.minDate ? periodIdOf(options.minDate) : undefined;
  const maxId = (): TId | undefined => options.maxDate ? periodIdOf(options.maxDate) : undefined;

  // Sized for what is on screen, not the whole range: a far `maxDate` would otherwise never evict.
  const cacheSize = () => Math.max(13, windowSize + 10);

  // Periods holding a selected day stay cached, so a selection on a padding day still reaches `selectedDates`.
  const selectedPeriodIds = computed(() => new Set(Array.from(selectedIds, id => periodIdOf(parseDateInput(id)))));

  // `navReady` guards the seed, which runs inside createNavigation() before `nav` is assigned.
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
    // Batched, or each day insert would re-run the range sync over the whole registry.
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

  // Pre-generate the range only when it fits in the cache; a wider one would be evicted as it is built.
  const upper = maxId();
  if (upper !== undefined) {
    const next = config.nextId ?? ((id: TId) => (id + 1) as TId);
    const ids: TId[] = [];
    for (let id = startId(); id <= upper && ids.length <= cacheSize(); id = next(id)) { ids.push(id); }
    if (ids.length <= cacheSize()) { ids.forEach(id => nav.ensureCached(id)); }
  }

  // `immediate` covers the pre-selection, which is already in `selectedIds` at this point.
  watch(selectedPeriodIds, (ids) => { ids.forEach(id => nav.ensureCached(id)); }, { flush: 'sync', immediate: true });

  // Only an explicit `initialDate` moves the view: a reactive `minDate` or `today` it defaults to must not.
  // Keyed on the date, not the derived id, so an id that changes meaning does not yank the user back.
  watch(() => options.explicitInitialDate?.getTime(), (time) => {
    if (time !== undefined) { nav.jumpTo(startId()); }
  });

  // A bound that moves past the view pulls the view back inside; `jumpTo` clamps.
  watch([minId, maxId], () => { nav.jumpTo(nav.currentPeriodId.value); });

  /** Every cached day, padding included. */
  const gridDays = computed(() => nav.allPeriods.value.flatMap(p => p.days));
  /** Every cached day that belongs to its own period. */
  const days = computed(() => gridDays.value.filter(d => !d.isPadding));

  // Iterating `gridDays` also tracks the cache, so newly generated days are re-classified too.
  watchEffect(() => {
    const rules = options.availabilityRules;
    for (const day of gridDays.value) {
      const state = stateMap.get(day.id);
      if (!state) { continue; }
      const availability = dayAvailability(day.date, rules);
      state.disabled = availability.disabled;
      state.unavailable = availability.unavailable;
      state.disabledReason = availability.reason;
    }
  });

  // From `selectedIds`, not the cache: a selection in an evicted period must not be written back truncated.
  const selectedDates = computed<CalendarDay<T>[]>(() => {
    const cached = new Map<string, CalendarDay<T>>();
    for (const day of days.value) {
      if (selectedIds.has(day.id) && !cached.has(day.id)) { cached.set(day.id, day); }
    }
    return Array.from(selectedIds).sort().map(id =>
      cached.get(id) ?? createCalendarDay<T>(parseDateInput(id), options, { stateProvider: getOrCreateState }));
  });

  // The option type rejects a getter-only computed; this catches consumers who are not type-checked.
  const model = modelValue as Ref<Date[]> | undefined;
  if (model && isReadonly(model)) {
    warnDev(
      'modelValue must be writable, but a read-only computed was passed. Two-way binding is '
      + 'disabled for it: pass a ref(), or computed({ get, set }).',
    );
  } else if (model) {
    // Navigation invalidates `selectedDates` without changing the selection; don't round-trip it.
    function writeBack(target: Ref<Date[]>) {
      const next = selectedDates.value.map(d => d.date);
      if (!sameDays(next, target.value)) { target.value = next; }
    }

    // A ref holding dates wins over `preSelection`; an empty one defers to it and is handed it.
    if (model.value.length > 0) { setSelection(model.value); }
    writeBack(model);

    // `deep` so a `push` is honoured; `writeBack` converges when the value was not accepted in full.
    watch(model, (dates) => { setSelection(dates); writeBack(model); }, { deep: true });
    // Internal → external, on committed selection changes only.
    onSelectionCommit(() => writeBack(model));
  }

  // Subscribed after the modelValue seed, which is not a selection change.
  if (onSelect) {
    onSelectionCommit(() => { onSelect(selectedDates.value); });
  }

  /** Move the calendar so `date` is in view, clamped to the bounds. */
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
    // Toggles, as a click does.
    selectDate: toggleDate,
    goToDate,
    shiftPeriod,
    getVisibleDayIds: () => visibleGridDays().filter(d => !d.isPadding).map(d => d.id),
    tabStop: () => resolveTabbableDay(visibleGridDays(), null),
    today: () => options.today,
    firstDayOfWeek: () => options.firstDayOfWeek,
    direction: () => options.direction,
  });

  // Keeps the focused day's state alive when its period is evicted.
  focusedId = () => keyboard.focusedDayId.value;

  // Exactly one cell in the grid is tabbable; the rest are reachable only by arrow key.
  const tabbableDayId = computed(() => resolveTabbableDay(visibleGridDays(), keyboard.focusedDayId.value));

  function dayAttrs(day: CalendarDay<T>) {
    return buildDayAttributes(day, keyboard.focusedDayId.value, tabbableDayId.value);
  }

  /** Apply a named shortcut, validated like a click: a preset cannot select a disabled date, nor change a readonly calendar. */
  function applyPreset(preset: SelectionPreset | string) {
    if (readonly) { return; }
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

/** Same calendar days in the same order, compared by day so a consumer's time-of-day survives. */
function sameDays(a: Date[], b: Date[]): boolean {
  return a.length === b.length && a.every((date, i) => dayIdFromDate(date) === dayIdFromDate(b[i]));
}
