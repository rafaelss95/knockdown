import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

const COVERAGE_MINIMUM_IN_PERCENT = 90;
const COVERAGE_BRANCH_MINIMUM_IN_PERCENT = 89;

export default defineConfig({
  test: {
    coverage: {
      exclude: [
        "source/client/list-import.ts",
        "source/client/main.tsx",
        "source/client/ruler.ts",
        "source/infrastructure/cloudflare.ts",
      ],
      include: ["source/**/*.{ts,tsx}"],
      provider: "v8",
      reporter: ["text"],
      thresholds: {
        branches: COVERAGE_BRANCH_MINIMUM_IN_PERCENT,
        functions: COVERAGE_MINIMUM_IN_PERCENT,
        lines: COVERAGE_MINIMUM_IN_PERCENT,
        statements: COVERAGE_MINIMUM_IN_PERCENT,
      },
    },
    projects: [
      {
        test: {
          environment: "node",
          exclude: ["**/dist/**", "**/node_modules/**", "tests/client/**"],
          include: ["tests/**/*.test.ts"],
          name: "worker",
        },
      },
      {
        plugins: [solid()],
        test: {
          environment: "jsdom",
          include: ["tests/client/**/*.test.{ts,tsx}"],
          name: "client",
          setupFiles: ["tests/client/setup.ts"],
        },
      },
    ],
  },
});
