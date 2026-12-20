import { ref, type Ref } from 'vue';
import { addDays, addYears, endOfWeek, startOfWeek } from '../utils/date-lib';
import type { CalendarDayState, FirstDayOfWeek, FocusDirection, TextDirection } from '../types';
import { dayAvailability, dayIdFromDate, parseDateInput, type AvailabilityRules } from '../utils/date';

export interface KeyboardNavigation {
  /** The day ID currently focused, or null if nothing is focused yet. */
  focusedDayId: Ref<string | null>;
  /** Move focus. Arrows move by day or week; the rest follow the ARIA grid pattern. */
  moveFocus: (direction: FocusDirection) => void;
  /** Move focus to the calendar's notion of today, bringing it into view. */
  focusToday: () => void;
  /** Toggle selection on the focused day, as a click on it would. */
  selectFocused: () => void;
  /** Bind once on the grid: implements the full APG keyboard contract. */
  onKeydown: (event: KeyboardEvent) => void;
}

interface KeyboardNavigationDeps {
  stateMap: Map<string, CalendarDayState>;
  rules: () => AvailabilityRules;
  selectDate: (date: Date) => void;
  /** Bring a date into view. Already clamped to the calendar's bounds by the caller. */
  goToDate: (date: Date) => void;
  /** Shift a date by whole periods — months for the monthly view, weeks for the weekly one. */
  shiftPeriod: (date: Date, delta: number) => Date;
  getVisibleDayIds: () => string[];
  /** The grid's tab stop, ignoring keyboard focus: where `Tab` put the user. */
  tabStop: () => string | null;
  today: () => Date;
  firstDayOfWeek: () => FirstDayOfWeek;
  direction?: () => TextDirection;
}

const DAY_OFFSETS: Partial<Record<FocusDirection, number>> = {
  left: -1,
  right: 1,
  up: -7,
  down: 7,
};

/** A month of candidates is more than enough to clear any realistic block of disabled days,
 *  and it bounds the loop so a fully-disabled calendar cannot hang. */
const MAX_SKIP_ATTEMPTS = 60;

export function createKeyboardNavigation(deps: KeyboardNavigationDeps): KeyboardNavigation {
  const { stateMap, rules, selectDate, goToDate, shiftPeriod, getVisibleDayIds, tabStop, today, firstDayOfWeek, direction } = deps;

  const focusedDayId = ref<string | null>(null);

  /** Out of bounds or disabled. An *unavailable* day stays focusable so a screen-reader user
   *  can reach it and learn why it cannot be chosen. */
  function blocksFocus(date: Date): boolean {
    const cached = stateMap.get(dayIdFromDate(date));
    if (cached) { return cached.disabled; }
    return dayAvailability(date, rules()).disabled;
  }

  /** Outside `minDate`/`maxDate` entirely — focus must not leave the allowed window. */
  function outOfBounds(date: Date): boolean {
    const reason = dayAvailability(date, rules()).reason;
    return reason === 'before-min' || reason === 'after-max';
  }

  /** The first day that will accept focus, starting at `from` and stepping by `step`. */
  function firstFocusable(from: Date, step: number): Date | null {
    let candidate = from;
    for (let attempt = 0; attempt < MAX_SKIP_ATTEMPTS; attempt++) {
      if (outOfBounds(candidate)) { return null; }
      if (!blocksFocus(candidate)) { return candidate; }
      // Step by the direction of travel, so Up/Down keep their weekday column.
      candidate = addDays(candidate, step);
    }
    return null;
  }

  /** Focus on a day of the visible window, or null: a day the view has moved away from no longer counts. */
  function visibleFocus(): string | null {
    const id = focusedDayId.value;
    return id && getVisibleDayIds().includes(id) ? id : null;
  }

  /** Start from the tab stop, so the first key press does not move focus away from where `Tab` landed. */
  function seedFocus(): boolean {
    const seeded = tabStop() ?? getVisibleDayIds()[0] ?? null;
    if (seeded) { focusedDayId.value = seeded; }
    return seeded !== null;
  }

  /** Where a direction lands, before any disabled-skipping. */
  function targetFor(direction: FocusDirection, from: Date): { date: Date; step: number } | null {
    const dayOffset = DAY_OFFSETS[direction];
    if (dayOffset !== undefined) {
      return { date: addDays(from, dayOffset), step: dayOffset };
    }
    const weekOpts = { weekStartsOn: firstDayOfWeek() };
    switch (direction) {
      case 'week-start': return { date: startOfWeek(from, weekOpts), step: 1 };
      case 'week-end': return { date: endOfWeek(from, weekOpts), step: -1 };
      case 'period-prev': return { date: shiftPeriod(from, -1), step: -1 };
      case 'period-next': return { date: shiftPeriod(from, 1), step: 1 };
      case 'year-prev': return { date: addYears(from, -1), step: -1 };
      case 'year-next': return { date: addYears(from, 1), step: 1 };
      default: return null;
    }
  }

  function moveFocus(requested: FocusDirection) {
    const resolved = resolveDirection(requested);
    if (!visibleFocus()) {
      if (!seedFocus()) { return; }
      // The first press only establishes focus, as the ARIA grid pattern expects.
      if (DAY_OFFSETS[resolved] !== undefined) { return; }
    }

    const from = parseDateInput(focusedDayId.value!);
    const target = targetFor(resolved, from);
    if (!target) { return; }

    const landing = firstFocusable(target.date, target.step);
    // Out of bounds or nothing focusable: focus stays put.
    if (!landing) { return; }

    // Focus must land inside the rendered window, so navigate there first.
    if (!getVisibleDayIds().includes(dayIdFromDate(landing))) {
      goToDate(landing);
    }
    focusedDayId.value = dayIdFromDate(landing);
  }

  /** In RTL, Left and Right swap. */
  function resolveDirection(requested: FocusDirection): FocusDirection {
    if (direction?.() !== 'rtl') { return requested; }
    if (requested === 'left') { return 'right'; }
    if (requested === 'right') { return 'left'; }
    return requested;
  }

  function focusToday() {
    // The calendar's injected clock, not the host's, to agree with `isToday`; clamped, so focus stays in bounds.
    const { minDate, maxDate } = rules();
    let target = today();
    let step = 1;
    if (minDate && target < minDate) { target = minDate; }
    if (maxDate && target > maxDate) { target = maxDate; step = -1; }
    const landing = firstFocusable(target, step) ?? target;
    goToDate(landing);
    focusedDayId.value = dayIdFromDate(landing);
  }

  /** Toggle the focused day. A focus the view has moved away from is not acted on. */
  function selectFocused() {
    const id = visibleFocus();
    if (id) { selectDate(parseDateInput(id)); }
  }

  function onKeydown(event: KeyboardEvent) {
    let handled = true;
    switch (event.key) {
      case 'ArrowLeft': moveFocus('left'); break;
      case 'ArrowRight': moveFocus('right'); break;
      case 'ArrowUp': moveFocus('up'); break;
      case 'ArrowDown': moveFocus('down'); break;
      case 'Home': moveFocus('week-start'); break;
      case 'End': moveFocus('week-end'); break;
      case 'PageUp': moveFocus(event.shiftKey ? 'year-prev' : 'period-prev'); break;
      case 'PageDown': moveFocus(event.shiftKey ? 'year-next' : 'period-next'); break;
      case 'Enter':
      case ' ':
        // `Tab` then `Enter` acts on the tab stop, which is where the user is.
        if (visibleFocus() || seedFocus()) { selectFocused(); }
        break;
      default:
        handled = false;
    }
    // Only swallow the keys the grid actually owns, so Tab and typeahead still work.
    if (handled) { event.preventDefault(); }
  }

  return { focusedDayId, moveFocus, focusToday, selectFocused, onKeydown };
}
