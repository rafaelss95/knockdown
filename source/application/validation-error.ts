export class ValidationError extends Error {
  override name = 'ValidationError';
  readonly problems: ReadonlyArray<string>;

  constructor(problems: ReadonlyArray<string>) {
    super(problems.join(', '));
    this.problems = problems;
  }
}
