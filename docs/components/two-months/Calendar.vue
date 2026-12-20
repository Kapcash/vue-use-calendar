<script setup lang="ts">
import { computed } from 'vue';
import { addDays, endOfMonth, nextSaturday } from 'date-fns';
import { useCalendar, type CalendarDay, type Month } from 'vue-use-calendar';

const props = withDefaults(defineProps<{ monthsPerStep?: number }>(), { monthsPerStep: 1 });

const { useMonthlyCalendar, useWeekdays } = useCalendar({ minDate: new Date() });

const {
  visibleMonths, gridLabel, prev, next, prevEnabled, nextEnabled,
  selectedDates, presets, applyPreset, dayAttrs, dayHandlers,
} = useMonthlyCalendar({
  mode: 'range',
  visibleMonths: 2,
  monthsPerStep: props.monthsPerStep,
  // Functions are resolved when applied, so "next 7 days" stays right after midnight.
  presets: [
    { label: 'Next 7 days', value: () => [new Date(), addDays(new Date(), 6)] },
    { label: 'Next weekend', value: () => [nextSaturday(new Date()), addDays(nextSaturday(new Date()), 1)] },
    { label: 'Rest of the month', value: () => [new Date(), endOfMonth(new Date())] },
  ],
});

const weekdays = useWeekdays('iiiiii');

const fmt = (date: Date) => date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
// In range mode `selectedDates` holds the two endpoints.
const summary = computed(() => selectedDates.value.map(d => fmt(d.date)).join(' → ') || 'Pick a range or a preset');

const title = (month: Month) => new Date(month.year, month.month).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
// With `fullWeeks` the same day can show in both months; render it once, in its own month.
const visible = (day: CalendarDay) => !day.isPadding;
</script>

<template>
  <div class="calendar">
    <div class="presets">
      <button
        v-for="p in presets"
        :key="p.label"
        @click="applyPreset(p)"
      >
        {{ p.label }}
      </button>
    </div>

    <header>
      <button
        :disabled="!prevEnabled"
        aria-label="Previous"
        @click="prev"
      >
        ‹
      </button>
      <span
        class="sr-only"
        aria-live="polite"
      >{{ gridLabel }}</span>
      <button
        :disabled="!nextEnabled"
        aria-label="Next"
        @click="next"
      >
        ›
      </button>
    </header>

    <div class="months">
      <section
        v-for="month in visibleMonths"
        :key="month.id"
      >
        <h3>{{ title(month) }}</h3>
        <div class="grid">
          <span
            v-for="wd in weekdays"
            :key="wd.dayOfWeek"
            class="weekday"
          >{{ wd.label }}</span>
          <template
            v-for="day in month.days"
            :key="day.id"
          >
            <button
              v-if="visible(day)"
              class="day"
              v-bind="dayAttrs(day)"
              v-on="dayHandlers(day)"
            >
              {{ day.date.getDate() }}
            </button>
            <span v-else />
          </template>
        </div>
      </section>
    </div>

    <p>{{ summary }}</p>
  </div>
</template>

<style scoped>
.calendar {
  --accent: var(--vp-c-brand-1, #3e63dd);
  --accent-soft: var(--vp-c-brand-soft, #3e63dd24);
  position: relative;
  display: inline-flex;
  flex-direction: column;
  gap: 0.75rem;
  text-align: center;
}
.presets { display: flex; gap: 0.5rem; justify-content: center; }
.presets button { padding: 0.25rem 0.75rem; border: 1px solid #8884; border-radius: 99px; font-size: 0.8rem; cursor: pointer; }
.presets button:hover { border-color: var(--accent); }

/* The arrows sit on top of the two month titles. */
header { position: absolute; top: 2.6rem; left: 0; right: 0; display: flex; justify-content: space-between; pointer-events: none; }
header button { width: 2rem; height: 2rem; border: 1px solid #8884; border-radius: 6px; cursor: pointer; pointer-events: auto; }
header button:disabled { opacity: 0.3; cursor: not-allowed; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

.months { display: flex; flex-wrap: wrap; gap: 2rem; justify-content: center; }
h3 { margin: 0 0 0.75rem; font-size: 1rem; line-height: 2rem; }

.grid { display: grid; grid-template-columns: repeat(7, 2.5rem); row-gap: 2px; }
.weekday { font-size: 0.75rem; opacity: 0.6; }
.day { height: 2.5rem; cursor: pointer; }
[data-today] { font-weight: 700; color: var(--accent); }
[data-disabled] { opacity: 0.25; cursor: not-allowed; }
[data-in-range],
[data-hovered] { background: var(--accent-soft); }
[data-selected] { background: var(--accent); color: #fff; border-radius: 8px; }
[data-range-start] { border-radius: 8px 0 0 8px; }
[data-range-end] { border-radius: 0 8px 8px 0; }
</style>
