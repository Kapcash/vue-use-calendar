export { useCalendar } from './use-calendar';

// The export list is deliberate: adding to it is an API decision.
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

/** ID helpers: day ids are `"YYYY-MM-DD"`; month and week ids are integers. */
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
