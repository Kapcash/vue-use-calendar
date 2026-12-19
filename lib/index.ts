export { useCalendar } from './use-calendar';

/**
 * The public type surface.
 *
 * This used to be `export * from './types'`, which also published `NormalizedCalendarOptions`,
 * `StateProvider`, `StringList` and friends — internals a consumer can neither construct nor
 * usefully name, documented nowhere, and frozen by semver the moment they shipped. The list
 * below is deliberate: adding to it is a decision, not an accident.
 */
export type {
  // Entry point and options
  CalendarComposables,
  CalendarOptions,
  MonthlyOptions,
  WeeklyOptions,
  SelectionOptions,
  MonthsListOptions,
  YearsListOptions,

  // What the composables return
  MonthlyCalendarComposable,
  WeeklyCalendarComposable,

  // The calendar model
  CalendarDay,
  CalendarDayState,
  CalendarDayId,
  DayAttributes,
  Month,
  MonthWeek,
  MonthId,
  Week,
  WeekId,
  MonthListItem,
  YearListItem,
  WeekdayItem,

  // Selection
  SelectionMode,
  SelectionHandlers,
  SingleSelectionHandlers,
  RangeSelectionHandlers,
  MultipleSelectionHandlers,
  SelectionPreset,
  SelectionRejection,
  WritableModelValue,

  // Keyboard and direction
  FocusDirection,
  TextDirection,

  // Scalars used in option signatures
  DateInput,
  DisabledPredicate,
  FirstDayOfWeek,
  WeekdayInputFormat,
  MonthInputFormat,
  YearInputFormat,
} from './types';

export type { DisabledReason, DayAvailability } from './utils/date';

/** ID helpers. Day IDs are `"YYYY-MM-DD"`; month and week IDs are the integers the
 *  navigation cache is keyed by. */
export { dayIdFromDate } from './utils/date';
export {
  monthIdFromDate,
  monthIdFromYearMonth,
  yearFromMonthId,
  monthFromMonthId,
} from './utils/month';
export {
  weekIdFromDate,
  weekIdFromYearWeek,
  yearFromWeekId,
  weekFromWeekId,
} from './utils/week';
