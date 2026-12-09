import { describe, expect, test } from "vitest";
import { nullComparisonProblems } from "#source/checks/null-comparison-rules.ts";
import { writeTree } from "#tests/temporary-files.ts";

describe("null comparison rules", () => {
  test("rejects strict comparisons to undefined", () => {
    const root = writeTree({
      "source/sample.ts": "const ready = value === undefined;\n",
    });
    expect(nullComparisonProblems(root).length).toBeGreaterThan(0);
  });
  test("allows nullish comparisons with loose equality", () => {
    const root = writeTree({
      "source/sample.ts": "const ready = value == null;\nconst set = value != null;\n",
    });
    expect(nullComparisonProblems(root)).toEqual([]);
  });
});
