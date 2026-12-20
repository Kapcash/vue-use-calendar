import { computed, shallowReactive, ref, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { normalizeInt } from '../utils/validate';

export interface NavigationOptions<TId extends number, TPeriod> {
  /** The initial period ID. */
  startId: TId;
  /** Factory to create a period on cache miss. */
  generatePeriod: (id: TId) => TPeriod;
  /** Minimum period ID. Undefined means unbounded backwards. Read live, so a bound backed
   *  by a reactive option tracks it. */
  minId?: MaybeRefOrGetter<TId | undefined>;
  /** Maximum period ID. Undefined means unbounded forwards. Read live. */
  maxId?: MaybeRefOrGetter<TId | undefined>;
  /** Next/previous period id. Default to ±1, which suits sequential ids like MonthId. */
  nextId?: (id: TId) => TId;
  prevId?: (id: TId) => TId;
  /** Maximum number of cached periods (evicts farthest from current). Read live. Default 13. */
  maxCacheSize?: MaybeRefOrGetter<number>;
  /** Return false to pin a period in the cache. Falls back to evicting the farthest
   *  unprotected entry if every entry is pinned. */
  canEvict?: (id: TId) => boolean;
  /** Number of consecutive periods displayed at once. Normalized to a positive integer. Default 1. */
  windowSize?: number;
  /** Number of periods to advance/retreat per navigation call. Normalized likewise. Default 1. */
  step?: number;
  /** How far apart two period ids are, for eviction ranking. Defaults to plain numeric
   *  difference, which is wrong for ids that are packed rather than sequential — a WeekId
   *  jumps ~49 across a New Year. */
  distance?: (a: TId, b: TId) => number;
  /** Called once after the cache loses entries, so the owner can drop whatever it keyed on
   *  those periods. Fired after the cache has settled, never mid-eviction, and never during
   *  the initial seed. */
  onCacheShrink?: () => void;
}

/** Generic period navigation with a lazy Map-based cache. */
export function createNavigation<TId extends number, TPeriod>({
  startId,
  generatePeriod,
  minId: rawMinId,
  maxId: rawMaxId,
  nextId,
  prevId,
  maxCacheSize: rawMaxCacheSize = 13,
  canEvict,
  windowSize: rawWindowSize = 1,
  step: rawStep = 1,
  distance = (a, b) => Math.abs(a - b),
  onCacheShrink,
}: NavigationOptions<TId, TPeriod>) {
  // A window or a step of zero — or a negative, fractional or non-finite one — would
  // cache nothing and freeze navigation while the controls stay enabled.
  const windowSize = normalizeInt(rawWindowSize, { option: 'count', fallback: 1, min: 1 });
  const step = normalizeInt(rawStep, { option: 'step', fallback: 1, min: 1 });

  // Bounds and cache size are read at each use rather than captured, so a calendar built on
  // a reactive `minDate`/`maxDate` does not leave navigation stuck at the original bound.
  const minId = () => toValue(rawMinId);
  const maxId = () => toValue(rawMaxId);
  const maxCacheSize = () => normalizeInt(toValue(rawMaxCacheSize), { option: 'maxCacheSize', fallback: 13, min: 1 });

  const currentPeriodId = ref<TId>(startId);
  const periodCache = shallowReactive(new Map<TId, TPeriod>());

  const _nextId = nextId ?? ((id: TId) => (id + 1) as TId);
  const _prevId = prevId ?? ((id: TId) => (id - 1) as TId);

  function ensureCached(id: TId): TPeriod {
    if (!periodCache.has(id)) {
      periodCache.set(id, generatePeriod(id));
      evictIfNeeded([id]);
    }
    return periodCache.get(id)!;
  }

  /** The ids of the window starting at `fromId`, truncated at `maxId` so the window
   *  never extends past the upper bound. The first period is always included. */
  function windowIdsFrom(fromId: TId): TId[] {
    const ids: TId[] = [];
    const upper = maxId();
    let id = fromId;
    for (let i = 0; i < windowSize; i++) {
      if (i > 0 && upper !== undefined && id > upper) { break; }
      ids.push(id);
      if (i < windowSize - 1) { id = _nextId(id); }
    }
    return ids;
  }

  /** Ensures every period of the (possibly truncated) window at `fromId` is cached. */
  function ensureWindow(fromId: TId): void {
    const windowIds = windowIdsFrom(fromId);
    for (const windowId of windowIds) {
      if (!periodCache.has(windowId)) {
        periodCache.set(windowId, generatePeriod(windowId));
      }
    }
    // Evict once for the whole window, with every period of that window protected —
    // `currentPeriodId` still points at the old window while a new one is being built.
    evictIfNeeded(windowIds);
  }

  // Seed the initial window (requires _nextId to be initialized first)
  ensureWindow(startId);

  /**
   * Evicts cached periods farthest from the current period until the cache is back
   * within `maxCacheSize`. Farthest is measured with `distance`, not by subtracting ids.
   *
   * The current period, the periods of the current visible window and every id in
   * `protectedIds` are never candidates — evicting the period being displayed is what
   * made `currentPeriod` resolve to `undefined`. Periods where `canEvict(id)` returns
   * false are skipped; if every remaining entry is pinned the farthest unprotected one
   * is evicted as a last resort so the cache never grows unboundedly.
   */
  function evictIfNeeded(protectedIds: TId[] = []) {
    const limit = maxCacheSize();
    if (periodCache.size <= limit) { return; }

    const protectedKeys = new Set<TId>(protectedIds);
    let windowId = currentPeriodId.value;
    for (let i = 0; i < windowSize; i++) {
      protectedKeys.add(windowId);
      windowId = _nextId(windowId);
    }

    const referenceId = currentPeriodId.value;
    let evicted = false;
    while (periodCache.size > limit) {
      let farthestKey: TId | undefined;
      let farthestDist = -1;
      let farthestEvictableKey: TId | undefined;
      let farthestEvictableDist = -1;
      for (const key of periodCache.keys()) {
        if (protectedKeys.has(key)) { continue; }
        const dist = distance(key, referenceId);
        if (dist > farthestDist) {
          farthestDist = dist;
          farthestKey = key;
        }
        if ((!canEvict || canEvict(key)) && dist > farthestEvictableDist) {
          farthestEvictableDist = dist;
          farthestEvictableKey = key;
        }
      }
      // Prefer a non-pinned entry; fall back to the farthest unprotected one
      const toEvict = farthestEvictableKey ?? farthestKey;
      if (toEvict === undefined) { break; }
      periodCache.delete(toEvict);
      evicted = true;
    }
    // One notification for the whole eviction pass: the owner recomputes what is still live
    // from the cache, so telling it once per removed period would be repeated identical work.
    if (evicted) { onCacheShrink?.(); }
  }

  const currentPeriod: ComputedRef<TPeriod> = computed(() => {
    // ensureCached is called eagerly from next/prev/jumpTo, so this is just a lookup
    return periodCache.get(currentPeriodId.value)!;
  });

  const nextEnabled = computed(() => {
    const upper = maxId();
    if (upper === undefined) { return true; }
    // The start of the window after stepping forward must still be within bounds —
    // the window itself is truncated at `maxId` rather than blocking the move.
    let id = currentPeriodId.value;
    for (let i = 0; i < step; i++) { id = _nextId(id); }
    return id <= upper;
  });

  const prevEnabled = computed(() => {
    const lower = minId();
    if (lower === undefined) { return true; }
    // After stepping back, the new start of the window must be within bounds.
    let id = currentPeriodId.value;
    for (let i = 0; i < step; i++) { id = _prevId(id); }
    return id >= lower;
  });

  function next() {
    let nid = currentPeriodId.value;
    for (let i = 0; i < step; i++) { nid = _nextId(nid); }
    const upper = maxId();
    if (upper !== undefined && nid > upper) { return; }
    ensureWindow(nid);
    currentPeriodId.value = nid;
  }

  function prev() {
    let pid = currentPeriodId.value;
    for (let i = 0; i < step; i++) { pid = _prevId(pid); }
    const lower = minId();
    if (lower !== undefined && pid < lower) { return; }
    ensureWindow(pid);
    currentPeriodId.value = pid;
  }

  /** Jump to a period, clamped to `[minId, maxId]` so it cannot escape the bounds
   *  that `next()` and `prev()` enforce. An out-of-range jump clamps silently, the
   *  same way `next()`/`prev()` refuse silently. */
  function jumpTo(id: TId) {
    let target = id;
    const lower = minId();
    const upper = maxId();
    if (lower !== undefined && target < lower) { target = lower; }
    if (upper !== undefined && target > upper) { target = upper; }
    ensureWindow(target);
    currentPeriodId.value = target;
  }

  /** Discard every cached period and rebuild the visible window. Used when an option that
   *  changes the shape of a period changes at runtime, so that nothing generated under the
   *  old shape survives beside something generated under the new one.
   *
   *  `newCurrentId` re-anchors at the same time, for ids whose meaning depends on that option
   *  — a WeekId minted under one `firstDayOfWeek` names a different week under another. */
  function resetCache(newCurrentId?: TId) {
    periodCache.clear();
    if (newCurrentId !== undefined) { currentPeriodId.value = newCurrentId; }
    ensureWindow(currentPeriodId.value);
    // Everything generated under the old shape is gone; let the owner drop what it keyed on it.
    onCacheShrink?.();
  }

  /** Get all cached periods, sorted by ID. */
  const allPeriods = computed(() => {
    void currentPeriodId.value;
    return Array.from(periodCache.entries())
      .sort(([a], [b]) => a - b)
      .map(([, v]) => v);
  });

  /** Get up to `windowSize` consecutive periods starting at the current period,
   *  truncated at `maxId`. */
  const visiblePeriods = computed(() => {
    const result: TPeriod[] = [];
    for (const id of windowIdsFrom(currentPeriodId.value)) {
      const period = periodCache.get(id);
      if (period !== undefined) { result.push(period); }
    }
    return result;
  });

  return {
    currentPeriodId,
    currentPeriod,
    allPeriods,
    visiblePeriods,
    nextEnabled,
    prevEnabled,
    next,
    prev,
    jumpTo,
    ensureCached,
    resetCache,
  };
}
