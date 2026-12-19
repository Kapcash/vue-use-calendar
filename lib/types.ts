import { Locale } from "date-fns";
import type { AvailabilityRules, DayAvailability, DisabledReason } from "./utils/date";
import { ComputedRef, MaybeRefOrGetter, Ref, WritableComputedRef } from "vue";
import type { UnwrapNestedRefs } from "vue";

type Reactive<T> = UnwrapNestedRefs<T>;

// ── Date Input ──────────────────────────────────────────────────────

export type DateInput = Date | string;

/** Predicate form of the `disabled` option: called per day. */
export type DisabledPredicate = (date: Date) => boolean;

export type { AvailabilityRules, DayAvailability, DisabledReason };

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
  inRange: boolean;
  /** Out of bounds or explicitly disabled: not selectable, and skipped by keyboard focus. */
  disabled: boolean;
  /** Present but not selectable — a booked date. Stays focusable, and is announced with
   *  `aria-disabled` so a screen-reader user can reach it and discover why. */
  unavailable: boolean;
  /** Which rule blocked the day, or undefined when it is selectable. */
  disabledReason?: DisabledReason;
  isRangeStart: boolean;
  isRangeEnd: boolean;
}

/** Function that returns a shared CalendarDayState for a given day ID. */
export type StateProvider = (id: CalendarDayId, availability: DayAvailability) => CalendarDayState;

export type CalendarDayId = string;

export interface CalendarDay<T = unknown> {
  /** The underlying Date (immutable, treat as read-only) */
  readonly date: Date;
  /** Stable identity key, e.g. "2026-05-10" */
  readonly id: CalendarDayId;
  /** Reactive UI state */
  readonly state: CalendarDayState;
  /** Whether this day is from an adjacent month (for full-week displays) */
  readonly isPadding: boolean;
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

/** One row of a month grid. */
export interface MonthWeek<T = unknown> {
  /** The week number of this row, under the calendar's own numbering scheme. */
  readonly weekNumber: number;
  readonly days: CalendarDay<T>[];
}

export interface Month<T = unknown> {
  readonly id: MonthId;
  readonly month: number; // 0-11
  readonly year: number;
  /** Every day in the grid, padding included, in order. */
  readonly days: CalendarDay<T>[];
  /** The same days split into week rows — what an ARIA grid needs. */
  readonly weeks: MonthWeek<T>[];
}

export interface Week<T = unknown> {
  readonly id: WeekId;
  readonly weekNumber: number;
  /** The month the week *starts* in. A week can span two, so the old `month` — the month
   *  of day 0 under another name — was silently wrong for half of those. */
  readonly startMonth: number;
  /** The week-year, matching `id` and `currentWeekAndYear.year`. */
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

// ── Selection handlers ──────────────────────────────────────────────

/** All selection handlers. Returned when no mode is specified. */
export interface SelectionHandlers<T = unknown> {
  selectSingle: (day: CalendarDay<T>) => void;
  selectRange: (day: CalendarDay<T>) => void;
  selectMultiple: (day: CalendarDay<T>) => void;
  hoverRange: (day: CalendarDay<T>) => void;
  resetHover: () => void;
}

/** A named selection shortcut. */
export interface SelectionPreset {
  label: string;
  /** The dates it selects, or a function returning them — use the function form for
   *  anything relative to today, so it is resolved at the moment it is applied. */
  value: Date[] | (() => Date[]);
}

/** Attributes for one day cell: data attributes for styling and state, plus the three
 *  ARIA attributes that encode state the consumer cannot recompute cheaply. */
export interface DayAttributes {
  'data-day': CalendarDayId;
  'data-selected'?: true;
  'data-disabled'?: true;
  'data-unavailable'?: true;
  'data-disabled-reason'?: DisabledReason;
  'data-in-range'?: true;
  'data-range-start'?: true;
  'data-range-end'?: true;
  'data-hovered'?: true;
  'data-today'?: true;
  'data-weekend'?: true;
  'data-outside-view'?: true;
  'data-focused'?: true;
  'aria-selected': boolean;
  'aria-disabled'?: true;
  tabindex: 0 | -1;
}

/** Why a selection gesture was refused. Every refusal used to be a bare `return`, so a
 *  consumer could not tell the user "minimum stay is 3 nights" — or anything at all. */
export type SelectionRejection =
  | { reason: 'readonly'; day: CalendarDayId }
  | { reason: 'disabled'; day: CalendarDayId }
  | { reason: 'unavailable'; day: CalendarDayId }
  | { reason: 'deselect-prevented'; day: CalendarDayId }
  | { reason: 'range-blocked'; day: CalendarDayId; blocked: CalendarDayId }
  | { reason: 'below-min-range'; day: CalendarDayId; length: number; minRange: number }
  | { reason: 'above-max-range'; day: CalendarDayId; length: number; maxRange: number }
  | { reason: 'above-max-selections'; day: CalendarDayId; maxSelections: number }
  | { reason: 'below-min-selections'; day: CalendarDayId; minSelections: number };

/** Options shared by both sub-composables. */
export interface SelectionOptions<T = unknown> {
  /** Minimum number of days in a range selection (inclusive of endpoints). Range mode only. */
  minRange?: number;
  /** Maximum number of days in a range selection (inclusive of endpoints). Range mode only. */
  maxRange?: number;
  /** Maximum number of selected days in multiple mode. */
  maxSelections?: number;
  /** Minimum number of selected days in multiple mode: deselecting below it is refused. */
  minSelections?: number;
  /** Refuse clicks that would deselect an already-selected day, so a required date field
   *  cannot be emptied by a stray click. */
  preventDeselect?: boolean;
  /** Display-only: every selection gesture is refused with reason `readonly`. */
  readonly?: boolean;
  /** Allow a range whose interior contains a blocked day. Off by default — a guest should
   *  not be able to book Monday to Friday straight through a full Wednesday. */
  allowNonContiguousRanges?: boolean;
  /** Named shortcuts — "Last 7 days", "This month". The value may be a function, so a
   *  relative preset is resolved when it is applied rather than when it is declared. */
  presets?: SelectionPreset[];
  /** Called whenever a gesture is refused, with the reason. */
  onReject?: (rejection: SelectionRejection) => void;
  /** Callback invoked whenever the selection changes. */
  onSelect?: (selectedDates: CalendarDay<T>[]) => void;
}

// ── Options ─────────────────────────────────────────────────────────

export interface CalendarOptions<T = unknown> {
  initialDate?: MaybeRefOrGetter<DateInput | undefined>;
  minDate?: MaybeRefOrGetter<DateInput | undefined>;
  maxDate?: MaybeRefOrGetter<DateInput | undefined>;
  disabled?: MaybeRefOrGetter<Array<DateInput> | DisabledPredicate | undefined> | DisabledPredicate;
  /** Dates that exist but cannot be chosen — booked, sold out, already taken. Unlike
   *  `disabled` these stay reachable by keyboard and are announced with `aria-disabled`,
   *  which is what WCAG expects: a user must be able to find out *why* a date is refused.
   *  Accepts the same forms as `disabled`. */
  unavailable?: MaybeRefOrGetter<Array<DateInput> | DisabledPredicate | undefined> | DisabledPredicate;
  firstDayOfWeek?: MaybeRefOrGetter<FirstDayOfWeek | undefined>;
  locale?: MaybeRefOrGetter<Locale | undefined>;
  preSelection?: MaybeRefOrGetter<Array<Date> | Date | undefined>;
  /** Days counted as weekend, as JS day numbers (0 = Sunday). Defaults to the locale's
   *  own weekend where the runtime reports one, otherwise `[0, 6]`. */
  weekendDays?: MaybeRefOrGetter<number[] | undefined>;
  /** What the calendar should treat as today: the default anchor for `initialDate`, the day
   *  `isToday` marks, and the first year `useYearsList` produces. Defaults to `new Date()`.
   *  Pass the same value on the server and the client so a server-rendered calendar
   *  hydrates instead of being thrown away. */
  today?: MaybeRefOrGetter<DateInput | undefined>;
  /** Text direction. Only affects keyboard navigation: in `rtl` the Left and Right arrows
   *  swap, which is the one RTL concern that is state rather than styling. */
  direction?: MaybeRefOrGetter<TextDirection | undefined>;
  meta?: (date: Date) => T;
}

export interface NormalizedCalendarOptions<T = unknown> {
  initialDate: Date;
  minDate?: Date;
  maxDate?: Date;
  /** Set of "YYYY-MM-DD" day ID strings for O(1) disabled lookup. */
  disabledIds: Set<string>;
  /** Function-based disabled predicate. Called per-day when provided. */
  disabledFn?: DisabledPredicate;
  /** Set of "YYYY-MM-DD" day ID strings that are present but not selectable. */
  unavailableIds: Set<string>;
  /** Function-based unavailable predicate. Called per-day when provided. */
  unavailableFn?: DisabledPredicate;
  /** The six rules above as one memoised object. Day generation reads this once per day,
   *  so rebuilding it per read showed up directly in month-generation time. */
  availabilityRules: AvailabilityRules;
  firstDayOfWeek: FirstDayOfWeek;
  locale?: Locale;
  preSelection: Date[];
  /** Days counted as weekend, as JS day numbers (0 = Sunday). */
  weekendDays: number[];
  /** Start of the day the calendar treats as today. */
  today: Date;
  /** Resolved text direction. */
  direction: TextDirection;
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
> extends SelectionOptions<T> {
  /** @deprecated No effect since 1.0: bounds come from `minDate`/`maxDate`. */
  infinite?: boolean;
  fullWeeks?: boolean;
  /** Always render six week rows, so the grid's height does not change on navigation. */
  fixedWeeks?: boolean;
  mode?: M;
  /** Number of consecutive months to display simultaneously. Defaults to 1. */
  visibleMonths?: number;
  /** Number of months to advance/retreat per navigation step. Defaults to 1. */
  monthsPerStep?: number;
  /** Two-way binding: a writable `Ref<Date[]>` synced with the selection in both directions.
   *  A getter-only `computed()` is rejected — the library has to write to it. */
  modelValue?: WritableModelValue<MV>;
}

export interface WeeklyOptions<
  M extends SelectionMode | undefined = undefined,
  T = unknown,
  MV extends Ref<Date[]> = Ref<Date[]>,
> extends SelectionOptions<T> {
  /** @deprecated No effect since 1.0: bounds come from `minDate`/`maxDate`. */
  infinite?: boolean;
  mode?: M;
  /** Number of consecutive weeks to display simultaneously. Defaults to 1. */
  visibleWeeks?: number;
  /** Number of weeks to advance/retreat per navigation step. Defaults to 1. */
  weeksPerStep?: number;
  /** Two-way binding: a writable `Ref<Date[]>` synced with the selection in both directions.
   *  A getter-only `computed()` is rejected — the library has to write to it. */
  modelValue?: WritableModelValue<MV>;
}

/** Text direction, for the one RTL concern that is state rather than styling. */
export type TextDirection = 'ltr' | 'rtl';

/** Everywhere focus can be moved, following the ARIA grid pattern. */
export type FocusDirection =
  | 'up' | 'down' | 'left' | 'right'
  | 'week-start' | 'week-end'
  | 'period-prev' | 'period-next'
  | 'year-prev' | 'year-next';

export interface MonthlyCalendarComposable<T = unknown, M extends SelectionMode | undefined = undefined> {
  currentMonthAndYear: Reactive<{ month: number; year: number }>;
  currentMonth: ComputedRef<Month<T>>;
  months: ComputedRef<Month<T>[]>;
  visibleMonths: ComputedRef<Month<T>[]>;
  days: ComputedRef<CalendarDay<T>[]>;
  /** Every rendered day, padding included — what the grid iterates. */
  gridDays: ComputedRef<CalendarDay<T>[]>;
  selectedDates: ComputedRef<CalendarDay<T>[]>;
  nextMonth: () => void;
  prevMonth: () => void;
  nextMonthEnabled: ComputedRef<boolean>;
  prevMonthEnabled: ComputedRef<boolean>;
  /** Period-neutral aliases, so one component can drive the monthly or the weekly view. */
  next: () => void;
  prev: () => void;
  nextEnabled: ComputedRef<boolean>;
  prevEnabled: ComputedRef<boolean>;
  /** Bring `date` into view. Clamped to `minDate`/`maxDate`. */
  goToDate: (date: Date) => void;
  /** Bring the calendar's notion of today into view. */
  goToToday: () => void;
  /** The resolved week start, so it does not have to be threaded back in as a prop. */
  firstDayOfWeek: ComputedRef<FirstDayOfWeek>;
  /** Data and ARIA attributes for one day cell: `v-bind="dayAttrs(day)"`. */
  dayAttrs: (day: CalendarDay<T>) => DayAttributes;
  /** The configured presets, as given. */
  presets: SelectionPreset[];
  /** Apply a preset by object or by label. Unknown labels are ignored. The dates go
   *  through the same validation as a click, so a preset cannot select a blocked day. */
  applyPreset: (preset: SelectionPreset | string) => void;
  /** The visible period as a localised string, for the grid's accessible name and for the
   *  polite live region that announces navigation. */
  gridLabel: ComputedRef<string>;
  /** The resolved selection mode, read back for a component that forwards it. */
  mode: M;
  /** Select a day, whatever the mode. This replaced the old `listeners` bag: there is one
   *  way to select, and a component whose `mode` is a runtime prop no longer needs a cast
   *  to call it. */
  select: (day: CalendarDay<T>) => void;
  /** The individual gestures, for a consumer that wants one explicitly rather than
   *  whatever `mode` dictates. These were the contents of the old `listeners` bag. */
  selectSingle: (day: CalendarDay<T>) => void;
  selectRange: (day: CalendarDay<T>) => void;
  selectMultiple: (day: CalendarDay<T>) => void;
  /** Preview a range from the anchor to this day. A no-op outside range mode. */
  hoverRange: (day: CalendarDay<T>) => void;
  /** Clear the range preview. A no-op outside range mode. */
  resetHover: () => void;
  /** DOM event handlers for one day cell: `v-on="dayHandlers(day)"`. */
  dayHandlers: (day: CalendarDay<T>) => { onClick: () => void; onMouseenter?: () => void; onMouseleave?: () => void };
  /** The most recent refused gesture, with the reason, or null. */
  lastRejection: Ref<SelectionRejection | null>;
  /** Select a date. Idempotent — a date that is already selected stays selected. */
  selectDate: (date: Date) => void;
  /** Select a date, or deselect it if it is already selected — what a click on it would do. */
  toggleDate: (date: Date) => void;
  clearSelection: () => void;
  /** Currently focused day ID (keyboard navigation). */
  focusedDayId: Ref<string | null>;
  /** Move keyboard focus. Arrows move by day or week; Home/End, PageUp/PageDown and their
   *  Shift variants follow the ARIA grid pattern. Focus never leaves the visible window:
   *  a move that needs a different period navigates there first. */
  moveFocus: (direction: FocusDirection) => void;
  /** Move focus to the calendar's own notion of today, bringing it into view. */
  focusToday: () => void;
  /** Toggle selection on the focused day, as a click would. */
  selectFocused: () => void;
  /** Bind once on the grid element: `@keydown="onKeydown"`. */
  onKeydown: (event: KeyboardEvent) => void;
}

export interface WeeklyCalendarComposable<T = unknown, M extends SelectionMode | undefined = undefined> {
  currentWeek: ComputedRef<Week<T>>;
  currentWeekAndYear: Reactive<{ weekNumber: number; year: number }>;
  weeks: ComputedRef<Week<T>[]>;
  visibleWeeks: ComputedRef<Week<T>[]>;
  days: ComputedRef<CalendarDay<T>[]>;
  /** Identical to `days`: a week has no padding. Present so one component can render
   *  either composable. */
  gridDays: ComputedRef<CalendarDay<T>[]>;
  selectedDates: ComputedRef<CalendarDay<T>[]>;
  nextWeek: () => void;
  prevWeek: () => void;
  nextWeekEnabled: ComputedRef<boolean>;
  prevWeekEnabled: ComputedRef<boolean>;
  /** Period-neutral aliases, so one component can drive the monthly or the weekly view. */
  next: () => void;
  prev: () => void;
  nextEnabled: ComputedRef<boolean>;
  prevEnabled: ComputedRef<boolean>;
  /** Bring `date` into view. Clamped to `minDate`/`maxDate`. */
  goToDate: (date: Date) => void;
  /** Bring the calendar's notion of today into view. */
  goToToday: () => void;
  /** The resolved week start, so it does not have to be threaded back in as a prop. */
  firstDayOfWeek: ComputedRef<FirstDayOfWeek>;
  /** Data and ARIA attributes for one day cell: `v-bind="dayAttrs(day)"`. */
  dayAttrs: (day: CalendarDay<T>) => DayAttributes;
  /** The configured presets, as given. */
  presets: SelectionPreset[];
  /** Apply a preset by object or by label. Unknown labels are ignored. The dates go
   *  through the same validation as a click, so a preset cannot select a blocked day. */
  applyPreset: (preset: SelectionPreset | string) => void;
  /** The visible period as a localised string, for the grid's accessible name and for the
   *  polite live region that announces navigation. */
  gridLabel: ComputedRef<string>;
  /** The resolved selection mode, read back for a component that forwards it. */
  mode: M;
  /** Select a day, whatever the mode. This replaced the old `listeners` bag: there is one
   *  way to select, and a component whose `mode` is a runtime prop no longer needs a cast
   *  to call it. */
  select: (day: CalendarDay<T>) => void;
  /** The individual gestures, for a consumer that wants one explicitly rather than
   *  whatever `mode` dictates. These were the contents of the old `listeners` bag. */
  selectSingle: (day: CalendarDay<T>) => void;
  selectRange: (day: CalendarDay<T>) => void;
  selectMultiple: (day: CalendarDay<T>) => void;
  /** Preview a range from the anchor to this day. A no-op outside range mode. */
  hoverRange: (day: CalendarDay<T>) => void;
  /** Clear the range preview. A no-op outside range mode. */
  resetHover: () => void;
  /** DOM event handlers for one day cell: `v-on="dayHandlers(day)"`. */
  dayHandlers: (day: CalendarDay<T>) => { onClick: () => void; onMouseenter?: () => void; onMouseleave?: () => void };
  /** The most recent refused gesture, with the reason, or null. */
  lastRejection: Ref<SelectionRejection | null>;
  /** Select a date. Idempotent — a date that is already selected stays selected. */
  selectDate: (date: Date) => void;
  /** Select a date, or deselect it if it is already selected — what a click on it would do. */
  toggleDate: (date: Date) => void;
  clearSelection: () => void;
  /** Currently focused day ID (keyboard navigation). */
  focusedDayId: Ref<string | null>;
  /** Move keyboard focus. Arrows move by day or week; Home/End, PageUp/PageDown and their
   *  Shift variants follow the ARIA grid pattern. Focus never leaves the visible window:
   *  a move that needs a different period navigates there first. */
  moveFocus: (direction: FocusDirection) => void;
  /** Move focus to the calendar's own notion of today, bringing it into view. */
  focusToday: () => void;
  /** Toggle selection on the focused day, as a click would. */
  selectFocused: () => void;
  /** Bind once on the grid element: `@keydown="onKeydown"`. */
  onKeydown: (event: KeyboardEvent) => void;
}

export interface CalendarComposables<T = unknown> {
  useMonthlyCalendar: <M extends SelectionMode | undefined = undefined, MV extends Ref<Date[]> = Ref<Date[]>>(
    opts?: MonthlyOptions<M, T, MV>) => MonthlyCalendarComposable<T, M>;
  useWeeklyCalendar: <M extends SelectionMode | undefined = undefined, MV extends Ref<Date[]> = Ref<Date[]>>(
    opts?: WeeklyOptions<M, T, MV>) => WeeklyCalendarComposable<T, M>;
  useWeekdays: (format?: MaybeRefOrGetter<WeekdayInputFormat>) => ComputedRef<WeekdayItem[]>;
  useMonthsList: (opts?: MonthsListOptions) => ComputedRef<MonthListItem[]>;
  useYearsList: (opts?: YearsListOptions) => ComputedRef<YearListItem[]>;
}

export interface YearsListOptions {
  format?: MaybeRefOrGetter<YearInputFormat>;
  fromYear?: MaybeRefOrGetter<number>;
  toYear?: MaybeRefOrGetter<number>;
  amount?: MaybeRefOrGetter<number>;
  /** Size of one block in a paged year grid, e.g. 12 for a decade view. */
  pageSize?: MaybeRefOrGetter<number>;
  /** Which block to show, relative to the one containing `fromYear`. Needs `pageSize`. */
  page?: MaybeRefOrGetter<number>;
}

export interface MonthsListOptions {
  format?: MaybeRefOrGetter<MonthInputFormat>;
  /** The year the months belong to, which decides `isCurrent` and `disabled`.
   *  Defaults to the calendar's current year. */
  year?: MaybeRefOrGetter<number>;
}

/** One entry of a month picker. */
export interface MonthListItem {
  label: string;
  /** 0-11 */
  month: number;
  year: number;
  /** First of the month: pass straight to `goToDate`. */
  date: Date;
  /** True when this is the month the calendar considers today to be in. */
  isCurrent: boolean;
  /** True when the whole month lies outside `minDate`/`maxDate`. */
  disabled: boolean;
}

/** One entry of a year picker. */
export interface YearListItem {
  label: string;
  year: number;
  /** 1 January of that year: pass straight to `goToDate`. */
  date: Date;
  isCurrent: boolean;
  /** True when the whole year lies outside `minDate`/`maxDate`. */
  disabled: boolean;
}

/** One weekday header. */
export interface WeekdayItem {
  /** The formatted name, in the requested format. */
  label: string;
  /** The full weekday name, for `<th abbr="...">` — a header announcing "M" is unusable. */
  abbr: string;
  /** 0 = Sunday … 6 = Saturday */
  dayOfWeek: number;
  isWeekend: boolean;
}

/** Plain string array returned by static generator composables (useWeekdays, useYearsList, etc.). */
export type StringList = Array<string>;
