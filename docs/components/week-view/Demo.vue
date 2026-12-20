<script setup lang="ts">
import { ref } from 'vue';
import type { FirstDayOfWeek } from 'vue-use-calendar';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const firstDayOfWeek = ref<FirstDayOfWeek>(1);
const visibleWeeks = ref(1);
</script>

<template>
  <DemoFrame :playground="playground">
    <!-- `visibleWeeks` is read once, so changing it remounts the calendar. -->
    <Calendar
      :key="visibleWeeks"
      :first-day-of-week="firstDayOfWeek"
      :visible-weeks="visibleWeeks"
    />
    <template #controls>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="wv-fdow"
        >First day of week</label>
        <select
          id="wv-fdow"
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
          for="wv-count"
        >visibleWeeks</label>
        <select
          id="wv-count"
          v-model.number="visibleWeeks"
        >
          <option :value="1">
            1
          </option>
          <option :value="2">
            2
          </option>
        </select>
      </div>
    </template>
  </DemoFrame>
</template>
