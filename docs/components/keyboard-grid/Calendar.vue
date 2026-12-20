<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { addDays } from 'date-fns';
import { useCalendar, type TextDirection } from 'vue-use-calendar';

const props = withDefaults(defineProps<{ direction?: TextDirection }>(), { direction: 'ltr' });

const today = new Date();

const { useMonthlyCalendar, useWeekdays } = useCalendar({
  minDate: addDays(today, -20),
  maxDate: addDays(today, 60),
  // Disabled days are skipped by the arrows; unavailable ones are reachable and announced.
  disabled: (date: Date) => date.getDay() === 0,
  unavailable: [addDays(today, 2), addDays(today, 9)],
  direction: () => props.direction,
});

const {
  currentMonth, gridLabel, prev, next, prevEnabled, nextEnabled,
  dayAttrs, dayHandlers, onKeydown, focusedDayId, focusToday, selectedDates, lastRejection,
} = useMonthlyCalendar();

const weekdays = useWeekdays('iii');

// The library decides which day holds focus; the template moves real DOM focus there.
const grid = ref<HTMLElement>();
watch(focusedDayId, async (id) => {
  await nextTick();
  grid.value?.querySelector<HTMLElement>(`[data-day="${id}"]:not([data-outside-view])`)?.focus();
});

const label = (date: Date) => date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
</script>

<template>
  <div
    class="calendar"
    :dir="props.direction"
  >
    <header>
      <button
        :disabled="!prevEnabled"
        aria-label="Previous month"
        @click="prev"
      >
        ‹
      </button>
      <h3 id="kg-label">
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

    <!-- Announces the month whenever it changes, whether by click or by keyboard. -->
    <div
      class="sr-only"
      aria-live="polite"
    >
      {{ gridLabel }}
    </div>

    <table
      ref="grid"
      role="grid"
      aria-labelledby="kg-label"
      @keydown="onKeydown"
    >
      <thead>
        <tr>
          <th
            v-for="wd in weekdays"
            :key="wd.dayOfWeek"
            scope="col"
            :abbr="wd.abbr"
          >
            {{ wd.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(week, w) in currentMonth.weeks"
          :key="w"
        >
          <!-- The cell is the focusable element; dayAttrs gives it aria-selected, aria-disabled
               and the roving tabindex. Enter and Space are handled by onKeydown. -->
          <td
            v-for="day in week.days"
            :key="day.id"
            role="gridcell"
            :aria-label="label(day.date)"
            v-bind="dayAttrs(day)"
            v-on="dayHandlers(day)"
          >
            {{ day.date.getDate() }}
          </td>
        </tr>
      </tbody>
    </table>

    <p>
      Focus: <code>{{ focusedDayId ?? '—' }}</code> ·
      Selected: <code>{{ selectedDates[0]?.id ?? '—' }}</code>
      <span
        v-if="lastRejection"
        role="alert"
      > · refused: <code>{{ lastRejection.reason }}</code></span>
    </p>
    <button
      class="link"
      @click="focusToday"
    >
      Focus today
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
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

table { display: table; margin: 0; border-collapse: collapse; }
th, td, tr { padding: 0; border: 0; background: none; }
th { padding: 0.25rem 0; font-size: 0.75rem; font-weight: 400; opacity: 0.6; }
td { width: 2.75rem; height: 2.75rem; border-radius: 8px; cursor: pointer; }
td:hover { background: var(--accent-soft); }
td:focus-visible { outline: 3px solid var(--accent); outline-offset: -3px; }

[data-today] { font-weight: 700; color: var(--accent); }
[data-outside-view] { opacity: 0.4; }
[data-selected] { background: var(--accent); color: #fff; }
[data-disabled] { opacity: 0.2; cursor: not-allowed; }
[data-unavailable] { text-decoration: line-through; color: #c33; }

p { margin: 0; font-size: 0.8rem; }
.link { color: var(--accent); font-weight: 600; cursor: pointer; }
</style>
