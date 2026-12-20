<template>
  <div class="calendar-demo-container">
    <div class="calendar-demo-header">
      <div class="mac-dots"><span></span><span></span><span></span></div>
      <div class="header-title">Playground</div>
      <div class="spacer"></div>
    </div>
    <div class="calendar-demo-body">
      <div class="nav">
        <button :disabled="!prevWeekEnabled" @click="prevWeek">‹</button>
        <span>{{ navLabel }}</span>
        <button :disabled="!nextWeekEnabled" @click="nextWeek">›</button>
      </div>
      <div class="grid">
        <span v-for="wd in weekdays" :key="wd">{{ wd }}</span>
      </div>
      <template v-for="week in visibleWeeks" :key="week.id">
        <div v-if="visibleWeeks.length > 1" class="week-label">
          Week {{ week.weekNumber }}
        </div>
        <div class="grid">
          <button
            v-for="day in week.days"
            :key="day.id"
            :class="{
              selected: day.state.selected,
              today: day.isToday,
              weekend: day.isWeekend,
              disabled: day.state.disabled,
            }"
            :disabled="day.state.disabled"
            @click="listeners.selectSingle(day)"
          >
            <span class="day-num">{{ day.date.getDate() }}</span>
            <span class="day-month">{{ day.date.toLocaleDateString(undefined, { month: 'short' }) }}</span>
          </button>
        </div>
      </template>
      <p v-if="selectedDates.length">
        Selected: {{ selectedDates[0].date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useCalendar } from '../../lib';
import type { FirstDayOfWeek } from '../../lib/types';

const props = defineProps<{
  firstDayOfWeek: FirstDayOfWeek;
  count: number;
  step: number;
  infinite: boolean;
}>();

const { useWeeklyCalendar, useWeekdays } = useCalendar({
  mode: 'single',
  firstDayOfWeek: () => props.firstDayOfWeek,
});

const {
  visibleWeeks,
  prevWeek,
  nextWeek,
  prevWeekEnabled,
  nextWeekEnabled,
  selectedDates,
  listeners,
} = useWeeklyCalendar({ infinite: props.infinite, count: props.count, step: props.step });

const weekdays = useWeekdays('iiiiii');

const navLabel = computed(() => {
  const ws = visibleWeeks.value;
  if (!ws.length) return '';
  const first = ws[0];
  const last = ws[ws.length - 1];
  if (first.id === last.id) return `Week ${first.weekNumber}, ${first.year}`;
  if (first.year === last.year) return `Week ${first.weekNumber} – ${last.weekNumber}, ${first.year}`;
  return `Week ${first.weekNumber}, ${first.year} – Week ${last.weekNumber}, ${last.year}`;
});
</script>

<style scoped>
.week-label {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--vp-c-text-3);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-top: 0.75rem;
  text-align: center;
}
</style>
