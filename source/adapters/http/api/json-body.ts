import { ValidationError } from "#source/application/validation-error.ts";

const BODY_PROBLEM = "request-body";

export async function jsonBody(request: Request): Promise<JsonBody> {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(await request.text());
  } catch {
    throw new ValidationError([BODY_PROBLEM]);
  }
  if (typeof parsed !== "object" || parsed == null || Array.isArray(parsed)) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  return new Map(Object.entries(parsed));
}

export function bodyText(body: JsonBody, name: string): string {
  const value = body.get(name) ?? "";
  if (typeof value !== "string") {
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
    if (typeof item !== "string") {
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
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  return value;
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

export type JsonBody = ReadonlyMap<string, unknown>;
