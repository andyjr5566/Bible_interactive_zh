import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  resolve: { alias: { '@shared': resolve(existsSync('../../../shared') ? '../../../shared' : '../../../../../shared') } },
  server: { host: '127.0.0.1', port: 3061 },
  preview: { host: '127.0.0.1', port: 4261 },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { environment: 'node', testTimeout: 60000, include: ['src/**/*.test.ts'] },
});
