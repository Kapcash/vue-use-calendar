import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';

export default {
  plugins: [vue()],
  base: process.env.NODE_ENV === 'production' ? '/vue-use-calendar/' : '',
  resolve: {
    alias: {
      // The demo is the library's only real consumer, so it must go through the published
      // entry point. Deep imports into `lib/` are how the missing `weekIdFromDate` export
      // went unnoticed: nothing ever exercised `lib/index.ts`.
      'vue-use-calendar': fileURLToPath(new URL('../lib/index.ts', import.meta.url)),
    },
  },
};
