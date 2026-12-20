import { computed, getCurrentScope, onScopeDispose, reactive, ref, shallowReactive, watchEffect } from 'vue';
import { addDays, differenceInCalendarDays, parseISO } from '../utils/date-lib';
import type { CalendarDay, DayAvailability, NormalizedCalendarOptions, SelectionMode, SelectionRejection, WritableDayState } from '../types';
import { dayAvailability, dayIdFromDate, isDateBlocked } from '../utils/date';
import { normalizeInt } from '../utils/validate';

export interface SelectionConstraints {
  minRange?: number;
  maxRange?: number;
  maxSelections?: number;
  minSelections?: number;
  preventDeselect?: boolean;
  readonly?: boolean;
  allowNonContiguousRanges?: boolean;
  onReject?: (rejection: SelectionRejection) => void;
}

export interface SelectionConfig extends SelectionConstraints {
  mode?: SelectionMode;
}

/** Selection, hover and the shared per-day `stateMap`: one state object per day id. */
export function createSelectionState<T>(options: NormalizedCalendarOptions<T>, config: SelectionConfig = {}) {
  const { mode, minRange, maxSelections, minSelections, preventDeselect, readonly, allowNonContiguousRanges, onReject } = config;
  // Below 1 the hover clamp would land on the opposite side of the anchor.
  const maxRange = config.maxRange === undefined
    ? undefined
    : normalizeInt(config.maxRange, { option: 'maxRange', fallback: 1, min: 1 });
  // Pre-selection is truncated to what the mode can hold; with no mode only maxSelections bounds it.
  const selectionLimit = mode === 'single' ? 1
    : mode === 'range' ? 2
    : maxSelections ?? Infinity;

  /** The ids of `dates` that this calendar can actually hold, in the order given. */
  function admissibleIds(dates: Date[]): string[] {
    return Array.from(new Set(
      dates
        .filter(date => !isDateBlocked(date, options.availabilityRules))
        .map(dayIdFromDate),
    )).slice(0, selectionLimit);
  }

  const preSelectedIds = admissibleIds(options.preSelection);

  // Two selections in `single`/`multiple` mode are not a range. No mode: the consumer may drive one.
  const decoratesRange = mode === 'range' || mode === undefined;

  const selectedIds = reactive(new Set<string>(preSelectedIds));
  const hoveredIds = reactive(new Set<string>());
  // shallowReactive so computed()s that iterate it re-run when entries are added/removed
  const stateMap = shallowReactive(new Map<string, WritableDayState>());

  function getOrCreateState(id: string, availability: DayAvailability): WritableDayState {
    let state = stateMap.get(id);
    if (!state) {
      state = shallowReactive<WritableDayState>({
        selected: selectedIds.has(id),
        hovered: hoveredIds.has(id),
        inRange: false,
        disabled: availability.disabled,
        unavailable: availability.unavailable,
        disabledReason: availability.reason,
        isRangeStart: false,
        isRangeEnd: false,
      });
      stateMap.set(id, state);
    }
    return state;
  }

  /** Day ids strictly between the two endpoints; tracks `stateMap`, so newly navigated months get flagged. */
  const inRangeIds = computed<Set<string>>(() => {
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

  // Sync flush keeps range state accurate right after a selection change, and re-runs when navigation adds days.
  let prevBetweenIds = new Set<string>();
  let prevRangeStartId: string | null = null;
  let prevRangeEndId: string | null = null;

  function syncInRangeState(next: Set<string>) {
    for (const id of prevBetweenIds) {
      if (!next.has(id)) {
        const state = stateMap.get(id);
        if (state) { state.inRange = false; }
      }
    }
    for (const id of next) {
      const state = stateMap.get(id);
      if (state) { state.inRange = true; }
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

  // Test-only counter of range syncs; a plain holder, not a ref, so reading it creates no dependency.
  const inRangeSyncRuns = { value: 0 };

  let insertDepth = 0;
  let syncDeferred = false;

  function runSync() {
    inRangeSyncRuns.value++;
    syncInRangeState(inRangeIds.value);
    syncRangeEndpoints();
  }

  watchEffect(() => {
    // Read eagerly, so the effect keeps tracking `inRangeIds` even while the sync is suspended.
    const next = inRangeIds.value;
    if (insertDepth > 0) { syncDeferred = true; return; }
    inRangeSyncRuns.value++;
    syncInRangeState(next);
    syncRangeEndpoints();
  }, { flush: 'sync' });

  /** Run `fn` with the range sync suspended, flushing it once at the end.
   *  Nested calls join the outermost batch. */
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

  /** Drop states that are not in `liveIds`, selected, hovered or `alsoKeep`.
   *  A pruned day a consumer still holds stops updating. */
  function pruneStates(liveIds: Set<string>, alsoKeep?: string | null) {
    for (const id of stateMap.keys()) {
      if (liveIds.has(id) || selectedIds.has(id) || hoveredIds.has(id)) { continue; }
      if (alsoKeep && id === alsoKeep) { continue; }
      stateMap.delete(id);
    }
  }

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

  // Sync observers must not see a handler's intermediate states:
  // notify once, after it, and only if the selection changed.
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

  /** The most recent refusal, so a consumer can surface it without wiring a callback. */
  const lastRejection = ref<SelectionRejection | null>(null);

  function reject(rejection: SelectionRejection): void {
    lastRejection.value = rejection;
    onReject?.(rejection);
  }

  /** Why this day cannot be selected, or null. `disabled` and `unavailable` are distinct:
   *  only the first is skipped by keyboard focus. */
  function blockedReason(day: CalendarDay<T>): 'disabled' | 'unavailable' | null {
    if (day.state.disabled) { return 'disabled'; }
    if (day.state.unavailable) { return 'unavailable'; }
    return null;
  }

  /** The first blocked day strictly between two ids, or null. Reads the rules, not `stateMap`,
   *  because a range can span months that were never rendered. */
  function blockedInside(aId: string, bId: string): string | null {
    const [lo, hi] = aId < bId ? [aId, bId] : [bId, aId];
    const start = parseISO(lo);
    const span = differenceInCalendarDays(parseISO(hi), start);
    for (let i = 1; i < span; i++) {
      const date = addDays(start, i);
      const availability = dayAvailability(date, options.availabilityRules);
      if (availability.disabled || availability.unavailable) { return dayIdFromDate(date); }
    }
    return null;
  }

  /** Shared guard: refuse the gesture outright and say why. */
  function refuseGesture(day: CalendarDay<T>): boolean {
    if (readonly) { reject({ reason: 'readonly', day: day.id }); return true; }
    const blocked = blockedReason(day);
    if (blocked) { reject({ reason: blocked, day: day.id }); return true; }
    return false;
  }

  function selectSingle(day: CalendarDay<T>) {
    if (refuseGesture(day)) { return; }
    if (selectedIds.has(day.id) && preventDeselect) {
      reject({ reason: 'deselect-prevented', day: day.id });
      return;
    }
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
      // Reset hover even when the click is refused, or the preview band stays lit.
      clearHoverStates();
    });
  }

  /** The selection half of a range click; the caller resets hover, so a rejection's `return` cannot skip it. */
  function applyRangeClick(day: CalendarDay<T>) {
    if (refuseGesture(day)) { return; }
    if (selectedIds.size >= 2) {
      for (const id of selectedIds) {
        setSelected(id, false);
      }
      selectedIds.clear();
    }
    if (selectedIds.has(day.id)) {
      if (preventDeselect) { reject({ reason: 'deselect-prevented', day: day.id }); return; }
      selectedIds.delete(day.id);
      setSelected(day.id, false);
    } else {
      // Validate the candidate range before accepting the second endpoint.
      if (selectedIds.size === 1) {
        const existingId = selectedIds.values().next().value as string;
        const rangeLength = Math.abs(differenceInCalendarDays(parseISO(day.id), parseISO(existingId))) + 1;
        if (minRange !== undefined && rangeLength < minRange) {
          reject({ reason: 'below-min-range', day: day.id, length: rangeLength, minRange });
          return;
        }
        if (maxRange !== undefined && rangeLength > maxRange) {
          reject({ reason: 'above-max-range', day: day.id, length: rangeLength, maxRange });
          return;
        }
        if (!allowNonContiguousRanges) {
          // The endpoints alone do not catch a blocked day inside the range.
          const blocked = blockedInside(existingId, day.id);
          if (blocked) { reject({ reason: 'range-blocked', day: day.id, blocked }); return; }
        }
      }
      selectedIds.add(day.id);
      setSelected(day.id, true);
    }
  }

  function selectMultiple(day: CalendarDay<T>) {
    if (refuseGesture(day)) { return; }
    const isSelected = selectedIds.has(day.id);
    if (isSelected && preventDeselect) {
      reject({ reason: 'deselect-prevented', day: day.id });
      return;
    }
    if (isSelected && minSelections !== undefined && selectedIds.size <= minSelections) {
      reject({ reason: 'below-min-selections', day: day.id, minSelections });
      return;
    }
    if (!isSelected && maxSelections !== undefined && selectedIds.size >= maxSelections) {
      reject({ reason: 'above-max-selections', day: day.id, maxSelections });
      return;
    }
    commit(() => {
      if (isSelected) {
        selectedIds.delete(day.id);
        setSelected(day.id, false);
      } else {
        selectedIds.add(day.id);
        setSelected(day.id, true);
      }
    });
  }

  function hoverRange(day: CalendarDay<T>) {
    // Single and multiple mode never decorate a range, so a preview would promise one.
    if (!decoratesRange || selectedIds.size !== 1) { return; }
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

  /** Mode-agnostic selection: dispatches on `mode` at runtime, and falls back to single
   *  selection when no mode was given. */
  function select(day: CalendarDay<T>) {
    switch (mode) {
      case 'single': return selectSingle(day);
      case 'range': return selectRange(day);
      case 'multiple': return selectMultiple(day);
      default: return selectSingle(day);
    }
  }

  /** DOM event handlers for one day cell, for `v-on="dayHandlers(day)"`.
   *  Hover handlers exist only in `range` mode. */
  function dayHandlers(day: CalendarDay<T>) {
    // A mode-less calendar clicks as single-select, so a hover band would preview a range it never builds.
    const tracksHover = mode === 'range';
    return {
      click: () => select(day),
      ...(tracksHover
        ? { mouseenter: () => hoverRange(day), mouseleave: () => resetHover() }
        : {}),
    };
  }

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
    // The date may not be rendered, so availability comes from the rules, not `stateMap`.
    // Routing a blocked date through the handlers gives it the same `onReject` a click gets.
    const { disabled, unavailable } = dayAvailability(date, options.availabilityRules);
    const id = dayIdFromDate(date);
    const fakeDay = {
      id,
      state: { selected: false, hovered: false, inRange: false, disabled, unavailable, isRangeStart: false, isRangeEnd: false },
    } as CalendarDay<T>;
    select(fakeDay);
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

  return {
    selectedIds,
    select,
    selectSingle,
    selectRange,
    selectMultiple,
    hoverRange,
    resetHover,
    dayHandlers,
    getOrCreateState,
    stateMap,
    selectDate,
    toggleDate,
    setSelection,
    clearSelection,
    isCommitting,
    onSelectionCommit,
    lastRejection,
    batchStateInserts,
    pruneStates,
    inRangeSyncRuns,
  };
}

