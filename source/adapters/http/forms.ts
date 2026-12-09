import { parseBasisPoints, parseCents, parseWholeNumber } from "#source/adapters/http/format.ts";

export function formText(form: FormData, name: string): string {
  const entry = form.get(name);
  return typeof entry === "string" ? entry.trim() : "";
}

export function formTexts(form: FormData, name: string): string[] {
  return form.getAll(name).filter((entry) => typeof entry === "string");
}

export function formList(form: FormData, name: string): string[] {
  return formText(form, name)
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function optionalCents(form: FormData, name: string): number | null {
  const text = formText(form, name);
  return text.length === 0 ? null : parseCents(text);
}

export function centsOrZero(form: FormData, name: string): number | null {
  const text = formText(form, name);
  return text.length === 0 ? 0 : parseCents(text);
}

export function optionalBasisPoints(form: FormData, name: string): number | null {
  const text = formText(form, name);
  return text.length === 0 ? null : parseBasisPoints(text);
}

export function optionalWholeNumber(form: FormData, name: string): number | null {
  const text = formText(form, name);
  return text.length === 0 ? null : parseWholeNumber(text);
}

export function enumValue<T extends string>(members: readonly T[], text: string): T | null {
  return members.find((member) => member === text) ?? null;
}

export function localPath(text: string, fallback: string): string {
  return text.startsWith("/") && !text.startsWith("//") ? text : fallback;
}
