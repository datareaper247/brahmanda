import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative URLs, so the build works from a GitHub Pages subpath or any folder.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
  test: { include: ['src/**/*.test.ts'] },
});
