import { describe, expect, test } from "vitest";
import { importCycleProblems } from "#source/checks/import-rules.ts";
import { writeTree } from "#tests/temporary-files.ts";

describe("import cycle rules", () => {
  test("reports a hash import cycle between shop modules", () => {
    const root = writeTree({
      "package.json": JSON.stringify({
        imports: {
          "#source/*": "./source/*",
        },
        name: "sample",
        type: "module",
      }),
      "source/alpha.ts": 'import "#source/beta.ts";\n',
      "source/beta.ts": 'import "#source/alpha.ts";\n',
    });
    expect(importCycleProblems(root).length).toBeGreaterThan(0);
  });
  test("tracks cycles through from imports", () => {
    const root = writeTree({
      "package.json": JSON.stringify({
        imports: { "#source/*": "./source/*" },
        name: "sample",
        type: "module",
      }),
      "source/alpha.ts": 'export { x } from "#source/beta.ts";\n',
      "source/beta.ts": 'export { y } from "#source/alpha.ts";\n',
    });
    expect(importCycleProblems(root).length).toBeGreaterThan(0);
  });
  test("accepts this repository", () => {
    expect(importCycleProblems(process.cwd())).toEqual([]);
  });
});
