import { computed, getCurrentScope, onScopeDispose, reactive, shallowReactive, watchEffect } from "vue";
import { addDays, differenceInCalendarDays, parseISO } from "date-fns";
import { CalendarDay, CalendarDayState, ModeHandlers, NormalizedCalendarOptions, SelectionHandlers, SelectionMode, StateProvider } from "../types";
import { dayIdFromDate, isDateDisabled } from "../utils/date";
import { normalizePositiveInt } from "../utils/validate";

export interface SelectionConstraints {
  minRange?: number;
  maxRange?: number;
  maxSelections?: number;
}

/**
 * Centralized selection and hover state management.
 *
 * Owns a `stateMap` — a shallowReactive Map<string, CalendarDayState> that is
 * the single source of truth for per-day UI state. All CalendarDay objects with
 * the same `id` share the **same** state reference via `getOrCreateState()`.
 *
 * Range computations use lexicographic ID comparison ("YYYY-MM-DD") over the
 * stateMap keys, so duplicate entries from otherMonth padding never distort ranges.
 *
 * State updates are targeted — only the IDs that actually change state are touched,
 * keeping hover and selection fast even for large calendars.
 *
 * `betweenIds` reacts to both `selectedIds` and `stateMap` (which is shallowReactive),
 * so days in newly navigated months are immediately flagged as `between: true` without
 * requiring a user interaction.
 */
export function createSelectionState<T, M extends SelectionMode | undefined = undefined>(
  preSelection: Date[],
  mode: M | undefined,
  constraints: SelectionConstraints,
  options: NormalizedCalendarOptions<T>,
) {
  const { minRange, maxSelections } = constraints;
  // A maxRange below 1 is not a meaningful configuration: the hover clamp would land on
  // the opposite side of the anchor from the cursor.
  const maxRange = constraints.maxRange === undefined
    ? undefined
    : normalizePositiveInt(constraints.maxRange, 1, 'maxRange');
  // A pre-selection must be a state the user could have reached by clicking. Anything the
  // calendar's own constraints refuse is dropped, and what is left is truncated to what the
  // mode can hold — first N as written, so `[start, end]` reads as written in range mode.
  // A calendar with no mode exposes every handler, so only an explicit maxSelections bounds it.
  const selectionLimit = mode === 'single' ? 1
    : mode === 'range' ? 2
    : maxSelections ?? Infinity;

  /** The ids of `dates` that this calendar can actually hold, in the order given. */
  function admissibleIds(dates: Date[]): string[] {
    return Array.from(new Set(
      dates
        .filter(date => !isDateDisabled(date, options.disabledIds, options.minDate, options.maxDate, options.disabledFn))
        .map(dayIdFromDate),
    )).slice(0, selectionLimit);
  }

  const preSelectedIds = admissibleIds(preSelection);

  // Range decoration — `between`, `isRangeStart`, `isRangeEnd` — is meaningful only when the
  // calendar is actually driving a range. A `single` or `multiple` calendar that happens to hold
  // two selections is not a range, and must not be painted as one. No mode at all exposes every
  // handler, so the consumer may be driving a range by hand: keep the decoration there.
  const decoratesRange = mode === 'range' || mode === undefined;

  const selectedIds = reactive(new Set<string>(preSelectedIds));
  const hoveredIds = reactive(new Set<string>());
  // shallowReactive so computed()s that iterate it re-run when entries are added/removed
  const stateMap = shallowReactive(new Map<string, CalendarDayState>());

  // ── State provider (shared with calendar-day creation) ───────────

  const getOrCreateState: StateProvider = (id: string, disabled: boolean): CalendarDayState => {
    let state = stateMap.get(id);
    if (!state) {
      state = shallowReactive<CalendarDayState>({
        selected: selectedIds.has(id),
        hovered: hoveredIds.has(id),
        between: false,
        disabled,
        isRangeStart: false,
        isRangeEnd: false,
      });
      stateMap.set(id, state);
    }
    return state;
  };

  // ── Derived computeds ────────────────────────────────────────────

  /** Compute the set of day IDs strictly between the two selected endpoints.
   *  Reacts to both selectedIds and stateMap, so newly navigated months that
   *  fall within the range get flagged immediately without a user interaction. */
  const betweenIds = computed<Set<string>>(() => {
    if (!decoratesRange || selectedIds.size !== 2) {
      return new Set();
    }
    const [id0, id1] = Array.from(selectedIds);
    const [lo, hi] = id0 < id1 ? [id0, id1] : [id1, id0];
    const result = new Set<string>();
    for (const [id] of stateMap) {
      if (id > lo && id < hi) {
        result.add(id);
      }
    }
    return result;
  });

  // ── Reactive between-state sync ──────────────────────────────────

  // watchEffect with flush: 'sync' propagates between-state to the stateMap
  // immediately on every reactive change (no component flush cycle to wait for).
  // This ensures between-state is accurate synchronously after any selection change
  // and also re-runs when new days are added to stateMap via navigation.
  let prevBetweenIds = new Set<string>();
  let prevRangeStartId: string | null = null;
  let prevRangeEndId: string | null = null;

  function syncBetweenState(next: Set<string>) {
    for (const id of prevBetweenIds) {
      if (!next.has(id)) {
        const state = stateMap.get(id);
        if (state) { state.between = false; }
      }
    }
    for (const id of next) {
      const state = stateMap.get(id);
      if (state) { state.between = true; }
    }
    prevBetweenIds = new Set(next);
  }

  function syncRangeEndpoints() {
    let newStartId: string | null = null;
    let newEndId: string | null = null;
    if (decoratesRange && selectedIds.size === 2) {
      const [id0, id1] = Array.from(selectedIds);
      [newStartId, newEndId] = id0 < id1 ? [id0, id1] : [id1, id0];
    }
    if (prevRangeStartId && prevRangeStartId !== newStartId) {
      const state = stateMap.get(prevRangeStartId);
      if (state) { state.isRangeStart = false; }
    }
    if (prevRangeEndId && prevRangeEndId !== newEndId) {
      const state = stateMap.get(prevRangeEndId);
      if (state) { state.isRangeEnd = false; }
    }
    if (newStartId) {
      const state = stateMap.get(newStartId);
      if (state) { state.isRangeStart = true; }
    }
    if (newEndId) {
      const state = stateMap.get(newEndId);
      if (state) { state.isRangeEnd = true; }
    }
    prevRangeStartId = newStartId;
    prevRangeEndId = newEndId;
  }

  // How many times the between/endpoint sync has actually run. Internal to this module — the
  // composables never surface it — and used by the tests to pin the shape of S6-02: the sync
  // must be O(periods), not O(periods x days). A plain holder rather than a ref, so reading it
  // can never make a test's own effect depend on it.
  const betweenSyncRuns = { value: 0 };

  let insertDepth = 0;
  let syncDeferred = false;

  function runSync() {
    betweenSyncRuns.value++;
    syncBetweenState(betweenIds.value);
    syncRangeEndpoints();
  }

  watchEffect(() => {
    // Read eagerly, so the effect keeps tracking `betweenIds` even while the sync is suspended.
    const next = betweenIds.value;
    if (insertDepth > 0) { syncDeferred = true; return; }
    betweenSyncRuns.value++;
    syncBetweenState(next);
    syncRangeEndpoints();
  }, { flush: 'sync' });

  /** Run `fn` with the between-sync suspended, flushing it once at the end.
   *
   *  Generating a period inserts days one at a time, and the sync effect runs at `flush: 'sync'`
   *  over the whole registry — so one period cost one full scan per day it contained. Batching
   *  turns that back into a single scan per period. Nested calls join the outermost batch. */
  function batchStateInserts<R>(fn: () => R): R {
    insertDepth++;
    try {
      return fn();
    } finally {
      insertDepth--;
      if (insertDepth === 0 && syncDeferred) {
        syncDeferred = false;
        runSync();
      }
    }
  }

  /** Drop day states that nothing refers to any more.
   *
   *  `liveIds` is every day id still present in a cached period. A state survives when it is
   *  live, selected, hovered, or named by `alsoKeep` (the focused day). Anything else is no
   *  longer reachable through the library's own API, and keeping it is what grew the registry
   *  to thousands of entries for a few hundred rendered days.
   *
   *  A `CalendarDay` a consumer still holds keeps its own state object alive by reference; that
   *  copy simply stops receiving updates. That is the documented trade-off of D6-1 option A. */
  function pruneStates(liveIds: Set<string>, alsoKeep?: string | null) {
    for (const id of stateMap.keys()) {
      if (liveIds.has(id) || selectedIds.has(id) || hoveredIds.has(id)) { continue; }
      if (alsoKeep && id === alsoKeep) { continue; }
      stateMap.delete(id);
    }
  }

  // ── Targeted state helpers ───────────────────────────────────────

  function setSelected(id: string, value: boolean) {
    const state = stateMap.get(id);
    if (state) { state.selected = value; }
  }

  function clearHoverStates() {
    for (const id of hoveredIds) {
      const state = stateMap.get(id);
      if (state) { state.hovered = false; }
    }
    hoveredIds.clear();
  }

  // ── Atomic commits ───────────────────────────────────────────────

  // A handler mutates the id set and the per-day `state` in several steps. Observers running
  // at `flush: 'sync'` would otherwise see every intermediate — an empty selection between the
  // clear and the add, or a day already flagged as a range endpoint but not yet `selected`.
  // So notification is suspended for the duration of a handler and flushed once at the end,
  // and only if the selection actually changed.
  const commitListeners = new Set<() => void>();
  let commitDepth = 0;

  const selectionKey = () => Array.from(selectedIds).sort().join(',');

  /** Run `fn` as one atomic selection change. Nested calls join the outermost commit. */
  function commit<R>(fn: () => R): R {
    if (commitDepth > 0) { return fn(); }
    const before = selectionKey();
    commitDepth++;
    try {
      return fn();
    } finally {
      commitDepth--;
      if (selectionKey() !== before) {
        for (const listener of commitListeners) { listener(); }
      }
    }
  }

  /** True while a handler is mid-mutation: observers must wait for the commit. */
  function isCommitting(): boolean {
    return commitDepth > 0;
  }

  /** Subscribe to committed selection changes. Unsubscribes with the ambient effect scope. */
  function onSelectionCommit(listener: () => void): void {
    commitListeners.add(listener);
    if (getCurrentScope()) {
      onScopeDispose(() => { commitListeners.delete(listener); });
    }
  }

  // ── Listeners ────────────────────────────────────────────────────

  function selectSingle(day: CalendarDay<T>) {
    if (day.state.disabled) { return; }
    commit(() => {
      const wasSelected = selectedIds.has(day.id);
      // Deselect all currently selected
      for (const id of selectedIds) {
        setSelected(id, false);
      }
      selectedIds.clear();
      if (!wasSelected) {
        selectedIds.add(day.id);
        setSelected(day.id, true);
      }
    });
  }

  function selectRange(day: CalendarDay<T>) {
    commit(() => {
      applyRangeClick(day);
      // Hover decoration belongs to the gesture, not to its outcome: reset it whichever way
      // the click went, so a refused one does not leave the preview band lit until the next
      // mouse move.
      clearHoverStates();
    });
  }

  /** The selection half of a range click. Every rejection is a bare `return` here, so the
   *  caller owns the hover reset and it cannot be skipped by one. */
  function applyRangeClick(day: CalendarDay<T>) {
    if (day.state.disabled) { return; }
    if (selectedIds.size >= 2) {
      for (const id of selectedIds) {
        setSelected(id, false);
      }
      selectedIds.clear();
    }
    if (selectedIds.has(day.id)) {
      selectedIds.delete(day.id);
      setSelected(day.id, false);
    } else {
      // Validate range constraints before accepting second endpoint
      if (selectedIds.size === 1) {
        const existingId = selectedIds.values().next().value as string;
        const rangeLength = Math.abs(differenceInCalendarDays(parseISO(day.id), parseISO(existingId))) + 1;
        if (minRange !== undefined && rangeLength < minRange) { return; }
        if (maxRange !== undefined && rangeLength > maxRange) { return; }
      }
      selectedIds.add(day.id);
      setSelected(day.id, true);
    }
  }

  function selectMultiple(day: CalendarDay<T>) {
    if (day.state.disabled) { return; }
    commit(() => {
      if (selectedIds.has(day.id)) {
        selectedIds.delete(day.id);
        setSelected(day.id, false);
      } else {
        if (maxSelections !== undefined && selectedIds.size >= maxSelections) { return; }
        selectedIds.add(day.id);
        setSelected(day.id, true);
      }
    });
  }

  function hoverRange(day: CalendarDay<T>) {
    if (selectedIds.size !== 1) { return; }
    clearHoverStates();

    const selectedId = selectedIds.values().next().value as string;
    let hovId = day.id;

    // Clamp hover to maxRange distance from the anchor
    if (maxRange !== undefined) {
      const anchorDate = parseISO(selectedId);
      const hoverDate = parseISO(hovId);
      const dist = Math.abs(differenceInCalendarDays(hoverDate, anchorDate)) + 1;
      if (dist > maxRange) {
        const direction = hoverDate > anchorDate ? 1 : -1;
        hovId = dayIdFromDate(addDays(anchorDate, direction * (maxRange - 1)));
      }
    }

    const [lo, hi] = selectedId < hovId ? [selectedId, hovId] : [hovId, selectedId];

    for (const [id, state] of stateMap) {
      if (id > lo && id < hi) {
        hoveredIds.add(id);
        state.hovered = true;
      }
    }
    // Hover the effective target day
    const targetState = stateMap.get(hovId);
    if (targetState) {
      hoveredIds.add(hovId);
      targetState.hovered = true;
    }
  }

  function resetHover() {
    clearHoverStates();
  }

  // ── Programmatic API ─────────────────────────────────────────────

  /** Select `date`. Idempotent: a date that is already selected stays selected.
   *  Use `toggleDate` for the click-like behaviour, or `clearSelection` to deselect. */
  function selectDate(date: Date) {
    if (selectedIds.has(dayIdFromDate(date))) { return; }
    dispatchDate(date);
  }

  /** Select `date`, or deselect it if it is already selected — what a click on it would do. */
  function toggleDate(date: Date) {
    dispatchDate(date);
  }

  function dispatchDate(date: Date) {
    // The day may not be rendered yet, so the constraints are evaluated against the calendar's
    // own options rather than read out of the stateMap: "not currently cached" is not the same
    // thing as "not disabled". Selecting a far-off date that *is* allowed stays supported —
    // that is the whole point of the programmatic API.
    if (isDateDisabled(date, options.disabledIds, options.minDate, options.maxDate, options.disabledFn)) { return; }
    const id = dayIdFromDate(date);
    const state = stateMap.get(id);
    const fakeDay: CalendarDay<T> = { id, state: state ?? { selected: false, hovered: false, between: false, disabled: false } } as CalendarDay<T>;
    switch (mode) {
      case 'single': return selectSingle(fakeDay);
      case 'range': return selectRange(fakeDay);
      case 'multiple': return selectMultiple(fakeDay);
      default: return selectSingle(fakeDay);
    }
  }

  /** Replace the whole selection in one commit. Applies the same validation as a click, so
   *  it cannot become a second, laxer way into the selection state. */
  function setSelection(dates: Date[]) {
    commit(() => {
      const next = admissibleIds(dates);
      for (const id of selectedIds) {
        setSelected(id, false);
      }
      selectedIds.clear();
      for (const id of next) {
        selectedIds.add(id);
        setSelected(id, true);
      }
      clearHoverStates();
    });
  }

  function clearSelection() {
    commit(() => {
      for (const id of selectedIds) {
        setSelected(id, false);
      }
      selectedIds.clear();
      clearHoverStates();
    });
  }

  // ── Build handlers narrowed by mode ─────────────────────────────

  const allHandlers: SelectionHandlers<T> = {
    selectSingle,
    selectRange,
    selectMultiple,
    hoverRange,
    resetHover,
  };

  const listeners: ModeHandlers<T, M> = (
    mode === 'single' ? { selectSingle } :
    mode === 'range' ? { selectRange, hoverRange, resetHover } :
    mode === 'multiple' ? { selectMultiple } :
    allHandlers
  ) as ModeHandlers<T, M>;

  return {
    selectedIds,
    listeners,
    getOrCreateState,
    stateMap,
    selectDate,
    toggleDate,
    setSelection,
    clearSelection,
    isCommitting,
    onSelectionCommit,
    batchStateInserts,
    pruneStates,
    betweenSyncRuns,
  };
}

