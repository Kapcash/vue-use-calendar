<template>
  <div class="demo">
    <div class="demo-window">
      <div class="demo-window-header">
        <div
          class="demo-window-dots"
          aria-hidden="true"
        >
          <span /><span /><span />
        </div>
        <div class="demo-window-title">
          {{ title }}
        </div>
        <div class="demo-window-actions">
          <a
            v-if="playground"
            :href="playground"
            target="_blank"
            rel="noopener"
            title="Open this example in the Vue SFC Playground"
          >Open in Playground ↗</a>
        </div>
      </div>
      <div class="demo-window-body vp-raw">
        <!-- Client-only: a calendar depends on today, which the build machine would bake in. -->
        <ClientOnly>
          <slot />
        </ClientOnly>
      </div>
    </div>
    <DemoAsideTeleport v-if="$slots.controls">
      <DemoControlPanel>
        <slot name="controls" />
      </DemoControlPanel>
    </DemoAsideTeleport>
  </div>
</template>

<script setup lang="ts">
import DemoAsideTeleport from './DemoAsideTeleport.vue';
import DemoControlPanel from './DemoControlPanel.vue';

withDefaults(defineProps<{
  title?: string;
  playground?: string;
}>(), { title: 'Live example', playground: undefined });
</script>
