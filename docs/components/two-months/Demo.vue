<script setup lang="ts">
import { ref } from 'vue';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const monthsPerStep = ref(1);
</script>

<template>
  <DemoFrame :playground="playground">
    <!-- `monthsPerStep` is read once, so changing it remounts the calendar. -->
    <Calendar
      :key="monthsPerStep"
      :months-per-step="monthsPerStep"
    />
    <template #controls>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="tm-step"
        >monthsPerStep</label>
        <select
          id="tm-step"
          v-model.number="monthsPerStep"
        >
          <option :value="1">
            1 — slide by one month
          </option>
          <option :value="2">
            2 — page by two months
          </option>
        </select>
      </div>
    </template>
  </DemoFrame>
</template>
