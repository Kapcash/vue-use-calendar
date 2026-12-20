import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import type { Plugin } from 'vite';

const SUFFIX = '?playground';
const VIRTUAL = '\0playground:';

/** The playground resolves bare imports through this map; Vue itself comes from its own. */
const importMap = {
  imports: {
    'vue-use-calendar': 'https://cdn.jsdelivr.net/npm/vue-use-calendar@1/dist/index.js',
    'date-fns': 'https://cdn.jsdelivr.net/npm/date-fns@4/+esm',
    'date-fns/locale': 'https://cdn.jsdelivr.net/npm/date-fns@4/locale/+esm',
  },
};

/** Encode files the way `@vue/repl` reads its URL hash: zlib, then base64 of the bytes. */
export function playgroundUrl(source: string): string {
  const files = {
    'App.vue': source,
    'import-map.json': JSON.stringify(importMap, null, 2),
  };
  const zipped = deflateSync(Buffer.from(JSON.stringify(files), 'utf8'), { level: 9 });
  return `https://play.vuejs.org/#${zipped.toString('base64')}`;
}

/** `import url from './Calendar.vue?playground'` gives a Vue Playground link to that file. */
export function playgroundUrlPlugin(): Plugin {
  return {
    name: 'vue-use-calendar:playground-url',
    enforce: 'pre',
    async resolveId(id, importer) {
      if (!id.endsWith(SUFFIX)) { return null; }
      const resolved = await this.resolve(id.slice(0, -SUFFIX.length), importer, { skipSelf: true });
      // A virtual id, so the Vue plugin does not try to compile the result as an SFC.
      return resolved ? `${VIRTUAL}${resolved.id}` : null;
    },
    load(id) {
      if (!id.startsWith(VIRTUAL)) { return null; }
      const file = id.slice(VIRTUAL.length);
      this.addWatchFile(file);
      return `export default ${JSON.stringify(playgroundUrl(readFileSync(file, 'utf8')))};`;
    },
  };
}
