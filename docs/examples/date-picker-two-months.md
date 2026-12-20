---
outline: false
---

# Date Picker (2 Sibling Months)

Show two consecutive months side by side while keeping a smooth month-by-month navigation.

<DemoDatePickerTwoMonths />

## Key Points

- `count: 2` renders a two-month window in `visibleMonths`.
- `step: 1` shifts the visible window by one month on each `nextMonth()` / `prevMonth()` call.
- Render `visibleMonths` instead of `currentMonth` when building side-by-side calendars.
- `fullWeeks: true` keeps both month grids aligned with complete week rows.

## Code

```vue
<template>
  <div>
    <div>
      <button :disabled="!prevMonthEnabled" @click="prevMonth">‹</button>
      <button :disabled="!nextMonthEnabled" @click="nextMonth">›</button>
    </div>

    <div class="months-row">
      <div v-for="month in visibleMonths" :key="month.id">
        <h3>{{ monthNames[month.month] }} {{ month.year }}</h3>

        <div class="grid">
          <span v-for="wd in weekdays" :key="`${month.id}-${wd}`">{{ wd }}</span>
        </div>

        <div class="grid">
          <button
            v-for="day in month.days"
            :key="day.id"
            :class="{ selected: day.state.selected, disabled: day.state.disabled, 'other-month': day.otherMonth }"
            :disabled="day.state.disabled"
            @click="listeners.selectSingle(day)"
          >
            {{ day.date.getDate() }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useCalendar } from 'vue-use-calendar';

const { useMonthlyCalendar, useWeekdays, useMonthsList } = useCalendar({ mode: 'single' });

const {
  visibleMonths,
  prevMonth,
  nextMonth,
  prevMonthEnabled,
  nextMonthEnabled,
  listeners,
} = useMonthlyCalendar({
  infinite: true,
  fullWeeks: true,
  count: 2,
  step: 1,
});

const weekdays = useWeekdays('iiiiii');
const monthNames = useMonthsList();
</script>
```
