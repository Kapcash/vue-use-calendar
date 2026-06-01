<template>
  <div class="calendar-demo-container">
    <div class="calendar-demo-header">
      <div class="mac-dots"><span></span><span></span><span></span></div>
      <div class="header-title">Playground</div>
      <div class="spacer"></div>
    </div>
    <div class="calendar-demo-body">
      <p v-if="selectedDates.length">
        Selected: {{ fmt(selectedDates[0].date) }}
      </p>

      <div class="nav">
        <button :disabled="!prevMonthEnabled" @click="prevMonth">‹</button>
        <span>{{ visibleRangeLabel }}</span>
        <button :disabled="!nextMonthEnabled" @click="nextMonth">›</button>
      </div>

      <div class="months-row">
        <div v-for="month in visibleMonths" :key="month.id" class="month-card">
          <h3 class="month-title">{{ monthNames[month.month] }} {{ month.year }}</h3>

          <div class="grid month-weekdays">
            <span v-for="wd in weekdays" :key="`${month.id}-${wd}`">{{ wd }}</span>
          </div>

          <div class="grid">
            <button
              v-for="day in month.days"
              :key="day.id"
              :class="{
                selected: day.state.selected,
                today: day.isToday,
                weekend: day.isWeekend,
                disabled: day.state.disabled,
                'other-month': day.otherMonth,
              }"
              :disabled="day.state.disabled"
              @click="listeners.selectSingle(day)"
            >
              {{ day.date.getDate() }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useCalendar } from '../../lib';

const { useMonthlyCalendar, useWeekdays, useMonthsList } = useCalendar({
  mode: 'single',
});

const {
  visibleMonths,
  prevMonth,
  nextMonth,
  prevMonthEnabled,
  nextMonthEnabled,
  selectedDates,
  listeners,
} = useMonthlyCalendar({
  infinite: true,
  fullWeeks: true,
  count: 2,
  step: 1,
});

const weekdays = useWeekdays('iiiiii');
const monthNames = useMonthsList();

const visibleRangeLabel = computed(() => {
  const months = visibleMonths.value;

  if (!months.length) {
    return '';
  }

  const first = months[0];
  const last = months[months.length - 1];
  const firstLabel = `${monthNames.value[first.month]} ${first.year}`;

  if (first.id === last.id) {
    return firstLabel;
  }

  return `${firstLabel} - ${monthNames.value[last.month]} ${last.year}`;
});

const fmt = (date: Date) =>
  date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
</script>

<style scoped>
.months-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(220px, 1fr));
  gap: 0.25rem;
  width: 100%;
}

.month-card {
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  padding: 0.5rem;
  background: var(--vp-c-bg-soft);
}

.month-title {
  margin: 0 0 0.25rem;
  text-align: center;
  font-size: 0.95rem;
}

.month-weekdays {
  margin-bottom: 0.25rem;
}

@media (max-width: 960px) {
  .months-row {
    grid-template-columns: 1fr;
  }
}
</style>
