<script setup lang="ts">
import { computed, ref } from 'vue';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const maxSelections = ref(5);
const minSelections = ref(0);

// Selection options are read once, so changing one remounts the calendar.
const key = computed(() => `${maxSelections.value}-${minSelections.value}`);
</script>

<template>
  <DemoFrame :playground="playground">
    <Calendar
      :key="key"
      :max-selections="maxSelections"
      :min-selections="minSelections"
    />
    <template #controls>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="ms-max"
        >maxSelections</label>
        <input
          id="ms-max"
          v-model.number="maxSelections"
          type="number"
          min="1"
          max="31"
        >
      </div>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="ms-min"
        >minSelections</label>
        <input
          id="ms-min"
          v-model.number="minSelections"
          type="number"
          min="0"
          max="31"
        >
      </div>
    </template>
  </DemoFrame>
</template>
