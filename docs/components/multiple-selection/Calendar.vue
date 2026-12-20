<script setup lang="ts">
import { computed } from 'vue';
import { useCalendar } from 'vue-use-calendar';

const props = withDefaults(defineProps<{
  maxSelections?: number;
  minSelections?: number;
}>(), { maxSelections: 5, minSelections: 0 });

const { useMonthlyCalendar, useWeekdays } = useCalendar({ minDate: new Date() });

const {
  currentMonth, gridLabel, prev, next, prevEnabled, nextEnabled,
  selectedDates, lastRejection, dayAttrs, dayHandlers, toggleDate, clearSelection,
} = useMonthlyCalendar({
  mode: 'multiple',
  maxSelections: props.maxSelections,
  minSelections: props.minSelections,
});

const weekdays = useWeekdays('iiiiii');

const error = computed(() => {
  const r = lastRejection.value;
  if (r?.reason === 'above-max-selections') { return `At most ${r.maxSelections} dates.`; }
  if (r?.reason === 'below-min-selections') { return `Keep at least ${r.minSelections} dates.`; }
  return null;
});

const fmt = (date: Date) => date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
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
      <button
        v-for="day in currentMonth.days"
        :key="day.id"
        class="day"
        v-bind="dayAttrs(day)"
        v-on="dayHandlers(day)"
      >
        {{ day.date.getDate() }}
      </button>
    </div>

    <p>{{ selectedDates.length }} / {{ props.maxSelections }} selected</p>
    <ul class="chips">
      <!-- Removing a chip is the same gesture as clicking the day: it goes through validation. -->
      <li
        v-for="day in selectedDates"
        :key="day.id"
      >
        {{ fmt(day.date) }}
        <button
          :aria-label="`Remove ${fmt(day.date)}`"
          @click="toggleDate(day.date)"
        >
          ×
        </button>
      </li>
    </ul>
    <p
      v-if="error"
      class="error"
      role="alert"
    >
      {{ error }}
    </p>
    <button
      class="link"
      :disabled="!selectedDates.length"
      @click="clearSelection"
    >
      Clear all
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
  max-width: 19.25rem;
  text-align: center;
}
header { display: flex; align-items: center; justify-content: space-between; }
header h3 { margin: 0; font-size: 1rem; }
header button { width: 2rem; height: 2rem; border: 1px solid #8884; border-radius: 6px; cursor: pointer; }
header button:disabled { opacity: 0.3; cursor: not-allowed; }

.grid { display: grid; grid-template-columns: repeat(7, 2.75rem); gap: 2px 0; }
.weekday { font-size: 0.75rem; opacity: 0.6; }
.day { height: 2.75rem; border-radius: 50%; cursor: pointer; }
.day:hover { background: var(--accent-soft); }
[data-today] { font-weight: 700; color: var(--accent); }
[data-outside-view] { opacity: 0.4; }
[data-selected] { background: var(--accent); color: #fff; }
[data-disabled] { opacity: 0.25; cursor: not-allowed; }

.chips { display: flex; flex-wrap: wrap; gap: 0.35rem; justify-content: center; margin: 0; padding: 0; list-style: none; }
.chips li { padding: 0.15rem 0.25rem 0.15rem 0.6rem; border-radius: 99px; background: var(--accent-soft); font-size: 0.8rem; }
.chips button { padding: 0 0.35rem; cursor: pointer; }
.error { color: #d33; font-size: 0.85rem; }
.link { color: var(--accent); font-weight: 600; cursor: pointer; }
.link:disabled { opacity: 0.4; cursor: default; }
</style>
