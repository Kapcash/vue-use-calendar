<template>
  <div class="calendar-demo-container">
    <div class="calendar-demo-header">
      <div class="mac-dots"><span></span><span></span><span></span></div>
      <div class="header-title">Playground</div>
      <div class="spacer"></div>
    </div>
    <div class="calendar-demo-body">
    <!-- Navigation -->
    <div class="nav">
      <button :disabled="!prevMonthEnabled" @click="prevMonth">‹</button>
      <span style="text-transform: capitalize;">{{ monthNames[currentMonthAndYear.month] }} {{ currentMonthAndYear.year }}</span>
      <button :disabled="!nextMonthEnabled" @click="nextMonth">›</button>
    </div>

    <!-- Weekday headers -->
    <div class="grid">
      <span v-for="wd in weekdays" :key="wd" style="text-transform: capitalize;">{{ wd }}</span>
    </div>

    <!-- Day cells -->
    <div class="grid">
      <button
        v-for="day in currentMonth.days"
        :key="day.id"
        :class="{
          selected:    day.state.selected,
          today:       day.isToday,
          weekend:     day.isWeekend,
          disabled:    day.state.disabled,
          'other-month': day.otherMonth,
        }"
        :disabled="day.state.disabled"
        @click="listeners.selectSingle(day)"
      >
        {{ day.date.getDate() }}
      </button>
    </div>

    <p v-if="selectedDates.length">
      Sélectionné: {{ selectedDates[0].date.toLocaleDateString('fr-FR') }}
    </p>
      </div>
  </div>
</template>

<script setup lang="ts">
import { fr } from 'date-fns/locale';
import { useCalendar } from '../../lib';

const { useMonthlyCalendar, useWeekdays, useMonthsList } = useCalendar({
  mode: 'single',
  locale: fr,
  firstDayOfWeek: 1, // Monday starts
});

const {
  currentMonth,
  currentMonthAndYear,
  prevMonth,
  nextMonth,
  prevMonthEnabled,
  nextMonthEnabled,
  selectedDates,
  listeners,
} = useMonthlyCalendar({ infinite: true, fullWeeks: true });

const weekdays   = useWeekdays('iiiiii');
const monthNames = useMonthsList();
</script>

