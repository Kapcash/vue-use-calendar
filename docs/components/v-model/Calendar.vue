<script setup lang="ts">
import { ref } from 'vue';
import { addDays, nextFriday } from 'date-fns';
import { useCalendar } from 'vue-use-calendar';

// The form owns the value. The calendar reads it and writes it back.
const form = ref({ name: 'Team offsite', dates: [] as Date[] });
const dates = ref<Date[]>([]);

const { useMonthlyCalendar, useWeekdays } = useCalendar();
const { currentMonth, gridLabel, prev, next, dayAttrs, dayHandlers } = useMonthlyCalendar({
  mode: 'multiple',
  modelValue: dates,
});

const weekdays = useWeekdays('iiiiii');

function submit() {
  form.value.dates = [...dates.value];
}
</script>

<template>
  <form
    class="form"
    @submit.prevent="submit"
  >
    <label>Event <input v-model="form.name"></label>

    <div class="calendar">
      <header>
        <button
          type="button"
          aria-label="Previous month"
          @click="prev"
        >
          ‹
        </button>
        <h3>{{ gridLabel }}</h3>
        <button
          type="button"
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
          type="button"
          class="day"
          v-bind="dayAttrs(day)"
          v-on="dayHandlers(day)"
        >
          {{ day.date.getDate() }}
        </button>
      </div>
    </div>

    <!-- Writing to the ref updates the calendar, in place mutations included. -->
    <div class="actions">
      <button
        type="button"
        @click="dates.push(nextFriday(new Date()))"
      >
        + next Friday
      </button>
      <button
        type="button"
        @click="dates = [new Date(), addDays(new Date(), 1)]"
      >
        Today and tomorrow
      </button>
      <button
        type="button"
        @click="dates = []"
      >
        Clear
      </button>
    </div>

    <pre>dates = {{ dates.map(d => d.toDateString()) }}</pre>
    <button class="submit">
      Save
    </button>
    <pre v-if="form.dates.length">saved: {{ form }}</pre>
  </form>
</template>

<style scoped>
.form {
  --accent: var(--vp-c-brand-1, #3e63dd);
  --accent-soft: var(--vp-c-brand-soft, #3e63dd24);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 22rem;
}
label { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.8rem; font-weight: 600; }
label input { padding: 0.4rem 0.6rem; border: 1px solid #8886; border-radius: 6px; font-weight: 400; }
.calendar { display: flex; flex-direction: column; gap: 0.5rem; padding: 0.75rem; border: 1px solid #8884; border-radius: 10px; }
header { display: flex; align-items: center; justify-content: space-between; }
header h3 { margin: 0; font-size: 1rem; }
header button { width: 2rem; height: 2rem; border: 1px solid #8884; border-radius: 6px; cursor: pointer; }

.grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center; }
.weekday { font-size: 0.75rem; opacity: 0.6; }
.day { height: 2.4rem; border-radius: 50%; cursor: pointer; }
.day:hover { background: var(--accent-soft); }
[data-today] { font-weight: 700; color: var(--accent); }
[data-outside-view] { opacity: 0.4; }
[data-selected] { background: var(--accent); color: #fff; }

.actions { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.actions button { padding: 0.25rem 0.6rem; border: 1px solid #8884; border-radius: 99px; font-size: 0.8rem; cursor: pointer; }
pre { margin: 0; padding: 0.5rem; border-radius: 6px; background: #8881; font-size: 0.75rem; white-space: pre-wrap; }
.submit { padding: 0.5rem; border-radius: 8px; background: var(--accent); color: #fff; font-weight: 600; cursor: pointer; }
</style>
