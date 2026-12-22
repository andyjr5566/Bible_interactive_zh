import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** 故事寫成 YAML，放進 content/stories/ 就會被收進網站，不用改程式。 */
function yamlModule(): Plugin {
  return {
    name: 'judges-yaml',
    enforce: 'pre',
    load(id) {
      const file = id.split('?')[0]!;
      if (!file.endsWith('.yaml')) return null;
      return `export default ${JSON.stringify(parse(readFileSync(file, 'utf8')))};`;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [yamlModule()],
  server: { host: '127.0.0.1', port: 3015, strictPort: true },
  preview: { host: '127.0.0.1', port: 4215, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { environment: 'node', include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'] },
});
