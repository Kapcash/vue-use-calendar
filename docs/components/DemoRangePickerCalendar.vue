<template>
  <div class="calendar-demo-container">
    <div class="calendar-demo-header">
      <div class="mac-dots"><span></span><span></span><span></span></div>
      <div class="header-title">Playground</div>
      <div class="spacer"></div>
    </div>
    <div class="calendar-demo-body">
      <div v-if="selectedDates.length">
        From {{ fmt(selectedDates[0].date) }}
        <template v-if="selectedDates.length >= 2">
          → {{ fmt(selectedDates[selectedDates.length - 1].date) }}
        </template>
      </div>
      <div class="nav">
        <button :disabled="!prevMonthEnabled" @click="prevMonth">‹</button>
        <span>{{ monthName }} {{ currentMonthAndYear.year }}</span>
        <button :disabled="!nextMonthEnabled" @click="nextMonth">›</button>
      </div>
      <div class="grid">
        <span v-for="wd in weekdays" :key="wd">{{ wd }}</span>
      </div>
      <div class="grid">
        <button
          v-for="(day, i) in currentMonth.days"
          :key="day.id"
          :style="!props.fullWeeks && i === 0 ? { gridColumnStart: startCol } : undefined"
          :class="{
            selected: day.state.selected,
            between: day.state.between,
            hovered: day.state.hovered,
            disabled: day.state.disabled,
          }"
          :disabled="day.state.disabled"
          @click="listeners.selectRange(day)"
          @mouseover="listeners.hoverRange(day)"
          @mouseleave="listeners.resetHover()"
        >{{ day.date.getDate() }}</button>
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
  infinite: boolean;
  minDate?: string;
  maxDate?: string;
}>();

const { useMonthlyCalendar, useWeekdays, useMonthsList } = useCalendar({
  mode: 'range',
  firstDayOfWeek: () => props.firstDayOfWeek,
  minDate: () => props.minDate || undefined,
  maxDate: () => props.maxDate || undefined,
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
} = useMonthlyCalendar({ fullWeeks: props.fullWeeks, infinite: props.infinite });

const weekdays = useWeekdays('iiiiii');
const monthNames = useMonthsList();
const monthName = computed(() => monthNames[currentMonthAndYear.month]);

const startCol = computed(() => {
  const days = currentMonth.value.days;
  if (!days.length) return 1;
  return ((days[0].dayOfWeek - props.firstDayOfWeek + 7) % 7) + 1;
});

const fmt = (date: Date) =>
  date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
</script>
