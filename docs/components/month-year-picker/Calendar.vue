<script setup lang="ts">
import { ref } from 'vue';
import { useCalendar } from 'vue-use-calendar';

const props = withDefaults(defineProps<{ minDate?: string; maxDate?: string }>(), {
  minDate: '2020-03-15',
  maxDate: '2035-10-01',
});

type View = 'days' | 'months' | 'years';
const view = ref<View>('days');
const yearPage = ref(0);

const { useMonthlyCalendar, useWeekdays, useMonthsList, useYearsList } = useCalendar({
  minDate: () => props.minDate,
  maxDate: () => props.maxDate,
});

const {
  currentMonth, currentMonthAndYear, prev, next, prevEnabled, nextEnabled,
  dayAttrs, dayHandlers, goToDate, selectedDates,
} = useMonthlyCalendar();

const weekdays = useWeekdays('iiiiii');
// Both lists follow the month in view; `disabled` means wholly outside minDate/maxDate.
const months = useMonthsList({ format: 'MMM', year: () => currentMonthAndYear.year });
const years = useYearsList({ fromYear: () => currentMonthAndYear.year, pageSize: 12, page: yearPage });

function zoomOut() {
  view.value = view.value === 'days' ? 'months' : 'years';
  yearPage.value = 0;
}

function pick(date: Date, then: View) {
  goToDate(date);
  view.value = then;
}
</script>

<template>
  <div class="calendar">
    <header>
      <template v-if="view === 'years'">
        <button
          aria-label="Previous years"
          @click="yearPage--"
        >
          ‹
        </button>
        <h3>{{ years[0].label }} – {{ years.at(-1)!.label }}</h3>
        <button
          aria-label="Next years"
          @click="yearPage++"
        >
          ›
        </button>
      </template>
      <template v-else>
        <button
          :disabled="view === 'days' && !prevEnabled"
          aria-label="Previous"
          @click="view === 'days' ? prev() : currentMonthAndYear.year--"
        >
          ‹
        </button>
        <button
          class="title"
          @click="zoomOut"
        >
          {{ view === 'days' ? `${months[currentMonthAndYear.month].label} ` : '' }}{{ currentMonthAndYear.year }}
        </button>
        <button
          :disabled="view === 'days' && !nextEnabled"
          aria-label="Next"
          @click="view === 'days' ? next() : currentMonthAndYear.year++"
        >
          ›
        </button>
      </template>
    </header>

    <div
      v-if="view === 'days'"
      class="grid days"
    >
      <span
        v-for="wd in weekdays"
        :key="wd.dayOfWeek"
        class="weekday"
      >{{ wd.label }}</span>
      <button
        v-for="day in currentMonth.days"
        :key="day.id"
        class="day"
        v-bind="dayAttrs(day)"
        v-on="dayHandlers(day)"
      >
        {{ day.date.getDate() }}
      </button>
    </div>

    <div
      v-else-if="view === 'months'"
      class="grid tiles"
    >
      <button
        v-for="m in months"
        :key="m.month"
        :disabled="m.disabled"
        :data-current="m.month === currentMonthAndYear.month || undefined"
        @click="pick(m.date, 'days')"
      >
        {{ m.label }}
      </button>
    </div>

    <div
      v-else
      class="grid tiles"
    >
      <button
        v-for="y in years"
        :key="y.year"
        :disabled="y.disabled"
        :data-current="y.year === currentMonthAndYear.year || undefined"
        @click="pick(y.date, 'months')"
      >
        {{ y.label }}
      </button>
    </div>

    <p>Selected: {{ selectedDates[0]?.date.toDateString() ?? 'nothing yet' }}</p>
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
header button { min-width: 2rem; height: 2rem; border: 1px solid #8884; border-radius: 6px; cursor: pointer; }
header button:disabled { opacity: 0.3; cursor: not-allowed; }
header .title { padding: 0 0.75rem; border-color: transparent; font-weight: 600; }
header .title:hover { background: var(--accent-soft); }

.grid { display: grid; gap: 2px; }
.days { grid-template-columns: repeat(7, 1fr); }
.tiles { grid-template-columns: repeat(3, 1fr); gap: 0.5rem; min-height: 17rem; }
.tiles button { border-radius: 8px; cursor: pointer; }
.tiles button:hover:not(:disabled) { background: var(--accent-soft); }
.tiles button:disabled { opacity: 0.25; cursor: not-allowed; }
.tiles [data-current] { background: var(--accent); color: #fff; }

.weekday { font-size: 0.75rem; opacity: 0.6; }
.day { height: 2.5rem; border-radius: 8px; cursor: pointer; }
.day:hover { background: var(--accent-soft); }
[data-today] { font-weight: 700; color: var(--accent); }
[data-outside-view] { opacity: 0.4; }
[data-selected] { background: var(--accent); color: #fff; }
[data-disabled] { opacity: 0.25; cursor: not-allowed; }
</style>
