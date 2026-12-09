import { describe, expect, test } from "vitest";
import {
  customPropertyOrderProblems,
  propertyOrderProblems,
  sortCustomProperties,
  sortStyleOrder,
} from "#source/checks/css-order-rules.ts";

describe("css ordering rules", () => {
  test("ignores paths that are not CSS", () => {
    expect(customPropertyOrderProblems("Page.astro", ".sample { --z: 1; --a: 2; }")).toEqual([]);
    expect(propertyOrderProblems("script.ts", ".sample { z-index: 1; display: block; }")).toEqual(
      [],
    );
  });
  test("reports and sorts custom properties in nested blocks", () => {
    const source = ".sample { --z: 1; --a: 2; @media (min-width: 1px) { --y: 3; --b: 4; } }";
    const sorted = sortCustomProperties(source);
    expect(customPropertyOrderProblems("sample.css", source)).toEqual([
      "sample.css custom properties are not alphabetical",
    ]);
    expect(sorted).toContain("--a: 2; --z: 1;");
    expect(sorted).toContain("--b: 4; --y: 3;");
    expect(customPropertyOrderProblems("sample.css", sorted)).toEqual([]);
  });
  test("sorts safe declaration runs but preserves shorthand conflicts", () => {
    const source = [
      ".sample {",
      "  z-index: 1;",
      "  display: flex;",
      "  margin: 1rem;",
      "  margin-top: 2rem;",
      "  color: red;",
      "}",
    ].join("\n");
    const sorted = sortStyleOrder(source);
    expect(propertyOrderProblems("sample.css", source)).toEqual([
      "sample.css properties are not in safe alphabetical order",
    ]);
    expect(sorted.indexOf("display:")).toBeLessThan(sorted.indexOf("z-index:"));
    expect(sorted.indexOf("margin:")).toBeLessThan(sorted.indexOf("margin-top:"));
    expect(sortedStyleIsStable(sorted)).toBe(true);
  });
  test("keeps quoted delimiters and comments while sorting declarations", () => {
    const source = [
      '.sample { content: "} ;"; /* ; } */ z-index: 1; color: red; }',
      "@media (min-width: 10px) { .nested { z-index: 2; display: block; } }",
    ].join("\n");
    const sorted = sortStyleOrder(source);
    expect(sorted).toContain('content: "} ;";');
    expect(sorted).toContain("/* ; } */");
    expect(sorted.indexOf("color:")).toBeLessThan(sorted.indexOf("content:"));
    expect(sorted.indexOf("content:")).toBeLessThan(sorted.indexOf("z-index:"));
    expect(sorted).toContain("display: block; z-index: 2;");
  });
  test("handles declarations without names and incomplete comments or braces", () => {
    expect(sortStyleOrder(".sample { color red; display: block; }")).toContain("color red;");
    expect(sortStyleOrder(".sample { color: red; /* open comment")).toContain("color: red;");
    expect(sortCustomProperties(".sample { --z: 1; --a: 2;")).toContain("--a: 2;");
  });
  test("keeps duplicate and shorthand declarations stable", () => {
    const source = [
      ".sample {",
      "  z-index: 1",
      "  color: red;",
      "  color: blue;",
      "  background: red;",
      "  background-color: blue;",
      "}",
    ].join("\n");
    const sorted = sortStyleOrder(source);
    expect(sorted).toContain("color: red;");
    expect(sorted).toContain("color: blue;");
    expect(sorted).toContain("background: red;");
    expect(sorted).toContain("background-color: blue;");
    expect(sorted).toContain("z-index: 1");
  });
  test("skips escaped delimiters and unterminated comments inside CSS", () => {
    const source = '.sample { z-index: 1; content: "escaped \\" } ;"; display: block; }';
    const sorted = sortStyleOrder(source);
    expect(sorted).toContain('content: "escaped \\" } ;";');
    expect(() => sortCustomProperties(".sample { /* unfinished comment")).not.toThrow();
  });
});

function sortedStyleIsStable(text: string): boolean {
  return sortStyleOrder(text) === text;
}
