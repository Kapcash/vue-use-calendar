<script setup lang="ts">
import { computed } from 'vue';
import { differenceInCalendarDays } from 'date-fns';
import { useCalendar, type SelectionRejection } from 'vue-use-calendar';

const props = withDefaults(defineProps<{
  minRange?: number;
  maxRange?: number;
  disableWeekends?: boolean;
}>(), { minRange: undefined, maxRange: undefined, disableWeekends: false });

const { useMonthlyCalendar, useWeekdays } = useCalendar({
  minDate: new Date(),
  // A getter returning a predicate (or nothing), so the rule can be switched on and off live.
  disabled: () => (props.disableWeekends ? (date: Date) => date.getDay() % 6 === 0 : undefined),
});

const {
  currentMonth, gridLabel, prev, next, prevEnabled, nextEnabled,
  selectedDates, lastRejection, dayAttrs, dayHandlers, clearSelection,
} = useMonthlyCalendar({
  mode: 'range',
  minRange: props.minRange,
  maxRange: props.maxRange,
});

const weekdays = useWeekdays('iiiiii');

const fmt = (date: Date) => date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

const summary = computed(() => {
  // In range mode `selectedDates` holds the endpoints; the days between are `data-in-range`.
  const [start, end] = selectedDates.value;
  if (!start) { return 'Pick a start date'; }
  if (!end) { return `${fmt(start.date)} → pick an end date`; }
  return `${fmt(start.date)} → ${fmt(end.date)} (${differenceInCalendarDays(end.date, start.date) + 1} days)`;
});

const messages: Record<SelectionRejection['reason'], string> = {
  'disabled': 'That day cannot be selected.',
  'unavailable': 'That day is not available.',
  'readonly': 'This calendar is read-only.',
  'deselect-prevented': 'A date is required.',
  'range-blocked': 'A range cannot span a disabled day.',
  'below-min-range': `Pick at least ${props.minRange} days.`,
  'above-max-range': `Pick at most ${props.maxRange} days.`,
  'above-max-selections': 'Too many dates.',
  'below-min-selections': 'Too few dates.',
};
</script>

<template>
  <div class="calendar">
    <header>
      <button
        :disabled="!prevEnabled"
        aria-label="Previous month"
        @click="prev"
      >
        ‹
      </button>
      <h3>{{ gridLabel }}</h3>
      <button
        :disabled="!nextEnabled"
        aria-label="Next month"
        @click="next"
      >
        ›
      </button>
    </header>

    <div class="grid">
      <span
        v-for="wd in weekdays"
        :key="wd.dayOfWeek"
        class="weekday"
      >{{ wd.label }}</span>
      <!-- In range mode `dayHandlers` also carries onMouseenter/onMouseleave for the hover preview. -->
      <button
        v-for="day in currentMonth.days"
        :key="day.id"
        class="day"
        v-bind="{ ...dayAttrs(day), ...dayHandlers(day) }"
      >
        {{ day.date.getDate() }}
      </button>
    </div>

    <p>{{ summary }}</p>
    <p
      v-if="lastRejection"
      class="error"
      role="alert"
    >
      {{ messages[lastRejection.reason] }}
    </p>
    <button
      class="link"
      :disabled="!selectedDates.length"
      @click="clearSelection"
    >
      Clear
    </button>
  </div>
</template>

<style scoped>
.calendar {
  --accent: var(--vp-c-brand-1, #3e63dd);
  --accent-soft: var(--vp-c-brand-soft, #3e63dd24);
  display: inline-flex;
  flex-direction: column;
  gap: 0.75rem;
  text-align: center;
}
header { display: flex; align-items: center; justify-content: space-between; }
header h3 { margin: 0; font-size: 1rem; }
header button { width: 2rem; height: 2rem; border: 1px solid #8884; border-radius: 6px; cursor: pointer; }
header button:disabled { opacity: 0.3; cursor: not-allowed; }
.error { color: #d33; font-size: 0.85rem; }
.link { color: var(--accent); font-weight: 600; cursor: pointer; }
.link:disabled { opacity: 0.4; cursor: default; }

.grid { display: grid; grid-template-columns: repeat(7, 2.75rem); row-gap: 2px; }
.weekday { font-size: 0.75rem; opacity: 0.6; }
.day { height: 2.75rem; cursor: pointer; }
[data-today] { font-weight: 700; color: var(--accent); }
[data-outside-view] { opacity: 0.4; }
[data-disabled] { opacity: 0.25; cursor: not-allowed; }

/* The range: endpoints, the days between, and the live preview while hovering. */
[data-in-range],
[data-hovered] { background: var(--accent-soft); }
[data-selected] { background: var(--accent); color: #fff; border-radius: 8px; }
[data-range-start] { border-radius: 8px 0 0 8px; }
[data-range-end] { border-radius: 0 8px 8px 0; }
</style>
