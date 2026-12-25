import { defineConfig } from 'vitest/config';
import { plainPages } from './build/pages';

export default defineConfig({
  // Relative URLs, so the build works from a GitHub Pages subpath or any folder.
  base: './',
  plugins: [plainPages()],
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
  test: { include: ['src/**/*.test.ts'] },
});
