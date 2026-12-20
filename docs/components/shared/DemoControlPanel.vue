<template>
  <aside class="demo-cp">
    <div class="demo-cp-header">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <line
          x1="21"
          y1="4"
          x2="14"
          y2="4"
        /><line
          x1="10"
          y1="4"
          x2="3"
          y2="4"
        />
        <circle
          cx="12"
          cy="4"
          r="2"
        />
        <line
          x1="21"
          y1="12"
          x2="16"
          y2="12"
        /><line
          x1="12"
          y1="12"
          x2="3"
          y2="12"
        />
        <circle
          cx="14"
          cy="12"
          r="2"
        />
        <line
          x1="21"
          y1="20"
          x2="11"
          y2="20"
        /><line
          x1="7"
          y1="20"
          x2="3"
          y2="20"
        />
        <circle
          cx="9"
          cy="20"
          r="2"
        />
      </svg>
      <span>Controls</span>
      <button
        class="demo-cp-toggle"
        :aria-expanded="open"
        :aria-label="open ? 'Collapse controls' : 'Expand controls'"
        @click="open = !open"
      >
        {{ open ? '▲' : '▼' }}
      </button>
    </div>
    <div
      class="demo-cp-body"
      :class="{ 'demo-cp-body--open': open }"
    >
      <slot />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const open = ref(false);
</script>

<style scoped>
.demo-cp {
  width: 220px;
  flex-shrink: 0;
  align-self: flex-start;
  position: sticky;
  top: 76px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.06);
}

.demo-cp-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: var(--vp-c-bg-mute);
  border-bottom: 1px solid var(--vp-c-divider);
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--vp-c-text-2);
  text-transform: uppercase;
  letter-spacing: 0.07em;
}

.demo-cp-header span {
  flex: 1;
}

.demo-cp-toggle {
  display: none;
  background: none;
  border: none;
  font-size: 0.65rem;
  color: var(--vp-c-text-3);
  cursor: pointer;
  padding: 2px 4px;
  min-height: unset;
  line-height: 1;
}

.demo-cp-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: calc(100vh - 160px);
  overflow-y: auto;
}

@media (max-width: 768px) {
  .demo-cp {
    width: 100%;
    position: static;
    border-radius: 8px;
  }

  .demo-cp-toggle {
    display: block;
  }

  .demo-cp-body {
    display: none;
    max-height: 360px;
  }

  .demo-cp-body--open {
    display: flex;
  }
}
</style>
