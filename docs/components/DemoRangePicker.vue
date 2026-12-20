<template>
  <div class="demo-playground-wrapper">
    <DemoRangePickerCalendar
      :key="calendarKey"
      :firstDayOfWeek="firstDayOfWeek"
      :fullWeeks="fullWeeks"
      :infinite="infinite"
      :minDate="minDate"
      :maxDate="maxDate"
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
      <label class="demo-control-checkbox">
        <input type="checkbox" v-model="fullWeeks" />
        Full weeks (pad with adjacent month days)
      </label>
      <label class="demo-control-checkbox">
        <input type="checkbox" v-model="infinite" />
        Infinite navigation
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
import { ref, computed } from 'vue';
import DemoControlPanel from './DemoControlPanel.vue';
import DemoAsideTeleport from './DemoAsideTeleport.vue';
import DemoRangePickerCalendar from './DemoRangePickerCalendar.vue';
import type { FirstDayOfWeek } from '../../lib/types';

const firstDayOfWeek = ref<FirstDayOfWeek>(0);
const fullWeeks = ref(true);
const infinite = ref(true);
const minDateRaw = ref('');
const maxDateRaw = ref('');

const minDate = computed(() => minDateRaw.value || undefined);
const maxDate = computed(() => maxDateRaw.value || undefined);

const calendarKey = computed(() => `${fullWeeks.value}-${infinite.value}`);
</script>

