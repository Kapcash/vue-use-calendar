<script setup lang="ts">
import { ref } from 'vue';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const allowNonContiguousRanges = ref(false);
</script>

<template>
  <DemoFrame :playground="playground">
    <!-- Selection options are read once, so changing one remounts the calendar. -->
    <Calendar
      :key="String(allowNonContiguousRanges)"
      :allow-non-contiguous-ranges="allowNonContiguousRanges"
    />
    <template #controls>
      <label class="demo-control-checkbox">
        <input
          v-model="allowNonContiguousRanges"
          type="checkbox"
        > allowNonContiguousRanges
      </label>
    </template>
  </DemoFrame>
</template>
