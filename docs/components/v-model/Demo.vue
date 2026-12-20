<script setup lang="ts">
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';
</script>

<template>
  <DemoFrame :playground="playground">
    <Calendar />
  </DemoFrame>
</template>
