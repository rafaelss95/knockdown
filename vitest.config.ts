import { defineConfig } from "vitest/config";

const COVERAGE_MINIMUM_IN_PERCENT = 90;
const COVERAGE_BRANCH_MINIMUM_IN_PERCENT = 89;

export default defineConfig({
  test: {
    coverage: {
      exclude: ["source/client/**", "source/infrastructure/cloudflare.ts"],
      include: ["source/**/*.ts"],
      provider: "v8",
      reporter: ["text"],
      thresholds: {
        branches: COVERAGE_BRANCH_MINIMUM_IN_PERCENT,
        functions: COVERAGE_MINIMUM_IN_PERCENT,
        lines: COVERAGE_MINIMUM_IN_PERCENT,
        statements: COVERAGE_MINIMUM_IN_PERCENT,
      },
    },
    exclude: ["**/dist/**", "**/node_modules/**"],
  },
});
