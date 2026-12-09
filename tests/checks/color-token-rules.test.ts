import { expect, test } from "vitest";
import { colorTokenProblems } from "#source/checks/color-token-rules.ts";
import { writeTree } from "#tests/temporary-files.ts";

test("requires semantic palette tokens and rejects literal white backgrounds", () => {
  const root = writeTree({
    "source/client/main.css": [
      ":root {",
      "  --color-neutral-100: #fff;",
      "  --color-text: #333;",
      "  --color-control-border: var(--color-neutral-100);",
      "}",
      ".control { border-color: var(--color-control-border); }",
      ".surface { background: white; }",
      "",
    ].join("\n"),
  });
  expect(colorTokenProblems(root)).toContain(
    "source/client/main.css:7 must not use a literal white background; use a var(--color-*) token",
  );
});

test("checks source hex colors outside stylesheets and the color check itself", () => {
  const root = writeTree({
    "public/styles/ignored.css": ".sample { color: #123456; }\n",
    "source/checks/color-token-rules.ts": 'const allowed = "#123456";\n',
    "source/sample.ts": 'const accent = "#123456";\n',
    "source/screen.tsx": 'export const mark = <svg fill="#123456" />;\n',
  });
  expect(colorTokenProblems(root)).toEqual([
    "source/sample.ts:1 must not use a hex color literal; define a CSS token and reference it with var()",
    "source/screen.tsx:1 must not use a hex color literal; define a CSS token and reference it with var()",
  ]);
});

test("reports missing palette contract and missing main stylesheet", () => {
  const root = writeTree({ "source/client/main.css": ".sample { color: red; }\n" });
  expect(colorTokenProblems(root)).toEqual([
    "main.css must expose the semantic --color-* palette and role tokens",
    "main.css must define --color-control-border with a semantic --color-* token",
    "main.css must style controls with var(--color-control-border)",
  ]);
  expect(colorTokenProblems(writeTree({}))).toEqual([]);
});
