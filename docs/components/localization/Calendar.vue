<script setup lang="ts">
import { computed } from 'vue';
import { arSA, de, enUS, fr, he, ja } from 'date-fns/locale';
import { useCalendar } from 'vue-use-calendar';

const props = withDefaults(defineProps<{ lang?: string }>(), { lang: 'fr' });

const locales = { 'en-US': enUS, fr, de, ja, 'ar-SA': arSA, he };
const locale = computed(() => locales[props.lang as keyof typeof locales] ?? enUS);
const direction = computed(() => (['ar-SA', 'he'].includes(props.lang) ? 'rtl' : 'ltr'));

// No firstDayOfWeek or weekendDays: both default from the locale.
const { useMonthlyCalendar, useWeekdays, useMonthsList } = useCalendar({
  locale,
  direction,
});

const {
  currentMonth, gridLabel, prev, next, firstDayOfWeek,
  dayAttrs, dayHandlers, onKeydown, selectedDates,
} = useMonthlyCalendar();

const weekdays = useWeekdays('iiiiii');
const months = useMonthsList({ format: 'MMM' });

const chosen = computed(() => selectedDates.value[0]?.date.toLocaleDateString(props.lang, { dateStyle: 'full' }));
</script>

<template>
  <div
    class="calendar"
    :dir="direction"
    :lang="props.lang"
  >
    <header>
      <!-- In RTL the arrows point the other way; the actions stay the same. -->
      <button
        aria-label="Previous month"
        @click="prev"
      >
        {{ direction === 'rtl' ? '›' : '‹' }}
      </button>
      <h3>{{ gridLabel }}</h3>
      <button
        aria-label="Next month"
        @click="next"
      >
        {{ direction === 'rtl' ? '‹' : '›' }}
      </button>
    </header>

    <div
      class="grid"
      @keydown="onKeydown"
    >
      <span
        v-for="wd in weekdays"
        :key="wd.dayOfWeek"
        class="weekday"
        :class="{ weekend: wd.isWeekend }"
      >{{ wd.label }}</span>
      <button
        v-for="day in currentMonth.days"
        :key="day.id"
        class="day"
        v-bind="dayAttrs(day)"
        v-on="dayHandlers(day)"
      >
        {{ day.date.toLocaleDateString(props.lang, { day: 'numeric' }) }}
      </button>
    </div>

    <p>{{ chosen ?? months.map(m => m.label).join(' · ') }}</p>
    <dl>
      <dt>firstDayOfWeek</dt><dd>{{ firstDayOfWeek }}</dd>
      <dt>weekend</dt><dd>{{ weekdays.filter(w => w.isWeekend).map(w => w.abbr).join(', ') }}</dd>
      <dt>direction</dt><dd>{{ direction }}</dd>
    </dl>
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
header h3 { margin: 0; font-size: 1rem; text-transform: capitalize; }
header button { width: 2rem; height: 2rem; border: 1px solid #8884; border-radius: 6px; cursor: pointer; }

.grid { display: grid; grid-template-columns: repeat(7, 2.75rem); gap: 2px 0; }
.weekday { font-size: 0.75rem; opacity: 0.6; text-transform: capitalize; }
.weekday.weekend { color: var(--accent); opacity: 1; }
.day { height: 2.75rem; border-radius: 8px; cursor: pointer; }
.day:hover { background: var(--accent-soft); }
.day:focus-visible { outline: 2px solid var(--accent); }
[data-weekend] { background: #8881; }
[data-today] { font-weight: 700; color: var(--accent); }
[data-outside-view] { opacity: 0.4; }
[data-selected] { background: var(--accent); color: #fff; }

p { margin: 0; font-size: 0.85rem; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 0.15rem 0.75rem; margin: 0; font-size: 0.75rem; text-align: start; }
dt { font-family: monospace; opacity: 0.7; }
dd { margin: 0; }
</style>
