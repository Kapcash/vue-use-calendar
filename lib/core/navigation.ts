import { computed, shallowReactive, ref, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { normalizeInt } from '../utils/validate';

export interface NavigationOptions<TId extends number, TPeriod> {
  /** The initial period ID. */
  startId: TId;
  /** Factory to create a period on cache miss. */
  generatePeriod: (id: TId) => TPeriod;
  /** Minimum period ID. Undefined means unbounded backwards. Read live. */
  minId?: MaybeRefOrGetter<TId | undefined>;
  /** Maximum period ID. Undefined means unbounded forwards. Read live. */
  maxId?: MaybeRefOrGetter<TId | undefined>;
  /** Next/previous period id. Default to ±1, which suits sequential ids like MonthId. */
  nextId?: (id: TId) => TId;
  prevId?: (id: TId) => TId;
  /** Maximum number of cached periods (evicts farthest from current). Read live. Default 13. */
  maxCacheSize?: MaybeRefOrGetter<number>;
  /** Return false to pin a period in the cache; if all are pinned, the farthest is still evicted. */
  canEvict?: (id: TId) => boolean;
  /** Number of consecutive periods displayed at once. Normalized to a positive integer. Default 1. */
  windowSize?: number;
  /** Number of periods to advance/retreat per navigation call. Normalized likewise. Default 1. */
  step?: number;
  /** How far apart two period ids are, for eviction ranking. Defaults to numeric difference,
   *  which is wrong for packed ids such as WeekId. */
  distance?: (a: TId, b: TId) => number;
  /** Called once after the cache loses entries, so the owner can drop state keyed on them.
   *  Never fires during the initial seed. */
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
  // A zero, negative or non-finite window or step would freeze navigation with controls still enabled.
  const windowSize = normalizeInt(rawWindowSize, { option: 'count', fallback: 1, min: 1 });
  const step = normalizeInt(rawStep, { option: 'step', fallback: 1, min: 1 });

  // Read at each use, so reactive bounds are not stuck at their initial value.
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

  /** The ids of the window starting at `fromId`, truncated at `maxId`. The first is always included. */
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
    // `currentPeriodId` still points at the old window here, so protect the new one explicitly.
    evictIfNeeded(windowIds);
  }

  // Seed the initial window (requires _nextId to be initialized first)
  ensureWindow(startId);

  /** Evict the periods farthest from the current one until the cache fits `maxCacheSize`.
   *  The visible window and `protectedIds` are never evicted. */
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
    // Once per pass: the owner recomputes from the cache, so per-period calls would repeat work.
    if (evicted) { onCacheShrink?.(); }
  }

  const currentPeriod: ComputedRef<TPeriod> = computed(() => {
    // next/prev/jumpTo cache eagerly, so this is only a lookup.
    return periodCache.get(currentPeriodId.value)!;
  });

  const nextEnabled = computed(() => {
    const upper = maxId();
    if (upper === undefined) { return true; }
    // Only the window's start must be in bounds; the window itself is truncated at `maxId`.
    let id = currentPeriodId.value;
    for (let i = 0; i < step; i++) { id = _nextId(id); }
    return id <= upper;
  });

  const prevEnabled = computed(() => {
    const lower = minId();
    if (lower === undefined) { return true; }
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

  /** Jump to a period, clamped silently to `[minId, maxId]`. */
  function jumpTo(id: TId) {
    let target = id;
    const lower = minId();
    const upper = maxId();
    if (lower !== undefined && target < lower) { target = lower; }
    if (upper !== undefined && target > upper) { target = upper; }
    ensureWindow(target);
    currentPeriodId.value = target;
  }

  /** Discard every cached period and rebuild the visible window.
   *  `newCurrentId` re-anchors too, for ids whose meaning changed, such as a WeekId after `firstDayOfWeek`. */
  function resetCache(newCurrentId?: TId) {
    periodCache.clear();
    if (newCurrentId !== undefined) { currentPeriodId.value = newCurrentId; }
    ensureWindow(currentPeriodId.value);
    onCacheShrink?.();
  }

  /** Get all cached periods, sorted by ID. */
  const allPeriods = computed(() => {
    void currentPeriodId.value;
    return Array.from(periodCache.entries())
      .sort(([a], [b]) => a - b)
      .map(([, v]) => v);
  });

  /** Up to `windowSize` consecutive periods from the current one, truncated at `maxId`. */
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
