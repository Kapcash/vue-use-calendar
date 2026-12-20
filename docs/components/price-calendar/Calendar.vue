<script setup lang="ts">
import { computed } from 'vue';
import { eachDayOfInterval } from 'date-fns';
import { useCalendar } from 'vue-use-calendar';

const props = withDefaults(defineProps<{ currency?: string }>(), { currency: 'EUR' });

interface Fare { price: number; cheap: boolean }

/** A stand-in for prices from your API: stable per day, higher at weekends. */
function fareFor(date: Date): Fare {
  const base = 60 + ((date.getDate() * 37 + date.getMonth() * 11) % 70);
  const price = date.getDay() % 6 === 0 ? base + 40 : base;
  return { price, cheap: price < 75 };
}

// The generic flows through: every `day.meta` below is typed as `Fare`.
const { useMonthlyCalendar, useWeekdays } = useCalendar<Fare>({
  minDate: new Date(),
  meta: fareFor,
});

const {
  currentMonth, gridLabel, prev, next, prevEnabled, nextEnabled,
  selectedDates, dayAttrs, dayHandlers,
} = useMonthlyCalendar({ mode: 'range', maxRange: 21 });

const weekdays = useWeekdays('iiiiii');

const money = computed(() => new Intl.NumberFormat(undefined, { style: 'currency', currency: props.currency, maximumFractionDigits: 0 }));
// `selectedDates` holds the range's endpoints. You pay per night: every day but the departure.
const nights = computed(() => {
  const [start, end] = selectedDates.value;
  return start && end ? eachDayOfInterval({ start: start.date, end: end.date }).slice(0, -1) : [];
});
const total = computed(() => nights.value.reduce((sum, date) => sum + fareFor(date).price, 0));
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
        :class="{ cheap: day.meta.cheap }"
        v-bind="dayAttrs(day)"
        v-on="dayHandlers(day)"
      >
        <span>{{ day.date.getDate() }}</span>
        <small v-if="!day.state.disabled && !day.isPadding">{{ money.format(day.meta.price) }}</small>
      </button>
    </div>

    <p v-if="nights.length">
      {{ nights.length }} nights · <strong>{{ money.format(total) }}</strong>
    </p>
    <p v-else>
      Green prices are the cheapest nights
    </p>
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

.grid { display: grid; grid-template-columns: repeat(7, 3.25rem); row-gap: 2px; }
.weekday { font-size: 0.75rem; opacity: 0.6; }
.day { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 3.25rem; cursor: pointer; }
.day small { font-size: 0.65rem; opacity: 0.75; }
.day.cheap small { color: #1a7f37; font-weight: 700; opacity: 1; }
[data-today] { font-weight: 700; }
[data-outside-view] { opacity: 0.4; }
[data-disabled] { opacity: 0.25; cursor: not-allowed; }
[data-in-range],
[data-hovered] { background: var(--accent-soft); }
[data-selected] { background: var(--accent); color: #fff; border-radius: 8px; }
[data-selected] small,
[data-selected].cheap small { color: inherit; }
[data-range-start] { border-radius: 8px 0 0 8px; }
[data-range-end] { border-radius: 0 8px 8px 0; }
</style>
