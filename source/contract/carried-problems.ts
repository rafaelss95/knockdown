import { ValidationError } from '#source/application/validation-error';

export function carriedProblems(error: unknown): readonly string[] | null {
  return error instanceof ValidationError ? error.problems : null;
}
