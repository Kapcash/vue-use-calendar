<template>
  <div class="calendar-demo-container">
    <div class="calendar-demo-header">
      <div class="mac-dots"><span></span><span></span><span></span></div>
      <div class="header-title">Playground</div>
      <div class="spacer"></div>
    </div>
    <div class="calendar-demo-body">
    <p v-if="selectedDates.length">
      Selected: {{ selectedDates[0].date.toLocaleDateString() }}
    </p>

    <!-- Fixed weekday header -->
    <div class="grid">
      <span v-for="wd in weekdays" :key="wd">{{ wd }}</span>
    </div>

    <!-- All months stacked -->
    <div v-for="month in months" :key="month.id" class="month-block">
      <h3>{{ monthNames[month.month] }} {{ month.year }}</h3>

      <div class="grid">
        <button
          v-for="(day, i) in month.days"
          :key="day.id"
          :style="i === 0 ? { gridColumnStart: monthStartCol(month) } : undefined"
          :class="{
            selected: day.state.selected,
            today:    day.isToday,
            disabled: day.state.disabled,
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
</template>

<script setup lang="ts">
import { addDays, addMonths } from 'date-fns';
import { useCalendar } from '../../lib';

const now = new Date();

const { useMonthlyCalendar, useWeekdays, useMonthsList } = useCalendar({
  minDate: now,
  maxDate: addMonths(now, 2),
  disabled: [addDays(now, 3)],
  preSelection: [addDays(now, 7)],
  mode: 'single',
});

// infinite: false (default) — bounded by min/maxDate
// fullWeeks: false — no padding, offset first day via gridColumnStart
const { months, selectedDates, listeners } = useMonthlyCalendar({ fullWeeks: false });

const weekdays   = useWeekdays('iiiiii');
const monthNames = useMonthsList();

// DemoDatePicker uses firstDayOfWeek default (Sunday = 0).
function monthStartCol(month: { days: { dayOfWeek: number }[] }): number {
  if (!month.days.length) return 1;
  return month.days[0].dayOfWeek + 1;
}
</script>

