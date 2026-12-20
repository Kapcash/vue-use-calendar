<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCalendar } from 'vue-use-calendar';

const props = withDefaults(defineProps<{ disablePast?: boolean }>(), { disablePast: false });

const open = ref(false);
const value = ref<Date | null>(null);

const { useMonthlyCalendar, useWeekdays } = useCalendar({
  minDate: () => (props.disablePast ? new Date() : undefined),
});

const {
  currentMonth, gridLabel, prev, next, prevEnabled, nextEnabled,
  dayAttrs, dayHandlers, goToToday, goToDate,
} = useMonthlyCalendar({
  // A required field: clicking the chosen day again does not empty it.
  preventDeselect: true,
  onSelect: (days) => {
    value.value = days[0]?.date ?? null;
    open.value = false;
  },
});

const weekdays = useWeekdays('iiiiii');

const label = computed(() => value.value?.toLocaleDateString(undefined, { dateStyle: 'long' }) ?? '');

function toggle() {
  open.value = !open.value;
  // Reopen on the chosen month, not wherever the user last navigated.
  if (open.value && value.value) { goToDate(value.value); }
}
</script>

<template>
  <div class="picker">
    <label for="dp-input">Departure date</label>
    <div class="field">
      <input
        id="dp-input"
        :value="label"
        placeholder="Pick a date"
        readonly
        @click="toggle"
      >
      <button
        type="button"
        aria-label="Open calendar"
        :aria-expanded="open"
        @click="toggle"
      >
        📅
      </button>
    </div>

    <div
      v-if="open"
      class="popover"
      role="dialog"
      aria-label="Choose a date"
    >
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
      <footer>
        <button
          class="link"
          @click="goToToday"
        >
          Today
        </button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.picker {
  --accent: var(--vp-c-brand-1, #3e63dd);
  --accent-soft: var(--vp-c-brand-soft, #3e63dd24);
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 20.5rem;
  min-height: 24rem;
}
label { font-size: 0.8rem; font-weight: 600; }
.field { display: flex; border: 1px solid #8886; border-radius: 8px; overflow: hidden; }
.field input { flex: 1; padding: 0.5rem 0.75rem; border: 0; background: none; cursor: pointer; }
.field button { padding: 0 0.75rem; cursor: pointer; }

.popover {
  position: absolute;
  top: 4.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem;
  border: 1px solid #8884;
  border-radius: 10px;
  background: var(--vp-c-bg, #fff);
  box-shadow: 0 8px 24px #0002;
}
header { display: flex; align-items: center; justify-content: space-between; }
header h3 { margin: 0; font-size: 1rem; }
header button { width: 2rem; height: 2rem; border: 1px solid #8884; border-radius: 6px; cursor: pointer; }
header button:disabled { opacity: 0.3; cursor: not-allowed; }
footer { text-align: right; }
.link { color: var(--accent); font-weight: 600; cursor: pointer; }

.grid { display: grid; grid-template-columns: repeat(7, 2.5rem); gap: 2px; }
.weekday { text-align: center; font-size: 0.75rem; opacity: 0.6; }
.day { height: 2.5rem; border-radius: 8px; cursor: pointer; }
.day:hover { background: var(--accent-soft); }
[data-today] { font-weight: 700; color: var(--accent); }
[data-outside-view] { opacity: 0.4; }
[data-selected] { background: var(--accent); color: #fff; }
[data-disabled] { opacity: 0.25; cursor: not-allowed; }
</style>
