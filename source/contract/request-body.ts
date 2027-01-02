import { ValidationError } from '#source/application/validation-error';
import { BODY_PROBLEM } from '#source/contract/request-fields';

export function bodyText(body: JsonBody, name: string): string {
  const value = body.get(name) ?? '';
  if (typeof value !== 'string') {
    throw new ValidationError([BODY_PROBLEM]);
  }
  return value.trim();
}

export function bodyTexts(body: JsonBody, name: string): ReadonlyArray<string> {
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

export function bodyObjects(body: JsonBody, name: string): ReadonlyArray<JsonBody> {
  const value = body.get(name) ?? [];
  if (!Array.isArray(value)) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  return value.map((item: unknown) => bodyOf(item));
}

export function bodyEnum<T extends string>(
  body: JsonBody,
  name: string,
  members: ReadonlyArray<T>,
): T | null {
  const text = bodyText(body, name);
  return members.find((member) => member === text) ?? null;
}

export function bodyOf(value: unknown): JsonBody {
  if (typeof value !== 'object' || value == null || Array.isArray(value)) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  return new Map(Object.entries(value));
}

export type JsonBody = ReadonlyMap<string, unknown>;
