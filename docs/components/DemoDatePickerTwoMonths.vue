<template>
  <div class="demo-playground-wrapper">
    <DemoDatePickerTwoMonthsCalendar
      :key="calendarKey"
      :firstDayOfWeek="firstDayOfWeek"
      :fullWeeks="fullWeeks"
      :count="count"
      :step="step"
      :minDate="minDate"
      :maxDate="maxDate"
    />
    <DemoAsideTeleport>
      <DemoControlPanel>
        <div class="demo-control-group">
          <label class="demo-control-label">Months visible (count)</label>
          <input type="number" v-model.number="count" min="1" max="4" />
        </div>
        <div class="demo-control-group">
          <label class="demo-control-label">Months per nav step</label>
          <input type="number" v-model.number="step" min="1" :max="count" />
        </div>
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
        <label class="demo-control-checkbox">
          <input type="checkbox" v-model="fullWeeks" />
          Full weeks (pad with adjacent month days)
        </label>
        <div class="demo-control-divider" />
        <div class="demo-control-group">
          <label class="demo-control-label">Min date</label>
          <input type="date" v-model="minDateRaw" />
        </div>
        <div class="demo-control-group">
          <label class="demo-control-label">Max date</label>
          <input type="date" v-model="maxDateRaw" />
        </div>
      </DemoControlPanel>
    </DemoAsideTeleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import DemoControlPanel from './DemoControlPanel.vue';
import DemoAsideTeleport from './DemoAsideTeleport.vue';
import DemoDatePickerTwoMonthsCalendar from './DemoDatePickerTwoMonthsCalendar.vue';
import type { FirstDayOfWeek } from '../../lib/types';

const firstDayOfWeek = ref<FirstDayOfWeek>(0);
const fullWeeks = ref(true);
const count = ref(2);
const step = ref(1);
const minDateRaw = ref('');
const maxDateRaw = ref('');

const minDate = computed(() => minDateRaw.value || undefined);
const maxDate = computed(() => maxDateRaw.value || undefined);

// clamp step when count decreases
watch(count, (newCount) => {
  if (step.value > newCount) step.value = newCount;
});

const calendarKey = computed(() => `${count.value}-${step.value}-${fullWeeks.value}`);
</script>

