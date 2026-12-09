import { join } from "node:path";

const customMediaDefinitions = [
  "@custom-media --small-screen (max-width: 45rem);",
  "@custom-media --medium-screen (max-width: 79.9375rem);",
  "@custom-media --large-screen (min-width: 80rem);",
] as const;

const forbiddenRawMedia = [
  ["@media (max-width: 45rem)", "--small-screen"],
  ["@media (max-width: 79.9375rem)", "--medium-screen"],
  ["@media (min-width: 80rem)", "--large-screen"],
] as const;

export function breakpointProblems(filePath: string, text: string): readonly string[] {
  if (!filePath.endsWith(join("source", "client", "main.css"))) {
    return [];
  }
  const problems: string[] = [];
  for (const definition of customMediaDefinitions) {
    if (!text.includes(definition)) {
      problems.push(`${filePath} must define ${definition}`);
    }
  }
  for (const [raw, name] of forbiddenRawMedia) {
    if (text.includes(raw)) {
      problems.push(`${filePath} must use @media (${name}) instead of ${raw}`);
    }
  }
  return problems;
}
