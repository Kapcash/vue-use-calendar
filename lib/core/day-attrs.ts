import type { CalendarDay, CalendarDayId, DayAttributes } from '../types';

/** Data attributes plus `aria-selected`, `aria-disabled` and the roving `tabindex` for one day cell. The rest of the grid's ARIA is the consumer's markup. */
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
    // A padding copy is a second rendering of a day; focus belongs to the one in its own month.
    'data-focused': (!day.isPadding && day.id === focusedDayId) || undefined,
    'aria-selected': state.selected,
    'aria-disabled': state.unavailable || state.disabled || undefined,
    tabindex: !day.isPadding && day.id === tabbableDayId ? 0 : -1,
  };
}

/** The grid's single tab stop: focused, else today, else first selected, else first enabled day.
 *  Padding days never hold it, since every period renders days of its own. */
export function resolveTabbableDay<T>(
  days: CalendarDay<T>[],
  focusedDayId: CalendarDayId | null,
): CalendarDayId | null {
  const own = days.filter(d => !d.isPadding);
  if (focusedDayId && own.some(d => d.id === focusedDayId)) { return focusedDayId; }
  return (
    own.find(d => d.isToday && !d.state.disabled)?.id
    ?? own.find(d => d.state.selected)?.id
    ?? own.find(d => !d.state.disabled)?.id
    ?? own[0]?.id
    ?? null
  );
}
