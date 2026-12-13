import { boundedText } from '#source/adapters/http/api/bounded-body';
import { ValidationError } from '#source/application/validation-error';

const BODY_PROBLEM = 'request-body';
const MAXIMUM_JSON_BYTE_COUNT = 2_000_000;

export async function jsonValue(request: Request): Promise<unknown> {
  const text = await boundedText(request, MAXIMUM_JSON_BYTE_COUNT);
  try {
    return JSON.parse(text);
  } catch {
    throw new ValidationError([BODY_PROBLEM]);
  }
}
