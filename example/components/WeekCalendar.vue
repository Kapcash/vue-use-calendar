<template>
  <div class="calendar">
    <h2>Weekly calendar picker</h2>
    Selection: 
    <span 
      v-for="selected of selectedDates"
      :key="selected.id"
    >
      {{ selected.date.toLocaleDateString() }}
    </span>

    <div class="month">
      <div class="actions">
        <button
          :disabled="!prevWeekEnabled"
          @click="prevWeek"
        >
          -
        </button>

        {{ currentWeek.month + 1 }} - {{ currentWeek.year }} W:{{ currentWeek.weekNumber }}

        <button
          :disabled="!nextWeekEnabled"
          @click="nextWeek"
        >
          +
        </button>
      </div>
      <div class="weeknames grid">
        <span
          v-for="weekday of weekdays"
          :key="weekday"
        >{{ weekday }}</span>
      </div>
      <div class="grid">
        <CalendarCell
          v-for="day of currentWeek.days"
          :key="day.id"
          :day="day"
          @click="select(day)"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import CalendarCell from './CalendarCell.vue';
import { useCalendar } from '../../lib/use-calendar';
import { addDays } from 'date-fns';
import { enGB } from 'date-fns/locale';

const disabledDates = [addDays(new Date(), 10)];

const firstDayOfWeek = 1;

const { useWeeklyCalendar, useWeekdays } = useCalendar({
  minDate: new Date(),
  maxDate: addDays(new Date(), 26),
  disabled: disabledDates,
  firstDayOfWeek,
  locale: enGB,
  preSelection: [addDays(new Date(), 2)],
  mode: 'single',
});

const { currentWeek, nextWeek, prevWeek, prevWeekEnabled, nextWeekEnabled, select, hoverRange, resetHover, selectedDates } = useWeeklyCalendar();

const weekdays = useWeekdays();
</script>

<style scoped>
.calendar {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.actions {
  display: flex;
  justify-content: space-between;
  margin: 10px 0;
}

.month {
  margin-top: 16px;
}
.weeknames {
  display: inline;
}
.grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  justify-items: center;
}
</style>