import { describe, expect, test } from "vitest";
import { fileExtensionProblems } from "#source/checks/file-extension-rules.ts";
import { writeTree } from "#tests/temporary-files.ts";

describe("file extension rules", () => {
  test("rejects raw endsWith extension checks in scoped trees", () => {
    const root = writeTree({
      "source/checks/sample-rule.ts": 'if (filePath.endsWith(".ts")) {\n}\n',
    });
    expect(fileExtensionProblems(root).length).toBeGreaterThan(0);
  });
  test("allows file-kinds.ts to use extension suffix checks", () => {
    const root = writeTree({
      "source/checks/file-kinds.ts": 'return filePath.endsWith(".oxlintrc.json");\n',
    });
    expect(fileExtensionProblems(root)).toEqual([]);
  });
});
