import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Asistan sınavı ayrı çalışır (npm run sinav); normal testlere (npm test) karışmaz.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  test: { root: fileURLToPath(new URL('..', import.meta.url)), include: ['exam/**/*.exam.ts'], environment: 'node' }
});
