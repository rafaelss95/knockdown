import { safeParse } from 'valibot';
import type { AnswerSchema } from '#source/contract/endpoints';
import { ValidationError } from '#source/application/validation-error';
import { ApiProblem } from '#source/contract/api-problem';

export function answerFrom<Answer>(answer: AnswerSchema<Answer>, body: unknown): Answer {
  const read = safeParse(answer, body);
  if (!read.success) {
    throw new ValidationError([ApiProblem.OUTDATED_PAGE]);
  }
  return read.output;
}
