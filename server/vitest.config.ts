import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    exclude: ['node_modules', 'dist'],
    testTimeout: 60000,
    hookTimeout: 120000,
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    pool: 'forks',
    fileParallelism: false,
    poolOptions: {
      forks: {
        singleFork: false,
      },
    },
  },
});