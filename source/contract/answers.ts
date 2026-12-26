import { safeParse } from 'valibot';
import type { AnswerSchema } from '#source/contract/endpoints';
import { ValidationError } from '#source/application/validation-error';
import { ApiProblem } from '#source/contract/api-problem';

export function answerFrom<T>(answer: AnswerSchema<T>, body: unknown): T {
  const read = safeParse(answer, body);
  if (!read.success) {
    throw new ValidationError([ApiProblem.OUTDATED_PAGE]);
  }
  return read.output;
}
