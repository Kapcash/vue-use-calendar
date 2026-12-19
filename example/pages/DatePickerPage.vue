<template>
  <div class="example-layout">
    <!-- Main calendar area -->
    <section class="example-main">
      <div class="example-header">
        <h2 class="example-title">
          Date Picker
        </h2>
        <p class="example-desc">
          Single-selection calendar with min/max date range. Shows all months between bounds.
        </p>
      </div>
      <div class="calendar-card">
        <MonthDisplay
          :key="reinitKey"
          :min-date="minDateObj"
          :max-date="maxDateObj"
          :disabled="disabledDates"
          :first-day-of-week="firstDayOfWeek"
          :locale="localeObj"
          :pre-selection="[]"
          mode="single"
          :infinite="false"
          :full-weeks="fullWeeks"
          :list-all="true"
        />
      </div>
    </section>

    <!-- Side controls panel -->
    <ControlPanel>
      <!-- First day of week -->
      <div class="control-group">
        <label class="control-label">First day of week</label>
        <div class="radio-group">
          <label class="radio-label">
            <input
              v-model.number="firstDayOfWeek"
              type="radio"
              :value="0"
            >
            Sunday
          </label>
          <label class="radio-label">
            <input
              v-model.number="firstDayOfWeek"
              type="radio"
              :value="1"
            >
            Monday
          </label>
        </div>
      </div>

      <!-- Locale -->
      <div class="control-group">
        <label class="control-label">Locale</label>
        <select
          v-model="localeKey"
          class="control-select"
        >
          <option
            v-for="opt in LOCALE_OPTIONS"
            :key="opt.key"
            :value="opt.key"
          >
            {{ opt.label }}
          </option>
        </select>
      </div>

      <!-- Min date -->
      <div class="control-group">
        <label class="control-label">Min date</label>
        <input
          v-model="minDateStr"
          type="date"
          class="control-input"
        >
      </div>

      <!-- Max date -->
      <div class="control-group">
        <label class="control-label">Max date</label>
        <input
          v-model="maxDateStr"
          type="date"
          class="control-input"
        >
      </div>

      <!-- Full weeks -->
      <div class="control-group">
        <label class="control-label">Full weeks</label>
        <label class="toggle-label">
          <input
            v-model="fullWeeks"
            type="checkbox"
            class="control-checkbox"
          >
          <span>Show padding days from adjacent months</span>
        </label>
      </div>

      <!-- Disabled dates -->
      <div class="control-group">
        <label class="control-label">Disabled dates</label>
        <div class="disabled-list">
          <div
            v-for="(d, i) in disabledDateStrs"
            :key="i"
            class="disabled-item"
          >
            <span>{{ d }}</span>
            <button
              class="remove-btn"
              @click="removeDisabled(i)"
            >
              ×
            </button>
          </div>
          <p
            v-if="disabledDateStrs.length === 0"
            class="empty-hint"
          >
            None
          </p>
        </div>
        <div class="add-disabled">
          <input
            v-model="newDisabledStr"
            type="date"
            class="control-input"
          >
          <button
            class="add-btn"
            :disabled="!newDisabledStr || disabledDateStrs.includes(newDisabledStr)"
            @click="addDisabled"
          >
            Add
          </button>
        </div>
      </div>
    </ControlPanel>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { addMonths } from 'date-fns';
import { enGB, fr, de, es, ja } from 'date-fns/locale';
import type { Locale } from 'date-fns';
import type { FirstDayOfWeek } from 'vue-use-calendar';
import MonthDisplay from '../displays/MonthDisplay.vue';
import ControlPanel from '../components/ControlPanel.vue';

// ── Locale options ───────────────────────────────────────────────────
const LOCALE_OPTIONS = [
  { key: '', label: 'Default (en-US)' },
  { key: 'enGB', label: 'English (GB)' },
  { key: 'fr', label: 'Français' },
  { key: 'de', label: 'Deutsch' },
  { key: 'es', label: 'Español' },
  { key: 'ja', label: '日本語' },
] as const;

const LOCALE_MAP: Record<string, Locale | undefined> = {
  '': undefined,
  enGB,
  fr,
  de,
  es,
  ja,
};

// ── Option refs ──────────────────────────────────────────────────────
const firstDayOfWeek = ref<FirstDayOfWeek>(1);
const localeKey = ref('');
const fullWeeks = ref(true);
const minDateStr = ref(toInputDate(new Date()));
const maxDateStr = ref(toInputDate(addMonths(new Date(), 2)));
const disabledDateStrs = ref<string[]>([]);
const newDisabledStr = ref('');

// ── Computed values ──────────────────────────────────────────────────
const localeObj = computed<Locale | undefined>(() => LOCALE_MAP[localeKey.value]);
const minDateObj = computed(() => minDateStr.value ? new Date(minDateStr.value + 'T00:00:00') : undefined);
const maxDateObj = computed(() => maxDateStr.value ? new Date(maxDateStr.value + 'T00:00:00') : undefined);
const disabledDates = computed(() => disabledDateStrs.value.map(s => new Date(s + 'T00:00:00')));

// ── Remount key: changes whenever any option changes ─────────────────
// Only the sub-composable options remain: those are read once at setup by design.
// Everything global is passed as a getter and updates in place.
const reinitKey = computed(() => [fullWeeks.value].join('|'));

// ── Disabled dates management ────────────────────────────────────────
function addDisabled() {
  if (newDisabledStr.value && !disabledDateStrs.value.includes(newDisabledStr.value)) {
    disabledDateStrs.value.push(newDisabledStr.value);
    newDisabledStr.value = '';
  }
}

function removeDisabled(i: number) {
  disabledDateStrs.value.splice(i, 1);
}

// ── Helpers ──────────────────────────────────────────────────────────
function toInputDate(d: Date): string {
  return d.toISOString().split('T')[0];
}
</script>

<style scoped>
.example-layout {
  display: flex;
  gap: 24px;
  align-items: flex-start;
}

.example-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.example-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.example-title {
  margin: 0;
  font-size: 1.3rem;
  font-weight: 700;
  color: #1e293b;
}

.example-desc {
  margin: 0;
  font-size: 0.875rem;
  color: #64748b;
}

.calendar-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

/* Control styles (shared across pages via global or scoped) */
.control-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.control-label {
  font-size: 0.78rem;
  font-weight: 700;
  color: #475569;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.radio-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
  color: #334155;
  cursor: pointer;
}

.toggle-label {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 0.875rem;
  color: #334155;
  cursor: pointer;
  line-height: 1.4;
}

.control-select,
.control-input {
  width: 100%;
  padding: 7px 10px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-size: 0.875rem;
  color: #1e293b;
  background: white;
  outline: none;
  transition: border-color 0.12s;
}

.control-select:focus,
.control-input:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.15);
}

.disabled-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 120px;
  overflow-y: auto;
}

.disabled-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 5px;
  font-size: 0.82rem;
  color: #991b1b;
}

.remove-btn {
  background: none;
  border: none;
  color: #ef4444;
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  padding: 0 2px;
}

.remove-btn:hover {
  color: #b91c1c;
}

.add-disabled {
  display: flex;
  gap: 6px;
}

.add-disabled .control-input {
  flex: 1;
}

.add-btn {
  padding: 7px 12px;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s;
}

.add-btn:hover:not(:disabled) {
  background: #4f46e5;
}

.add-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.empty-hint {
  margin: 0;
  font-size: 0.8rem;
  color: #94a3b8;
  font-style: italic;
}

@media (max-width: 768px) {
  .example-layout {
    flex-direction: column;
  }
}
</style>
