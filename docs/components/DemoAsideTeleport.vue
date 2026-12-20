<template>
  <Teleport :disabled="!shouldTeleport" to=".VPDocAside">
    <slot />
  </Teleport>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

const shouldTeleport = ref(false);

function checkWidth() {
  shouldTeleport.value = window.innerWidth >= 1280;
}

onMounted(() => {
  checkWidth();
  window.addEventListener('resize', checkWidth);
});

onUnmounted(() => {
  window.removeEventListener('resize', checkWidth);
});
</script>
