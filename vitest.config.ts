import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { SizeSequencer } from '#tests/support/size-sequencer';

const COVERAGE_MINIMUM_IN_PERCENT = 90;
const importAliases = [
  { find: /^#source\//u, replacement: fileURLToPath(new URL('source/', import.meta.url)) },
  { find: /^#tests\//u, replacement: fileURLToPath(new URL('tests/', import.meta.url)) },
];
const COVERAGE_BRANCH_MINIMUM_IN_PERCENT = 89;
const CLIENT_TEST_TIMEOUT_IN_MILLISECONDS = 15_000;
const isShardRun = process.argv.some((argument) => argument.startsWith('--shard'));
const coverageThresholds = {
  branches: COVERAGE_BRANCH_MINIMUM_IN_PERCENT,
  functions: COVERAGE_MINIMUM_IN_PERCENT,
  lines: COVERAGE_MINIMUM_IN_PERCENT,
  statements: COVERAGE_MINIMUM_IN_PERCENT,
};

export default defineConfig({
  test: {
    coverage: {
      exclude: ['source/client/main.tsx', 'source/infrastructure/cloudflare.ts'],
      include: ['source/**/*.{ts,tsx}'],
      provider: 'v8',
      reporter: ['text'],
      thresholds: isShardRun ? {} : coverageThresholds,
    },
    projects: [
      {
        resolve: { alias: importAliases },
        test: {
          environment: 'node',
          exclude: ['**/dist/**', '**/node_modules/**', 'tests/client/**'],
          include: ['tests/**/*.test.ts'],
          name: 'worker',
          setupFiles: ['tests/support/audit-setup.ts'],
        },
      },
      {
        plugins: [react()],
        resolve: { alias: importAliases },
        test: {
          environment: 'jsdom',
          include: ['tests/client/**/*.test.{ts,tsx}'],
          name: 'client',
          setupFiles: [
            '@testing-library/jest-dom/vitest',
            'tests/client/setup.ts',
            'tests/support/audit-setup.ts',
          ],
          testTimeout: CLIENT_TEST_TIMEOUT_IN_MILLISECONDS,
        },
      },
    ],
    sequence: { sequencer: SizeSequencer },
  },
});
