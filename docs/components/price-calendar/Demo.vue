<script setup lang="ts">
import { ref } from 'vue';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const currency = ref('EUR');
</script>

<template>
  <DemoFrame :playground="playground">
    <Calendar :currency="currency" />
    <template #controls>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="pc-cur"
        >Currency</label>
        <select
          id="pc-cur"
          v-model="currency"
        >
          <option>EUR</option>
          <option>USD</option>
          <option>JPY</option>
        </select>
      </div>
    </template>
  </DemoFrame>
</template>
