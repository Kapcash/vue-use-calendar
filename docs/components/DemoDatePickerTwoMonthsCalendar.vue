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
      <div class="scrollable-body">
      <div class="months-row" :style="{ gridTemplateColumns: `repeat(${props.count}, 220px)` }">
        <div v-for="month in visibleMonths" :key="month.id" class="month-card">
          <h3 class="month-title">{{ monthNames[month.month] }} {{ month.year }}</h3>
          <div class="grid month-weekdays">
            <span v-for="wd in weekdays" :key="`${month.id}-${wd}`">{{ wd }}</span>
          </div>
          <div class="grid">
            <button
              v-for="(day, i) in month.days"
              :key="day.id"
              :style="!props.fullWeeks && i === 0 ? { gridColumnStart: monthStartCol(month) } : undefined"
              :class="{
                selected: day.state.selected,
                today: day.isToday,
                weekend: day.isWeekend,
                disabled: day.state.disabled,
                'other-month': day.otherMonth,
              }"
              :disabled="day.state.disabled"
              @click="listeners.selectSingle(day)"
            >{{ day.date.getDate() }}</button>
          </div>
        </div>
      </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useCalendar } from '../../lib';
import type { FirstDayOfWeek } from '../../lib/types';

const props = defineProps<{
  firstDayOfWeek: FirstDayOfWeek;
  fullWeeks: boolean;
  count: number;
  step: number;
  minDate?: string;
  maxDate?: string;
}>();

const { useMonthlyCalendar, useWeekdays, useMonthsList } = useCalendar({
  mode: 'single',
  firstDayOfWeek: () => props.firstDayOfWeek,
  minDate: () => props.minDate || undefined,
  maxDate: () => props.maxDate || undefined,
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
  fullWeeks: props.fullWeeks,
  count: props.count,
  step: props.step,
});

const weekdays = useWeekdays('iiiiii');
const monthNames = useMonthsList();

const visibleRangeLabel = computed(() => {
  const months = visibleMonths.value;
  if (!months.length) return '';
  const first = months[0];
  const last = months[months.length - 1];
  const firstLabel = `${monthNames.value[first.month]} ${first.year}`;
  if (first.id === last.id) return firstLabel;
  return `${firstLabel} – ${monthNames.value[last.month]} ${last.year}`;
});

const fmt = (date: Date) =>
  date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function monthStartCol(month: { days: { dayOfWeek: number }[] }): number {
  if (!month.days.length) return 1;
  return ((month.days[0].dayOfWeek - props.firstDayOfWeek + 7) % 7) + 1;
}
</script>

<style scoped>
.scrollable-body {
  overflow-x: auto;
  align-self: stretch;
  min-width: 0;
}

.months-row {
  display: flex;
  gap: 0.5rem;
}

.month-card {
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  padding: 0.5rem;
  background: var(--vp-c-bg-soft);
  box-sizing: border-box;
}

.month-title {
  margin: 0 0 0.25rem;
  text-align: center;
  font-size: 0.95rem;
}

.month-weekdays {
  margin-bottom: 0.25rem;
}
</style>
