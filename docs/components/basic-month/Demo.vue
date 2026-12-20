<script setup lang="ts">
import { computed, ref } from 'vue';
import type { FirstDayOfWeek } from 'vue-use-calendar';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const firstDayOfWeek = ref<FirstDayOfWeek>(1);
const minDate = ref('');
const maxDate = ref('');
const fullWeeks = ref(true);
const fixedWeeks = ref(false);

// Sub-composable options are read once, so changing one remounts the calendar.
const key = computed(() => `${fullWeeks.value}-${fixedWeeks.value}`);
</script>

<template>
  <DemoFrame :playground="playground">
    <Calendar
      :key="key"
      :first-day-of-week="firstDayOfWeek"
      :min-date="minDate || undefined"
      :max-date="maxDate || undefined"
      :full-weeks="fullWeeks"
      :fixed-weeks="fixedWeeks"
    />
    <template #controls>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="bm-fdow"
        >First day of week</label>
        <select
          id="bm-fdow"
          v-model.number="firstDayOfWeek"
        >
          <option :value="0">
            Sunday
          </option>
          <option :value="1">
            Monday
          </option>
          <option :value="6">
            Saturday
          </option>
        </select>
      </div>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="bm-min"
        >minDate</label>
        <input
          id="bm-min"
          v-model="minDate"
          type="date"
        >
      </div>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="bm-max"
        >maxDate</label>
        <input
          id="bm-max"
          v-model="maxDate"
          type="date"
        >
      </div>
      <div class="demo-control-divider" />
      <label class="demo-control-checkbox"><input
        v-model="fullWeeks"
        type="checkbox"
      > fullWeeks</label>
      <label class="demo-control-checkbox"><input
        v-model="fixedWeeks"
        type="checkbox"
      > fixedWeeks</label>
    </template>
  </DemoFrame>
</template>
