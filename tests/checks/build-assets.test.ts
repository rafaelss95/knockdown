import { expect, test } from "vitest";
import { expandCustomMedia, transpileClient } from "#source/checks/build-assets.ts";

test("replaces custom media with the queries they name", () => {
  const css = [
    "@custom-media --small-screen (max-width: 45rem);",
    "",
    ".one { color: var(--color-text); }",
    "",
    "@media (--small-screen) {",
    "  .one { display: none; }",
    "}",
    "",
    "@media (--unknown) {",
    "  .two { display: none; }",
    "}",
    "",
  ].join("\n");
  const expanded = expandCustomMedia(css);
  expect(expanded).toContain("@media (max-width: 45rem) {");
  expect(expanded).toContain("@media (--unknown) {");
  expect(expanded).not.toContain("@custom-media");
});

test("turns the browser module into plain JavaScript", () => {
  expect(transpileClient("const value: number = 1;\nexport {};\n")).toContain("const value = 1;");
});
