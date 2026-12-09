import { expect, test } from "vitest";
import { problemTexts } from "#source/adapters/http/copy.ts";
import { problemText } from "#source/client/copy.ts";
import { ApiProblem } from "#source/contract/api.ts";

test("explains every problem the pages explain, with the same words", () => {
  const differences = Object.entries(problemTexts).filter(
    ([problem, text]) => problemText(problem) !== text,
  );
  expect(differences).toEqual([]);
});

test("explains every problem of the API and names the part of the form otherwise", () => {
  const unexplained = Object.values(ApiProblem).filter((problem) =>
    problemText(problem).startsWith("Confira esta parte"),
  );
  expect(unexplained).toEqual([]);
  expect(problemText("mystery")).toBe("Confira esta parte do formulário: mystery");
});
