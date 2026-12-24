import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
  resolve: { alias: { 'papercraft/lib': fileURLToPath(new URL('./src/papercraft', import.meta.url)) } },
  test: { include: ['test/**/*.test.js'] },
});
