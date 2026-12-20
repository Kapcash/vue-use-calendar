<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { useCalendar, type CalendarDay, type FirstDayOfWeek } from 'vue-use-calendar';

const props = withDefaults(defineProps<{
  firstDayOfWeek?: FirstDayOfWeek;
  minDate?: string;
  maxDate?: string;
  fullWeeks?: boolean;
  fixedWeeks?: boolean;
}>(), { firstDayOfWeek: 1, minDate: undefined, maxDate: undefined, fullWeeks: true, fixedWeeks: false });

// Global options accept getters, so the calendar follows these props live.
const { useMonthlyCalendar, useWeekdays } = useCalendar({
  firstDayOfWeek: () => props.firstDayOfWeek,
  minDate: () => props.minDate,
  maxDate: () => props.maxDate,
});

// Sub-composable options are read once, when the calendar is created.
const {
  currentMonth, gridLabel, firstDayOfWeek,
  prev, next, prevEnabled, nextEnabled,
  selectedDates, dayAttrs, dayHandlers, onKeydown, focusedDayId,
} = useMonthlyCalendar({ fullWeeks: props.fullWeeks, fixedWeeks: props.fixedWeeks });

const weekdays = useWeekdays('iiiiii');

// The library tracks which day has focus; moving real DOM focus is the template's job.
const grid = ref<HTMLElement>();
watch(focusedDayId, async (id) => {
  await nextTick();
  grid.value?.querySelector<HTMLElement>(`[data-day="${id}"]:not([data-outside-view])`)?.focus();
});

/** Without `fullWeeks` the first day must start in its own weekday column. */
const column = (day: CalendarDay) => ((day.dayOfWeek - firstDayOfWeek.value + 7) % 7) + 1;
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
      <h3 aria-live="polite">
        {{ gridLabel }}
      </h3>
      <button
        :disabled="!nextEnabled"
        aria-label="Next month"
        @click="next"
      >
        ›
      </button>
    </header>

    <div
      ref="grid"
      class="grid"
      role="grid"
      :aria-label="gridLabel"
      @keydown="onKeydown"
    >
      <div role="row">
        <span
          v-for="wd in weekdays"
          :key="wd.dayOfWeek"
          role="columnheader"
          :abbr="wd.abbr"
        >
          {{ wd.label }}
        </span>
      </div>
      <div
        v-for="(week, w) in currentMonth.weeks"
        :key="w"
        role="row"
      >
        <button
          v-for="(day, d) in week.days"
          :key="day.id"
          role="gridcell"
          :style="w === 0 && d === 0 ? { gridColumnStart: column(day) } : undefined"
          v-bind="dayAttrs(day)"
          v-on="dayHandlers(day)"
        >
          {{ day.date.getDate() }}
        </button>
      </div>
    </div>

    <p>Selected: {{ selectedDates[0]?.date.toDateString() ?? 'nothing yet' }}</p>
  </div>
</template>

<style scoped>
.calendar {
  --accent: var(--vp-c-brand-1, #3e63dd);
  --accent-soft: var(--vp-c-brand-soft, #3e63dd24);
  display: inline-flex;
  flex-direction: column;
  gap: 0.75rem;
}
header { display: flex; align-items: center; justify-content: space-between; }
header h3 { margin: 0; font-size: 1rem; }
header button { width: 2rem; height: 2rem; border: 1px solid #8884; border-radius: 6px; cursor: pointer; }
header button:disabled { opacity: 0.3; cursor: not-allowed; }
p { margin: 0; text-align: center; font-size: 0.9rem; }

.grid { display: grid; grid-template-columns: repeat(7, 2.75rem); gap: 2px; }
[role='row'] { display: contents; }
[role='columnheader'] { padding: 0.25rem 0; text-align: center; font-size: 0.75rem; opacity: 0.6; }
[role='gridcell'] { height: 2.75rem; border-radius: 8px; cursor: pointer; }
[role='gridcell']:hover { background: var(--accent-soft); }
[role='gridcell']:focus-visible { outline: 2px solid var(--accent); }

/* Every state is a data attribute from `dayAttrs`: style them with plain CSS. */
[data-today] { font-weight: 700; color: var(--accent); }
[data-outside-view] { opacity: 0.4; }
[data-selected] { background: var(--accent); color: #fff; }
[data-disabled] { opacity: 0.25; cursor: not-allowed; }
</style>
