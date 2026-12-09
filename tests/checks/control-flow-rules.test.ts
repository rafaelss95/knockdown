import { expect, test } from "vitest";
import { controlFlowProblems } from "#source/checks/control-flow-rules.ts";

test("requires each condition to be negated individually", () => {
  expect(
    controlFlowProblems("sample.ts", "if (!(payload.city || payload.state)) { return; }"),
  ).toEqual(["sample.ts negates a logical group instead of negating each condition"]);
});

test("accepts explicit negation of every required condition", () => {
  expect(
    controlFlowProblems("sample.ts", "if (!payload.city || !payload.state) { return; }"),
  ).toEqual([]);
});
