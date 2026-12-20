<script setup lang="ts">
import { ref } from 'vue';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const minDate = ref('2020-03-15');
const maxDate = ref('2035-10-01');
</script>

<template>
  <DemoFrame :playground="playground">
    <Calendar
      :min-date="minDate || undefined"
      :max-date="maxDate || undefined"
    />
    <template #controls>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="my-min"
        >minDate</label>
        <input
          id="my-min"
          v-model="minDate"
          type="date"
        >
      </div>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="my-max"
        >maxDate</label>
        <input
          id="my-max"
          v-model="maxDate"
          type="date"
        >
      </div>
    </template>
  </DemoFrame>
</template>
