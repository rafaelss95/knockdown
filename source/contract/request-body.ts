import type { FormShape, FormValues } from '#source/contract/forms';
import { ValidationError } from '#source/application/validation-error';
import { formValues, isFieldText } from '#source/contract/forms';

const BODY_PROBLEM = 'request-body';

export function bodyText(body: JsonBody, name: string): string {
  const value = body.get(name) ?? '';
  if (typeof value !== 'string') {
    throw new ValidationError([BODY_PROBLEM]);
  }
  return value.trim();
}

export function bodyTexts(body: JsonBody, name: string): string[] {
  const value = body.get(name) ?? [];
  if (!Array.isArray(value)) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  const texts: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      throw new ValidationError([BODY_PROBLEM]);
    }
    texts.push(item.trim());
  }
  return texts;
}

export function bodyInteger(body: JsonBody, name: string): number | null {
  const value = body.get(name) ?? null;
  if (value == null) {
    return null;
  }
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  return value;
}

export function bodyIntegers(body: JsonBody, name: string): (number | null)[] {
  const value = body.get(name) ?? [];
  if (!Array.isArray(value)) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  const numbers: (number | null)[] = [];
  for (const item of value) {
    if (item != null && (typeof item !== 'number' || !Number.isSafeInteger(item))) {
      throw new ValidationError([BODY_PROBLEM]);
    }
    numbers.push(item ?? null);
  }
  return numbers;
}

export function bodyBoolean(body: JsonBody, name: string): boolean {
  const value = body.get(name) ?? false;
  if (typeof value !== 'boolean') {
    throw new ValidationError([BODY_PROBLEM]);
  }
  return value;
}

export function bodyObject(body: JsonBody, name: string): JsonBody {
  return bodyOf(body.get(name) ?? {});
}

export function bodyObjects(body: JsonBody, name: string): JsonBody[] {
  const value = body.get(name) ?? [];
  if (!Array.isArray(value)) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  return value.map((item: unknown) => bodyOf(item));
}

export function bodyEnum<T extends string>(
  body: JsonBody,
  name: string,
  members: readonly T[],
): T | null {
  const text = bodyText(body, name);
  return members.find((member) => member === text) ?? null;
}

export function bodyEnums<T extends string>(
  body: JsonBody,
  name: string,
  members: readonly T[],
): T[] {
  const values: T[] = [];
  for (const text of bodyTexts(body, name)) {
    const member = members.find((item) => item === text) ?? null;
    if (member == null) {
      throw new ValidationError([BODY_PROBLEM]);
    }
    values.push(member);
  }
  return values;
}

export function bodyOf(value: unknown): JsonBody {
  if (typeof value !== 'object' || value == null || Array.isArray(value)) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  return new Map(Object.entries(value));
}

export function carriedProblems(error: unknown): readonly string[] | null {
  return error instanceof ValidationError ? error.problems : null;
}

export type JsonBody = ReadonlyMap<string, unknown>;

export function bodyFields<Shape extends FormShape>(
  body: JsonBody,
  form: Shape,
): FormValues<Shape> {
  const problems: string[] = [];
  const values = formValues(form, (name, field) => {
    const text = bodyText(body, name);
    if (!isFieldText(field, text)) {
      problems.push(field.problem);
    }
    return text;
  });
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  return values;
}
