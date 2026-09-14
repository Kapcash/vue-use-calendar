import { Locale } from "date-fns";
import { ComputedRef, MaybeRefOrGetter, Ref, WritableComputedRef } from "vue";
import type { UnwrapNestedRefs } from "vue";

type Reactive<T> = UnwrapNestedRefs<T>;

// ── Date Input ──────────────────────────────────────────────────────

export type DateInput = Date | string;

/** Predicate form of the `disabled` option: called per day. */
export type DisabledPredicate = (date: Date) => boolean;

// ── Format types ────────────────────────────────────────────────────

export type FirstDayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Everything needed to decide where a week starts and how weeks are numbered.
 *  `NormalizedCalendarOptions` satisfies it structurally. */
export interface WeekSettings {
  firstDayOfWeek: FirstDayOfWeek;
  locale?: Locale;
}
export type WeekdayInputFormat = 'i' | 'io' | 'ii' | 'iii' | 'iiii' | 'iiiii' | 'iiiiii';
export type MonthInputFormat = 'M' | 'Mo' | 'MM' | 'MMM' | 'MMMM' | 'MMMMM' | 'Lo' | 'LL' | 'LLL' | 'LLLL' | 'LLLLL';
export type YearInputFormat = `y${string}` | `Y${string}` | `R${string}` | `u${string}`;

// ── CalendarDay ─────────────────────────────────────────────────────

export interface CalendarDayState {
  selected: boolean;
  hovered: boolean;
  between: boolean;
  disabled: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
}

/** Function that returns a shared CalendarDayState for a given day ID. */
export type StateProvider = (id: CalendarDayId, disabled: boolean) => CalendarDayState;

export type CalendarDayId = string;

export interface CalendarDay<T = unknown> {
  /** The underlying Date (immutable, treat as read-only) */
  readonly date: Date;
  /** Stable identity key, e.g. "2026-05-10" */
  readonly id: CalendarDayId;
  /** Reactive UI state */
  readonly state: CalendarDayState;
  /** Whether this day is from an adjacent month (for full-week displays) */
  readonly otherMonth: boolean;
  /** User-provided metadata computed via the `meta` option */
  readonly meta: T;
  /** True if this date is today */
  readonly isToday: boolean;
  /** True if Saturday (6) or Sunday (0) */
  readonly isWeekend: boolean;
  /** 0 = Sunday … 6 = Saturday */
  readonly dayOfWeek: number;
}

// ── Period identifiers ──────────────────────────────────────────────

/** Unique index of a month: year * 12 + month (0-indexed month). */
export type MonthId = number;

/** Unique index of a week: weekYear * 100 + weekNumber.
 *  Numbering follows the `locale`: a locale that specifies ISO rules (most of Europe)
 *  produces ISO week numbers, and without a locale the US scheme applies. */
export type WeekId = number;

// ── Month / Week containers ─────────────────────────────────────────

export interface Month<T = unknown> {
  readonly id: MonthId;
  readonly month: number; // 0-11
  readonly year: number;
  readonly days: CalendarDay<T>[];
}

export interface Week<T = unknown> {
  readonly id: WeekId;
  readonly weekNumber: number;
  readonly month: number;
  readonly year: number;
  readonly days: CalendarDay<T>[];
}

// ── Selection mode ──────────────────────────────────────────────────

export type SelectionMode = 'single' | 'range' | 'multiple';

export interface SingleSelectionHandlers<T = unknown> {
  selectSingle: (day: CalendarDay<T>) => void;
}

export interface RangeSelectionHandlers<T = unknown> {
  selectRange: (day: CalendarDay<T>) => void;
  hoverRange: (day: CalendarDay<T>) => void;
  resetHover: () => void;
}

export interface MultipleSelectionHandlers<T = unknown> {
  selectMultiple: (day: CalendarDay<T>) => void;
}

/** Narrows the handlers object to only the methods valid for the given mode.
 *  When mode is `undefined` (no mode specified), all handlers are exposed. */
export type ModeHandlers<T, M extends SelectionMode | undefined> =
  M extends 'single' ? SingleSelectionHandlers<T> :
  M extends 'range' ? RangeSelectionHandlers<T> :
  M extends 'multiple' ? MultipleSelectionHandlers<T> :
  SelectionHandlers<T>;

// ── Selection handlers ──────────────────────────────────────────────

/** All selection handlers. Returned when no mode is specified. */
export interface SelectionHandlers<T = unknown> {
  selectSingle: (day: CalendarDay<T>) => void;
  selectRange: (day: CalendarDay<T>) => void;
  selectMultiple: (day: CalendarDay<T>) => void;
  hoverRange: (day: CalendarDay<T>) => void;
  resetHover: () => void;
}

// ── Options ─────────────────────────────────────────────────────────

export interface CalendarOptions<T = unknown> {
  startOn?: MaybeRefOrGetter<DateInput | undefined>;
  minDate?: MaybeRefOrGetter<DateInput | undefined>;
  maxDate?: MaybeRefOrGetter<DateInput | undefined>;
  disabled?: MaybeRefOrGetter<Array<DateInput> | DisabledPredicate | undefined> | DisabledPredicate;
  firstDayOfWeek?: MaybeRefOrGetter<FirstDayOfWeek | undefined>;
  locale?: MaybeRefOrGetter<Locale | undefined>;
  preSelection?: MaybeRefOrGetter<Array<Date> | Date | undefined>;
  /** Days counted as weekend, as JS day numbers (0 = Sunday). Defaults to the locale's
   *  own weekend where the runtime reports one, otherwise `[0, 6]`. */
  weekendDays?: MaybeRefOrGetter<number[] | undefined>;
  /** What the calendar should treat as today: the default anchor for `startOn`, the day
   *  `isToday` marks, and the first year `useYearsList` produces. Defaults to `new Date()`.
   *  Pass the same value on the server and the client so a server-rendered calendar
   *  hydrates instead of being thrown away. */
  today?: MaybeRefOrGetter<DateInput | undefined>;
  meta?: (date: Date) => T;
}

export interface NormalizedCalendarOptions<T = unknown> {
  startOn: Date;
  minDate?: Date;
  maxDate?: Date;
  /** Set of "YYYY-MM-DD" day ID strings for O(1) disabled lookup. */
  disabledIds: Set<string>;
  /** Function-based disabled predicate. Called per-day when provided. */
  disabledFn?: DisabledPredicate;
  firstDayOfWeek: FirstDayOfWeek;
  locale?: Locale;
  preSelection: Date[];
  /** Days counted as weekend, as JS day numbers (0 = Sunday). */
  weekendDays: number[];
  /** Start of the day the calendar treats as today. */
  today: Date;
  meta: (date: Date) => T;
}

// ── Composable return types ─────────────────────────────────────────

/**
 * A `modelValue` the library can write to.
 *
 * A getter-only `computed()` satisfies `Ref<Date[]>` structurally — TypeScript does not check
 * `readonly` modifiers in assignability — so it used to be accepted and then fail at the first
 * write with "computed value is readonly", leaving internal and external state diverged.
 * Resolving such a ref to an error type instead turns that into a compile error at the call site.
 */
export type WritableModelValue<R> = R extends ComputedRef<unknown>
  ? R extends WritableComputedRef<unknown>
    ? R
    : { __vueUseCalendar: 'modelValue must be writable: pass a ref(), or computed({ get, set })' }
  : R;

export interface MonthlyOptions<
  M extends SelectionMode | undefined = undefined,
  T = unknown,
  MV extends Ref<Date[]> = Ref<Date[]>,
> {
  infinite?: boolean;
  fullWeeks?: boolean;
  mode?: M;
  /** Number of consecutive months to display simultaneously. Defaults to 1. */
  count?: number;
  /** Number of months to advance/retreat per navigation step. Defaults to 1. */
  step?: number;
  /** Minimum number of days in a range selection (inclusive of endpoints). Only applies to range mode. */
  minRange?: number;
  /** Maximum number of days in a range selection (inclusive of endpoints). Only applies to range mode. */
  maxRange?: number;
  /** Maximum number of selected days in multiple mode. */
  maxSelections?: number;
  /** Callback invoked whenever the selection changes. */
  onSelect?: (selectedDates: CalendarDay<T>[]) => void;
  /** Two-way binding: a writable `Ref<Date[]>` synced with the selection in both directions.
   *  A getter-only `computed()` is rejected — the library has to write to it. */
  modelValue?: WritableModelValue<MV>;
}

export interface WeeklyOptions<
  M extends SelectionMode | undefined = undefined,
  T = unknown,
  MV extends Ref<Date[]> = Ref<Date[]>,
> {
  infinite?: boolean;
  mode?: M;
  /** Number of consecutive weeks to display simultaneously. Defaults to 1. */
  count?: number;
  /** Number of weeks to advance/retreat per navigation step. Defaults to 1. */
  step?: number;
  /** Minimum number of days in a range selection (inclusive of endpoints). Only applies to range mode. */
  minRange?: number;
  /** Maximum number of days in a range selection (inclusive of endpoints). Only applies to range mode. */
  maxRange?: number;
  /** Maximum number of selected days in multiple mode. */
  maxSelections?: number;
  /** Callback invoked whenever the selection changes. */
  onSelect?: (selectedDates: CalendarDay<T>[]) => void;
  /** Two-way binding: a writable `Ref<Date[]>` synced with the selection in both directions.
   *  A getter-only `computed()` is rejected — the library has to write to it. */
  modelValue?: WritableModelValue<MV>;
}

export type FocusDirection = 'up' | 'down' | 'left' | 'right';

export interface MonthlyCalendarComposable<T = unknown, M extends SelectionMode | undefined = undefined> {
  currentMonthAndYear: Reactive<{ month: number; year: number }>;
  currentMonth: ComputedRef<Month<T>>;
  months: ComputedRef<Month<T>[]>;
  visibleMonths: ComputedRef<Month<T>[]>;
  days: ComputedRef<CalendarDay<T>[]>;
  pureDays: ComputedRef<CalendarDay<T>[]>;
  selectedDates: ComputedRef<CalendarDay<T>[]>;
  nextMonth: () => void;
  prevMonth: () => void;
  nextMonthEnabled: ComputedRef<boolean>;
  prevMonthEnabled: ComputedRef<boolean>;
  listeners: ModeHandlers<T, M>;
  /** Select a date. Idempotent — a date that is already selected stays selected. */
  selectDate: (date: Date) => void;
  /** Select a date, or deselect it if it is already selected — what a click on it would do. */
  toggleDate: (date: Date) => void;
  clearSelection: () => void;
  /** Currently focused day ID (keyboard navigation). */
  focusedDayId: Ref<string | null>;
  /** Move keyboard focus. left/right = ±1 day, up/down = ±7 days. */
  moveFocus: (direction: FocusDirection) => void;
  /** Move focus to today. */
  focusToday: () => void;
  /** Select the currently focused day. */
  selectFocused: () => void;
}

export interface WeeklyCalendarComposable<T = unknown, M extends SelectionMode | undefined = undefined> {
  currentWeek: ComputedRef<Week<T>>;
  currentWeekAndYear: Reactive<{ year: number; weekNumber: number }>;
  weeks: ComputedRef<Week<T>[]>;
  visibleWeeks: ComputedRef<Week<T>[]>;
  days: ComputedRef<CalendarDay<T>[]>;
  selectedDates: ComputedRef<CalendarDay<T>[]>;
  nextWeek: () => void;
  prevWeek: () => void;
  nextWeekEnabled: ComputedRef<boolean>;
  prevWeekEnabled: ComputedRef<boolean>;
  listeners: ModeHandlers<T, M>;
  /** Select a date. Idempotent — a date that is already selected stays selected. */
  selectDate: (date: Date) => void;
  /** Select a date, or deselect it if it is already selected — what a click on it would do. */
  toggleDate: (date: Date) => void;
  clearSelection: () => void;
  /** Currently focused day ID (keyboard navigation). */
  focusedDayId: Ref<string | null>;
  /** Move keyboard focus. left/right = ±1 day, up/down = ±7 days. */
  moveFocus: (direction: FocusDirection) => void;
  /** Move focus to today. */
  focusToday: () => void;
  /** Select the currently focused day. */
  selectFocused: () => void;
}

export interface CalendarComposables<T = unknown> {
  useMonthlyCalendar: <M extends SelectionMode | undefined = undefined, MV extends Ref<Date[]> = Ref<Date[]>>(
    opts?: MonthlyOptions<M, T, MV>) => MonthlyCalendarComposable<T, M>;
  useWeeklyCalendar: <M extends SelectionMode | undefined = undefined, MV extends Ref<Date[]> = Ref<Date[]>>(
    opts?: WeeklyOptions<M, T, MV>) => WeeklyCalendarComposable<T, M>;
  useWeekdays: (format?: MaybeRefOrGetter<WeekdayInputFormat>) => ComputedRef<string[]>;
  useMonthsList: (opts?: { format?: MaybeRefOrGetter<MonthInputFormat> }) => ComputedRef<string[]>;
  useYearsList: (opts?: YearsListOptions) => ComputedRef<string[]>;
}

export interface YearsListOptions {
  format?: MaybeRefOrGetter<YearInputFormat>;
  fromYear?: MaybeRefOrGetter<number>;
  toYear?: MaybeRefOrGetter<number>;
  amount?: MaybeRefOrGetter<number>;
}

/** Plain string array returned by static generator composables (useWeekdays, useYearsList, etc.). */
export type StringList = Array<string>;
