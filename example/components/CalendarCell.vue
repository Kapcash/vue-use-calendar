<template>
  <div
    class="cell-wrap"
    @mouseover="$emit('mouseover')"
    @mouseleave="$emit('mouseleave')"
  >
    <button
      class="cell"
      :class="{
        'cell--other-month': day.isPadding,
        'cell--selected': day.state.selected,
        'cell--hovered': day.state.hovered,
        'cell--inRange': day.state.inRange,
        'cell--range-start': day.state.isRangeStart,
        'cell--range-end': day.state.isRangeEnd,
        'cell--today': day.isToday,
        'cell--weekend': day.isWeekend,
        'cell--focused': focused,
      }"
      :disabled="day.state.disabled"
      @click="$emit('click')"
    > 
      {{ day.date.getDate() }}
    </button>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue';
import type { CalendarDay } from 'vue-use-calendar';

defineProps({
  day: { type: Object as PropType<CalendarDay>, required: true },
  focused: { type: Boolean, default: false },
});

defineEmits({
  click: null,
  mouseover: null,
  mouseleave: null,
});
</script>

<style scoped>
.cell-wrap {
  padding: 1px;
}

.cell {
  width: 100%;
  aspect-ratio: 1;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #1e293b;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cell:hover:not(:disabled) {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.cell--other-month {
  color: #cbd5e1;
}

.cell--today {
  border-color: #6366f1;
  color: #6366f1;
  font-weight: 700;
}

.cell--weekend:not(.cell--other-month):not(.cell--selected):not(:disabled) {
  color: #7c3aed;
}

.cell:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.cell--hovered:not(:disabled) {
  background: #ddd6fe;
  border-color: #a78bfa;
  color: #4c1d95;
}

.cell--inRange:not(:disabled) {
  background: #ede9fe;
  border-radius: 0;
  color: #5b21b6;
}

.cell--inRange:not(:disabled):hover {
  background: #ddd6fe;
}

.cell--range-start:not(:disabled).cell--inRange {
  border-radius: 8px 0 0 8px;
}

.cell--range-end:not(:disabled).cell--inRange {
  border-radius: 0 8px 8px 0;
}

.cell--focused:not(:disabled) {
  outline: 2px solid #6366f1;
  outline-offset: 1px;
}
</style>


<style scoped>
.cell-wrap {
  padding: 1px;
}

.cell {
  width: 100%;
  aspect-ratio: 1;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #1e293b;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cell:hover:not(:disabled) {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.cell--other-month {
  color: #cbd5e1;
}

.cell--today {
  border-color: #6366f1;
  color: #6366f1;
  font-weight: 700;
}

.cell--weekend:not(.cell--other-month):not(.cell--selected):not(:disabled) {
  color: #7c3aed;
}

.cell:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.cell--hovered:not(:disabled) {
  background: #ddd6fe;
  border-color: #a78bfa;
  color: #4c1d95;
}

.cell--inRange:not(:disabled) {
  background: #ede9fe;
  border-radius: 0;
  color: #5b21b6;
}

.cell--inRange:not(:disabled):hover {
  background: #ddd6fe;
}

.cell--selected {
  background: #6366f1 !important;
  color: white !important;
  border-color: #4f46e5 !important;
  font-weight: 700;
  border-radius: 8px !important;
}

.cell--selected:hover {
  background: #4f46e5 !important;
}
</style>
