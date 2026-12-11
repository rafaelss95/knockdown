import { ValidationError } from '#source/application/validation-error.ts';

const BODY_PROBLEM = 'request-body';

export async function jsonValue(request: Request): Promise<unknown> {
  try {
    return JSON.parse(await request.text());
  } catch {
    throw new ValidationError([BODY_PROBLEM]);
  }
}
