<script setup lang="ts">
import { ref } from 'vue';
import DemoFrame from '../shared/DemoFrame.vue';
import Calendar from './Calendar.vue';
import playground from './Calendar.vue?playground';

const lang = ref('fr');
</script>

<template>
  <DemoFrame :playground="playground">
    <Calendar :lang="lang" />
    <template #controls>
      <div class="demo-control-group">
        <label
          class="demo-control-label"
          for="lc-lang"
        >locale</label>
        <select
          id="lc-lang"
          v-model="lang"
        >
          <option value="en-US">
            English (US)
          </option>
          <option value="fr">
            Français
          </option>
          <option value="de">
            Deutsch
          </option>
          <option value="ja">
            日本語
          </option>
          <option value="ar-SA">
            العربية (السعودية)
          </option>
          <option value="he">
            עברית
          </option>
        </select>
      </div>
    </template>
  </DemoFrame>
</template>
