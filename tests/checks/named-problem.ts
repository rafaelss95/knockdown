export function isNamed(problems: ReadonlyArray<string>, ...parts: ReadonlyArray<string>): boolean {
  return problems.some((problem) => parts.every((part) => problem.includes(part)));
}
