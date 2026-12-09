export class ValidationError extends Error {
  override name = "ValidationError";
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(problems.join(", "));
    this.problems = problems;
  }
}
