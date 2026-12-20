<script setup lang="ts">
import { ref } from 'vue';
import type { TextDirection } from 'vue-use-calendar';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const direction = ref<TextDirection>('ltr');
</script>

<template>
  <DemoFrame :playground="playground">
    <Calendar :direction="direction" />
    <template #controls>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="kg-dir"
        >direction</label>
        <select
          id="kg-dir"
          v-model="direction"
        >
          <option value="ltr">
            ltr
          </option>
          <option value="rtl">
            rtl
          </option>
        </select>
      </div>
    </template>
  </DemoFrame>
</template>
