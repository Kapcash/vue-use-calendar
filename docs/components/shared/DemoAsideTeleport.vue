<template>
  <Teleport
    :disabled="!target"
    :to="target ?? 'body'"
  >
    <slot />
  </Teleport>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';

// `.VPDocAside` is a VitePress internal: if it ever disappears, the panel stays inline.
const ASIDE = '.VPDocAside';
const WIDE = '(min-width: 1280px)';

const target = ref<string | null>(null);
let query: MediaQueryList | undefined;

function update() {
  target.value = query?.matches && document.querySelector(ASIDE) ? ASIDE : null;
}

onMounted(() => {
  query = window.matchMedia(WIDE);
  query.addEventListener('change', update);
  update();
});

onUnmounted(() => query?.removeEventListener('change', update));
</script>
