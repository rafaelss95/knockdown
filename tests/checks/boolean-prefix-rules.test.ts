import { expect, test } from "vitest";
import {
  booleanPrefixProblems,
  booleanPrefixViolationMessage,
} from "#source/checks/boolean-prefix-rules.ts";

const filePath = "sample.ts";

test("flags boolean names without an approved prefix", () => {
  const source = ["const enabled = true;", ""].join("\n");
  expect(booleanPrefixProblems(filePath, source)).toEqual([
    booleanPrefixViolationMessage(filePath, "enabled"),
  ]);
});

test("allows boolean names with an approved prefix", () => {
  const source = ["const isMenuOpen = true;", ""].join("\n");
  expect(booleanPrefixProblems(filePath, source)).toEqual([]);
});
