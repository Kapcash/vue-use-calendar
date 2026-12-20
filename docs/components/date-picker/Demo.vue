<script setup lang="ts">
import { ref } from 'vue';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const disablePast = ref(true);
</script>

<template>
  <DemoFrame :playground="playground">
    <Calendar :disable-past="disablePast" />
    <template #controls>
      <label class="demo-control-checkbox"><input
        v-model="disablePast"
        type="checkbox"
      > minDate: today</label>
    </template>
  </DemoFrame>
</template>
