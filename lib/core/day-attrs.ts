import type { CalendarDay, CalendarDayId, DayAttributes } from '../types';

/**
 * Attributes for one day cell.
 *
 * D9-2 chose data attributes over prop getters: they compose with CSS attribute selectors
 * (`[data-selected] { … }`) and keep the library out of the consumer's markup decisions.
 *
 * Three ARIA attributes come along with them, because they encode state the consumer would
 * otherwise have to recompute from the day object by hand, and getting them wrong is the
 * difference between a usable date picker and one a screen reader announces as "button, 15":
 *
 * - `aria-selected` — the cell's selected state within the grid.
 * - `aria-disabled` — set for an *unavailable* day, which stays focusable so the user can
 *   reach it and be told why it is refused. A `disabled` day is out of bounds and is simply
 *   not rendered as actionable.
 * - `tabindex` — the roving tabindex: exactly one cell in the grid is tabbable.
 *
 * Everything else in the ARIA grid contract — `role="grid"`, the row structure, the grid's
 * accessible name, `abbr` on weekday headers, and the live region announcing the visible
 * month — belongs to the consumer's markup. The README documents it.
 */
export function buildDayAttributes<T>(
  day: CalendarDay<T>,
  focusedDayId: CalendarDayId | null,
  tabbableDayId: CalendarDayId | null,
): DayAttributes {
  const { state } = day;
  return {
    'data-day': day.id,
    'data-selected': state.selected || undefined,
    'data-disabled': state.disabled || undefined,
    'data-unavailable': state.unavailable || undefined,
    'data-disabled-reason': state.disabledReason,
    'data-in-range': state.inRange || undefined,
    'data-range-start': state.isRangeStart || undefined,
    'data-range-end': state.isRangeEnd || undefined,
    'data-hovered': state.hovered || undefined,
    'data-today': day.isToday || undefined,
    'data-weekend': day.isWeekend || undefined,
    'data-outside-view': day.isPadding || undefined,
    'data-focused': day.id === focusedDayId || undefined,
    'aria-selected': state.selected,
    'aria-disabled': state.unavailable || state.disabled || undefined,
    tabindex: day.id === tabbableDayId ? 0 : -1,
  };
}

/**
 * Which day carries `tabindex="0"`.
 *
 * A grid has exactly one tab stop. Focus wins; failing that today, if it is on screen and
 * reachable; failing that the first selected day; failing that the first day that is not
 * out of bounds. Without this a keyboard user tabs through every cell in the month.
 */
export function resolveTabbableDay<T>(
  days: CalendarDay<T>[],
  focusedDayId: CalendarDayId | null,
): CalendarDayId | null {
  if (focusedDayId && days.some(d => d.id === focusedDayId)) { return focusedDayId; }
  const candidates = days.filter(d => !d.isPadding);
  const pool = candidates.length > 0 ? candidates : days;
  return (
    pool.find(d => d.isToday && !d.state.disabled)?.id
    ?? pool.find(d => d.state.selected)?.id
    ?? pool.find(d => !d.state.disabled)?.id
    ?? pool[0]?.id
    ?? null
  );
}
