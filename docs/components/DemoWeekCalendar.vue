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
      <button :disabled="!prevWeekEnabled" @click="prevWeek">‹</button>
      <span>Week {{ currentWeekAndYear.weekNumber }}, {{ currentWeekAndYear.year }}</span>
      <button :disabled="!nextWeekEnabled" @click="nextWeek">›</button>
    </div>

    <!-- Weekday headers -->
    <div class="grid">
      <span v-for="wd in weekdays" :key="wd">{{ wd }}</span>
    </div>

    <!-- 7 day cells -->
    <div class="grid">
      <button
        v-for="day in currentWeek.days"
        :key="day.id"
        :class="{
          selected: day.state.selected,
          today:    day.isToday,
          weekend:  day.isWeekend,
          disabled: day.state.disabled,
        }"
        :disabled="day.state.disabled"
        @click="listeners.selectSingle(day)"
      >
        <span class="day-num">{{ day.date.getDate() }}</span>
        <span class="day-month">{{ day.date.toLocaleDateString(undefined, { month: 'short' }) }}</span>
      </button>
    </div>

    <p v-if="selectedDates.length">
      Selected: {{ selectedDates[0].date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) }}
    </p>
      </div>
  </div>
</template>

<script setup lang="ts">
import { useCalendar } from '../../lib';

const { useWeeklyCalendar, useWeekdays } = useCalendar({ mode: 'single' });

const {
  currentWeek,
  currentWeekAndYear,
  prevWeek,
  nextWeek,
  prevWeekEnabled,
  nextWeekEnabled,
  selectedDates,
  listeners,
} = useWeeklyCalendar({ infinite: true });

const weekdays = useWeekdays('iiiiii');
</script>

