<script setup lang="ts">
import { useCalendar, type CalendarDay, type FirstDayOfWeek } from 'vue-use-calendar';

const props = withDefaults(defineProps<{
  firstDayOfWeek?: FirstDayOfWeek;
  visibleWeeks?: number;
}>(), { firstDayOfWeek: 1, visibleWeeks: 1 });

interface Agenda { events: string[] }

const sample = ['Stand-up', 'Design review', 'Lunch with Sam', 'Release', 'Gym', '1:1', 'Planning'];

const { useWeeklyCalendar } = useCalendar<Agenda>({
  firstDayOfWeek: () => props.firstDayOfWeek,
  meta: date => ({ events: date.getDate() % 3 === 0 ? [] : [sample[date.getDate() % sample.length]] }),
});

const {
  visibleWeeks: weeks, gridLabel, prev, next, goToToday,
  selectedDates, dayAttrs, dayHandlers,
} = useWeeklyCalendar({
  mode: 'single',
  visibleWeeks: props.visibleWeeks,
  weeksPerStep: props.visibleWeeks,
});

const weekday = (day: CalendarDay) => day.date.toLocaleDateString(undefined, { weekday: 'short' });
</script>

<template>
  <div class="planner">
    <header>
      <button
        aria-label="Previous week"
        @click="prev"
      >
        ‹
      </button>
      <h3>{{ gridLabel }}</h3>
      <button
        aria-label="Next week"
        @click="next"
      >
        ›
      </button>
      <button
        class="today"
        @click="goToToday"
      >
        Today
      </button>
    </header>

    <section
      v-for="week in weeks"
      :key="week.id"
    >
      <h4>Week {{ week.weekNumber }}</h4>
      <div class="week">
        <button
          v-for="day in week.days"
          :key="day.id"
          class="day"
          v-bind="dayAttrs(day)"
          v-on="dayHandlers(day)"
        >
          <span class="name">{{ weekday(day) }}</span>
          <span class="num">{{ day.date.getDate() }}</span>
          <span
            v-for="e in day.meta.events"
            :key="e"
            class="event"
          >{{ e }}</span>
        </button>
      </div>
    </section>

    <p v-if="selectedDates[0]">
      {{ selectedDates[0].date.toDateString() }}: {{ selectedDates[0].meta.events.join(', ') || 'nothing planned' }}
    </p>
  </div>
</template>

<style scoped>
.planner {
  --accent: var(--vp-c-brand-1, #3e63dd);
  --accent-soft: var(--vp-c-brand-soft, #3e63dd24);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 100%;
  max-width: 40rem;
}
header { display: flex; align-items: center; gap: 0.5rem; }
header h3 { flex: 1; margin: 0; font-size: 1rem; text-align: center; }
header button { min-width: 2rem; height: 2rem; padding: 0 0.5rem; border: 1px solid #8884; border-radius: 6px; cursor: pointer; }
h4 { margin: 0 0 0.25rem; font-size: 0.75rem; opacity: 0.6; text-transform: uppercase; }

.week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.day {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.25rem;
  min-height: 6rem;
  padding: 0.4rem;
  border: 1px solid #8883;
  border-radius: 8px;
  text-align: left;
  cursor: pointer;
}
.day:hover { border-color: var(--accent); }
.name { font-size: 0.7rem; opacity: 0.6; text-transform: uppercase; }
.num { font-size: 1.1rem; font-weight: 600; }
.event { padding: 0.1rem 0.3rem; border-radius: 4px; background: var(--accent-soft); font-size: 0.7rem; }
[data-weekend] { background: #8881; }
[data-today] .num { color: var(--accent); }
[data-selected] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
p { margin: 0; font-size: 0.9rem; text-align: center; }
</style>
