<script setup lang="ts">
import { computed, ref } from 'vue';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const minRange = ref(2);
const maxRange = ref(10);
const disableWeekends = ref(false);

// Selection options are read once, so changing one remounts the calendar.
const key = computed(() => `${minRange.value}-${maxRange.value}`);
</script>

<template>
  <DemoFrame :playground="playground">
    <Calendar
      :key="key"
      :min-range="minRange"
      :max-range="maxRange"
      :disable-weekends="disableWeekends"
    />
    <template #controls>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="dr-min"
        >minRange</label>
        <input
          id="dr-min"
          v-model.number="minRange"
          type="number"
          min="1"
          max="31"
        >
      </div>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="dr-max"
        >maxRange</label>
        <input
          id="dr-max"
          v-model.number="maxRange"
          type="number"
          min="1"
          max="62"
        >
      </div>
      <div class="demo-control-divider" />
      <label class="demo-control-checkbox"><input
        v-model="disableWeekends"
        type="checkbox"
      > disable weekends</label>
    </template>
  </DemoFrame>
</template>
