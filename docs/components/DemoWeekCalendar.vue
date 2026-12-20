<template>
  <div class="demo-playground-wrapper">
    <DemoWeekCalendarInner
      :key="calendarKey"
      :firstDayOfWeek="firstDayOfWeek"
      :count="count"
      :step="step"
      :infinite="infinite"
    />
    <DemoAsideTeleport>
      <DemoControlPanel>
        <div class="demo-control-group">
        <label class="demo-control-label">First day of week</label>
        <select v-model="firstDayOfWeek">
          <option :value="0">Sunday</option>
          <option :value="1">Monday</option>
          <option :value="2">Tuesday</option>
          <option :value="3">Wednesday</option>
          <option :value="4">Thursday</option>
          <option :value="5">Friday</option>
          <option :value="6">Saturday</option>
        </select>
      </div>
      <div class="demo-control-group">
        <label class="demo-control-label">Weeks visible (count)</label>
        <input type="number" v-model.number="count" min="1" max="4" />
      </div>
      <div class="demo-control-group">
        <label class="demo-control-label">Weeks per nav step</label>
        <input type="number" v-model.number="step" min="1" :max="count" />
      </div>
      <label class="demo-control-checkbox">
        <input type="checkbox" v-model="infinite" />
        Infinite navigation
      </label>
      </DemoControlPanel>

    </DemoAsideTeleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import DemoControlPanel from './DemoControlPanel.vue';
import DemoAsideTeleport from './DemoAsideTeleport.vue';
import DemoWeekCalendarInner from './DemoWeekCalendarInner.vue';
import type { FirstDayOfWeek } from '../../lib/types';

const firstDayOfWeek = ref<FirstDayOfWeek>(0);
const count = ref(1);
const step = ref(1);
const infinite = ref(true);

watch(count, (newCount) => {
  if (step.value > newCount) step.value = newCount;
});

const calendarKey = computed(() => `${count.value}-${step.value}-${infinite.value}`);
</script>

