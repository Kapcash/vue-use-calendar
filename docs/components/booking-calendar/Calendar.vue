<script setup lang="ts">
import { computed, ref } from 'vue';
import { addDays, differenceInCalendarDays } from 'date-fns';
import { useCalendar, type SelectionRejection } from 'vue-use-calendar';

const props = withDefaults(defineProps<{ allowNonContiguousRanges?: boolean }>(), { allowNonContiguousRanges: false });

const today = new Date();
// Nights already booked by other guests, as offsets from today.
const booked = [3, 4, 5, 11, 17, 18, 26, 27, 28, 29].map(n => addDays(today, n));

const message = ref('');

function explain(r: SelectionRejection): string {
  switch (r.reason) {
    case 'unavailable': return 'That night is already booked.';
    case 'disabled': return 'Bookings open from today, up to six months ahead.';
    case 'range-blocked': return `Your stay would cross a booked night (${r.blocked}).`;
    case 'below-min-range': return `Minimum stay: ${r.minRange} days.`;
    case 'above-max-range': return `Maximum stay: ${r.maxRange} days.`;
    default: return 'That selection is not possible.';
  }
}

const { useMonthlyCalendar, useWeekdays } = useCalendar({
  minDate: today,
  maxDate: addDays(today, 180),
  // Booked nights are `unavailable`, not `disabled`: still focusable, and announced as taken.
  unavailable: booked,
});

const {
  currentMonth, gridLabel, prev, next, prevEnabled, nextEnabled,
  selectedDates, dayAttrs, dayHandlers, clearSelection,
} = useMonthlyCalendar({
  mode: 'range',
  minRange: 2,
  maxRange: 14,
  allowNonContiguousRanges: props.allowNonContiguousRanges,
  onReject: (r) => { message.value = explain(r); },
  onSelect: () => { message.value = ''; },
});

const weekdays = useWeekdays('iiiiii');

const fmt = (date: Date) => date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
// In range mode `selectedDates` holds the two endpoints: arrival and departure.
const stay = computed(() => (selectedDates.value.length === 2
  ? { from: selectedDates.value[0].date, to: selectedDates.value[1].date, nights: differenceInCalendarDays(selectedDates.value[1].date, selectedDates.value[0].date) }
  : null));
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
        :title="day.state.unavailable ? 'Booked' : undefined"
        v-bind="dayAttrs(day)"
        v-on="dayHandlers(day)"
      >
        {{ day.date.getDate() }}
      </button>
    </div>

    <p
      v-if="message"
      class="error"
      role="alert"
    >
      {{ message }}
    </p>
    <div
      v-else-if="stay"
      class="summary"
    >
      <strong>{{ stay.nights }} nights</strong> · {{ fmt(stay.from) }} → {{ fmt(stay.to) }}
      <button
        class="link"
        @click="clearSelection"
      >
        Change
      </button>
    </div>
    <p v-else>
      Choose your arrival date
    </p>

    <ul class="legend">
      <li><span class="swatch booked" /> Booked</li>
      <li><span class="swatch picked" /> Your stay</li>
    </ul>
  </div>
</template>

<style scoped>
.calendar {
  --accent: var(--vp-c-brand-1, #3e63dd);
  --accent-soft: var(--vp-c-brand-soft, #3e63dd24);
  display: inline-flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 19.25rem;
  text-align: center;
}
header { display: flex; align-items: center; justify-content: space-between; }
header h3 { margin: 0; font-size: 1rem; }
header button { width: 2rem; height: 2rem; border: 1px solid #8884; border-radius: 6px; cursor: pointer; }
header button:disabled { opacity: 0.3; cursor: not-allowed; }

.grid { display: grid; grid-template-columns: repeat(7, 2.75rem); row-gap: 2px; }
.weekday { font-size: 0.75rem; opacity: 0.6; }
.day { height: 2.75rem; cursor: pointer; }
[data-outside-view] { opacity: 0.4; }
[data-disabled] { opacity: 0.25; cursor: not-allowed; }
[data-unavailable] { color: #c33; text-decoration: line-through; cursor: not-allowed; }
[data-in-range],
[data-hovered] { background: var(--accent-soft); }
[data-selected] { background: var(--accent); color: #fff; border-radius: 8px; }
[data-range-start] { border-radius: 8px 0 0 8px; }
[data-range-end] { border-radius: 0 8px 8px 0; }

.summary { font-size: 0.9rem; }
.error { color: #d33; font-size: 0.85rem; }
.link { margin-left: 0.5rem; color: var(--accent); font-weight: 600; cursor: pointer; }
.legend { display: flex; gap: 1rem; justify-content: center; margin: 0; padding: 0; list-style: none; font-size: 0.8rem; }
.swatch { display: inline-block; width: 0.75rem; height: 0.75rem; border-radius: 3px; vertical-align: middle; }
.swatch.booked { background: #c33; }
.swatch.picked { background: var(--accent); }
</style>
